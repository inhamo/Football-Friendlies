import {
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  linkWithCredential,
  reauthenticateWithCredential,
  signInWithCredential,
  reload,
  signInAnonymously,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { stolenPassword } from "./passwordSafety";
import {
  firebaseAuth,
  firebaseConfigured,
  firestore,
} from "./firebaseClient";
import { FIREBASE_CONFIGURATION_ERROR } from "./firebaseConfig";
import { getAppleToken, getGoogleToken, signOutSocial } from "./socialSignIn";
import {
  isPhoneAuthEmail,
  normalizePhone,
  phoneNumberFromAuthEmail,
  resolvePasswordAuthEmail,
} from "./accountIdentifiers";

const allowedRoles = new Set([
  "Coach",
  "Player",
  "Referee",
  "Sponsor",
  "Scout",
]);

function safeRole(role) {
  return allowedRoles.has(role) ? role : "Player";
}

function safeRoles(roles, primaryRole) {
  const valid = Array.from(
    new Set((Array.isArray(roles) ? roles : []).filter((role) => allowedRoles.has(role))),
  );
  const primary = safeRole(primaryRole);
  return valid.length ? valid : [primary];
}

function readableAuthError(error) {
  switch (error?.code) {
    case "auth/email-already-in-use":
      return "An account already exists for this email or phone number. Try signing in.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "The email, phone number or password you entered is incorrect.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
      return "Your password must be at least 8 characters.";
    case "auth/network-request-failed":
      return "We couldn't connect. Check your internet connection and try again.";
    case "auth/account-exists-with-different-credential":
      return "This email already has an account. Sign in the way you did before.";
    case "auth/requires-recent-login":
      return "For safety, enter your password again.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes, then try again.";
    default:
      return "We couldn't complete that. Try again.";
  }
}

async function readUserProfile(uid) {
  const snapshot = await getDoc(doc(firestore, "users", uid));
  return snapshot.exists() ? snapshot.data() : null;
}

async function writeUserProfile(user, values = {}) {
  const primaryRole = safeRole(values.primaryRole);
  const roles = safeRoles(values.roles, primaryRole);
  const phoneNumber =
    normalizePhone(values.phoneNumber) ||
    phoneNumberFromAuthEmail(user.email);
  const email =
    values.email ||
    (isPhoneAuthEmail(user.email) ? "" : user.email) ||
    "";
  await setDoc(
    doc(firestore, "users", user.uid),
    {
      displayName: values.displayName || user.displayName || "",
      email: email || null,
      phoneNumber: phoneNumber || null,
      primaryRole,
      roles,
      authProvider: values.authProvider
        ? values.authProvider
        : user.isAnonymous
        ? "anonymous"
        : phoneNumber
          ? "phone_password"
          : "email_password",
      updatedAt: serverTimestamp(),
      ...(values.createdAt ? { createdAt: values.createdAt } : {}),
      ...(values.agreed ? { agreed: values.agreed } : {}),
      ...(values.personal || {}),
    },
    { merge: true },
  );
  if (user.isAnonymous) return; // a visitor has nothing to show others
  await setDoc(
    doc(firestore, "publicProfiles", user.uid),
    {
      displayName: values.displayName || user.displayName || "",
      ownerId: user.uid,
      role: primaryRole,
      primaryRole,
      roles,
      area: values.area || "",
      profileImage: values.profileImage || null,
      published: false,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

function guestSession(user, role) {
  return {
    type: "guest",
    role: safeRole(role),
    id: user?.uid || `local-guest-${Date.now()}`,
    firebase: Boolean(user),
  };
}

// The Terms and Privacy Policy a person said yes to, kept as a record. When they
// change, members tick once for the new ones; age and birth date are not asked again.
export const TERMS_VERSION = "2026-12-31d";
// Under-18s are asked again after a year, because their age and their parent's
// answer can change.
function stillAgreed(agreed) {
  if (!agreed?.version || !agreed.age) return false;
  const at = agreed.at?.toMillis?.();
  return agreed.age === "18+" || !at || Date.now() - at < 366 * 86400000;
}
// Private to the person: these live only in their own record.
const personal = ({ birth, gender }) => ({ ...(birth ? { birth } : {}), ...(gender ? { gender } : {}) });
const agreement = ({ age, parent }) => ({ version: TERMS_VERSION, age, parent: age === "18+" ? false : Boolean(parent), at: serverTimestamp() });

function accountSession(user, profile) {
  const role = safeRole(profile?.primaryRole);
  const phoneNumber =
    normalizePhone(profile?.phoneNumber) ||
    phoneNumberFromAuthEmail(user.email);
  return {
    type: "account",
    user: {
      id: user.uid,
      name: profile?.displayName || user.displayName || "",
      email:
        profile?.email || (isPhoneAuthEmail(user.email) ? "" : user.email) || "",
      phoneNumber,
      role,
      roles: safeRoles(profile?.roles, role),
      agreed: stillAgreed(profile?.agreed) ? profile.agreed.version : "",
      ageBand: profile?.agreed?.age || "",
      gender: ["male", "female"].includes(profile?.gender) ? profile.gender : "",
    },
  };
}

// On a slow connection, give up waiting but never give up the person: someone
// who is signed in stays signed in, even if their profile has not loaded yet.
const inTime = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("slow")), ms))]);

export async function initializeDatabase() {
  if (firebaseConfigured) await firebaseAuth.authStateReady();
}

export async function createGuestSession(role) {
  const primaryRole = safeRole(role);
  if (!firebaseConfigured) return guestSession(null, primaryRole);
  try {
    let user = firebaseAuth.currentUser;
    if (user && !user.isAnonymous)
    {
      const profile = await inTime(readUserProfile(user.uid), 3000).catch(() => null);
      return { ...accountSession(user, profile), partial: !profile };
    }
    if (!user) user = (await signInAnonymously(firebaseAuth)).user;
    await writeUserProfile(user, {
      primaryRole,
      createdAt: serverTimestamp(),
    });
    return guestSession(user, primaryRole);
  } catch {
    // Guest preview must remain usable even when anonymous sign-in is disabled.
    return guestSession(null, primaryRole);
  }
}

export async function createAccount({
  name,
  email = "",
  phoneNumber = "",
  password,
  role,
  agreed,
}) {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  if (await stolenPassword(password)) throw new Error("That password was stolen from another website, so people can guess it. Choose a different one.");
  try {
    const normalizedPhone = normalizePhone(phoneNumber);
    const authEmail = resolvePasswordAuthEmail(normalizedPhone || email);
    const credential = EmailAuthProvider.credential(authEmail, password);
    const currentUser = firebaseAuth.currentUser;
    const result = currentUser?.isAnonymous
      ? await linkWithCredential(currentUser, credential)
      : await createUserWithEmailAndPassword(
          firebaseAuth,
          authEmail,
          password,
        );
    // the phone stops being a visitor at once, not in an hour
    if (currentUser?.isAnonymous) await result.user.getIdToken(true).catch(() => {});
    await updateProfile(result.user, { displayName: name.trim() });
    let profile = {
      displayName: name.trim(),
      email: email.trim().toLowerCase(),
      phoneNumber: normalizedPhone,
      primaryRole: role,
      roles: [role],
    };
    const yes = agreed ? agreement(agreed) : null;
    try {
      await writeUserProfile(result.user, {
        displayName: name.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: normalizedPhone,
        primaryRole: role,
        roles: [role],
        createdAt: serverTimestamp(),
        agreed: yes,
        personal: agreed ? personal(agreed) : {},
      });
      profile = (await readUserProfile(result.user.uid)) || profile;
    } catch {
      // The account is already valid. Profile recovery runs on the next sign-in.
    }
    return accountSession(result.user, profile);
  } catch (error) {
    const problem = new Error(readableAuthError(error));
    problem.taken = ["auth/email-already-in-use", "auth/credential-already-in-use"].includes(error?.code);
    throw problem;
  }
}

export async function signIn({
  identifier = "",
  email = "",
  phoneNumber = "",
  password,
}) {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  try {
    const authEmail = resolvePasswordAuthEmail(
      identifier || phoneNumber || email,
    );
    // the visitor's guest sign-in is kept until this one works
    const result = await signInWithEmailAndPassword(
      firebaseAuth,
      authEmail,
      password,
    );
    let known = true;
    let profile = await inTime(readUserProfile(result.user.uid), 8000).catch(() => {
      known = false; // signed in, but the profile is slow: keep what is saved
      return null;
    });
    if (!profile && known) {
      await writeUserProfile(result.user, {
        displayName: result.user.displayName || "",
        primaryRole: "Player",
        phoneNumber: phoneNumberFromAuthEmail(authEmail),
        createdAt: serverTimestamp(),
      });
      profile = await readUserProfile(result.user.uid);
    }
    return { ...accountSession(result.user, profile), partial: !known };
  } catch (error) {
    const problem = new Error(readableAuthError(error));
    // a new person, or a wrong password: Firebase will not say which
    problem.noMatch = ["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password", "auth/invalid-login-credentials"].includes(error?.code);
    throw problem;
  }
}

export async function sendPasswordLink(email) {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  try {
    await sendPasswordResetEmail(firebaseAuth, email.trim().toLowerCase());
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw new Error(readableAuthError(error));
  }
}

export async function getCurrentSession() {
  if (!firebaseConfigured) return null;
  await firebaseAuth.authStateReady();
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  try {
    await inTime(reload(user), 2500);
  } catch (error) {
    if (
      ["auth/user-not-found", "auth/user-token-expired", "auth/user-disabled"].includes(
        error?.code,
      )
    ) {
      await firebaseSignOut(firebaseAuth).catch(() => {});
      return null;
    }
    // Keep the current session during a temporary network outage.
  }
  let profile = null;
  let known = true;
  try {
    profile = await inTime(readUserProfile(user.uid), 3500);
  } catch {
    known = false; // not the same as "has no profile": leave the saved one alone
  }
  if (user.isAnonymous)
    return guestSession(user, profile?.primaryRole || "Player");
  if (!profile && known) {
    await writeUserProfile(user, {
      displayName: user.displayName || "",
      primaryRole: "Player",
      roles: ["Player"],
      createdAt: serverTimestamp(),
    }).catch(() => {});
    profile = await readUserProfile(user.uid).catch(() => null);
  }
  return { ...accountSession(user, profile), partial: !known };
}

export async function addAccountRole(role) {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  const user = firebaseAuth.currentUser;
  if (!user || user.isAnonymous)
    throw new Error("Sign in before adding another role.");
  const profile = await readUserProfile(user.uid);
  const primaryRole = safeRole(profile?.primaryRole);
  const roles = safeRoles([...(profile?.roles || []), safeRole(role)], primaryRole);
  await writeUserProfile(user, {
    displayName: profile?.displayName || user.displayName || "",
    phoneNumber: profile?.phoneNumber || null,
    primaryRole,
    roles,
  });
  return accountSession(user, { ...profile, primaryRole, roles });
}

export async function removeAccountRole(role) {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  const user = firebaseAuth.currentUser;
  if (!user || user.isAnonymous)
    throw new Error("Sign in before managing roles.");
  const profile = await readUserProfile(user.uid);
  const currentPrimaryRole = safeRole(profile?.primaryRole);
  const currentRoles = safeRoles(profile?.roles, currentPrimaryRole);
  if (currentRoles.length === 1)
    throw new Error("Keep at least one role on your account.");
  const roles = currentRoles.filter((item) => item !== safeRole(role));
  const primaryRole =
    currentPrimaryRole === role ? roles[0] : currentPrimaryRole;
  await writeUserProfile(user, {
    displayName: profile?.displayName || user.displayName || "",
    phoneNumber: profile?.phoneNumber || null,
    primaryRole,
    roles,
  });
  return accountSession(user, { ...profile, primaryRole, roles });
}

export async function signOut() {
  if (firebaseConfigured && firebaseAuth.currentUser)
    await firebaseSignOut(firebaseAuth);
  await signOutSocial();
}

// ---- Google / Apple sign-in (free; the phone or Google/Apple verifies the person) ----
// If the person was exploring as a guest, their guest account is upgraded so
// nothing they did is lost.
export async function signInWithProvider(kind, role, idToken = "") {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  const token = idToken ? { idToken } : kind === "apple" ? await getAppleToken() : await getGoogleToken();
  if (!token) return null; // cancelled
  try {
    const current = firebaseAuth.currentUser;
    let result;
    const credential =
      kind === "apple"
        ? new OAuthProvider("apple.com").credential({
            idToken: token.idToken,
            rawNonce: token.rawNonce,
          })
        : GoogleAuthProvider.credential(token.idToken);
    if (current?.isAnonymous) {
      try {
        result = await linkWithCredential(current, credential);
        await result.user.getIdToken(true).catch(() => {});
      } catch (error) {
        if (error?.code !== "auth/credential-already-in-use") throw error;
        result = await signInWithCredential(firebaseAuth, credential);
      }
    } else {
      result = await signInWithCredential(firebaseAuth, credential);
    }
    const user = result.user;
    if (token.name && !user.displayName)
      await updateProfile(user, { displayName: token.name }).catch(() => {});
    let profile = await readUserProfile(user.uid);
    if (!profile?.roles?.length || !profile?.displayName) {
      await writeUserProfile(user, {
        displayName: profile?.displayName || token.name || user.displayName || "",
        primaryRole: profile?.primaryRole || role || "Player",
        roles: profile?.roles?.length ? profile.roles : [role || "Player"],
        authProvider: kind,
        ...(profile ? {} : { createdAt: serverTimestamp() }),
      });
      profile = await readUserProfile(user.uid);
    }
    return accountSession(user, profile);
  } catch (error) {
    throw new Error(readableAuthError(error));
  }
}

// How this person signs in: "password", "google.com", "apple.com".
export const signInWays = () => (firebaseAuth?.currentUser?.providerData || []).map((item) => item.providerId);

// Deleting needs a sign-in from the last few minutes. Asked first, before
// anything is removed, so an account can never end up half deleted.
export async function proveItIsMe({ password = "", kind = "", idToken = "" }) {
  const user = firebaseAuth?.currentUser;
  if (!user) throw new Error("Sign in first.");
  try {
    if (kind) {
      const token = idToken ? { idToken } : kind === "apple" ? await getAppleToken() : await getGoogleToken();
      if (!token) return false; // cancelled
      const credential = kind === "apple"
        ? new OAuthProvider("apple.com").credential({ idToken: token.idToken, rawNonce: token.rawNonce })
        : GoogleAuthProvider.credential(token.idToken);
      await reauthenticateWithCredential(user, credential);
    } else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    return true;
  } catch (error) {
    if (error?.code === "auth/user-mismatch") throw new Error("That is a different Google or Apple account.");
    if (!kind && ["auth/invalid-credential", "auth/wrong-password"].includes(error?.code)) throw new Error("That password is not right.");
    throw new Error(readableAuthError(error));
  }
}

// Apple requires in-app account deletion. Removes the person's profile
// records and their login. Teams they created stay for their teammates.
// One stubborn record never stops the login from being removed.
export async function deleteAccount() {
  if (!firebaseConfigured) throw new Error(FIREBASE_CONFIGURATION_ERROR);
  const user = firebaseAuth.currentUser;
  if (!user) return;
  const gone = (reference) => inTime(deleteDoc(reference), 12000).catch(() => {});
  const mine = (name, field = "ownerId") =>
    inTime(getDocs(query(collection(firestore, name), where(field, "==", user.uid))), 12000).then((found) => found.docs, () => []);
  try {
    // what other people can see goes first
    await Promise.all(
      ["publicProfiles", "partnerPosts", "availabilityPosts", "matchRequests", "groups", "classes", "opportunities", "opportunityResponses", "communityGrounds", "matchReviews", "notifications"]
        .map(async (name) => Promise.all((await mine(name)).map((item) => gone(item.ref)))),
    );
    const teams = await mine("teams");
    await Promise.all([
      gone(doc(firestore, "publicProfiles", user.uid)),
      gone(doc(firestore, "trainers", user.uid)),
      ...teams.filter((item) => (item.data().memberIds || []).length <= 1).map((item) => gone(item.ref)),
      ...(await mine("teamMembers", "userId")).map((item) => gone(item.ref)),
      gone(doc(firestore, "users", user.uid, "private", "appState")),
    ]);
    await gone(doc(firestore, "users", user.uid));
    await deleteUser(user);
    await signOutSocial();
  } catch (error) {
    throw new Error(readableAuthError(error));
  }
}

// The yes to the Terms and the Privacy Policy, kept with the person's account.
export async function saveAgreement(answer) {
  const user = firebaseAuth?.currentUser;
  if (!user || user.isAnonymous) throw new Error("Sign in first.");
  await inTime(setDoc(doc(firestore, "users", user.uid), { agreed: agreement(answer), ...personal(answer), updatedAt: serverTimestamp() }, { merge: true }), 15000);
  return { agreed: TERMS_VERSION, ageBand: answer.age, gender: answer.gender || "" };
}

export async function saveGender(gender) {
  const user = firebaseAuth?.currentUser;
  if (!user || user.isAnonymous) throw new Error("Sign in first.");
  await inTime(setDoc(doc(firestore, "users", user.uid), { gender, updatedAt: serverTimestamp() }, { merge: true }), 12000);
}

export async function renewAgreement() {
  const user = firebaseAuth?.currentUser;
  if (!user) throw new Error("Sign in first.");
  await inTime(setDoc(doc(firestore, "users", user.uid), { agreed: { version: TERMS_VERSION, at: serverTimestamp() }, updatedAt: serverTimestamp() }, { merge: true }), 12000);
}

// A new password, for somebody already signed in who knows the old one.
export async function changePassword(before, after) {
  const user = firebaseAuth?.currentUser;
  if (!user) throw new Error("Sign in first.");
  if (String(after).length < 8) throw new Error("Use at least 8 characters.");
  if (before === after) throw new Error("That is the same password. Choose a new one.");
  if (await stolenPassword(after)) throw new Error("That password was stolen from another website, so people can guess it. Choose a different one.");
  await proveItIsMe({ password: before });
  try {
    await updatePassword(user, after);
  } catch (error) {
    throw new Error(readableAuthError(error));
  }
}
// The phone number or email this person signs in with.
export const signInName = () => {
  const email = firebaseAuth?.currentUser?.email || "";
  return phoneNumberFromAuthEmail(email) || email;
};
