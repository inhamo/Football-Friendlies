// Web: Google sign-in uses Firebase's own popup (see firebaseAuth.js).
// Sign in with Apple is not offered on the web build.
// Shown only once Google sign-in is switched on for the project; until then the
// button could do nothing but fail.
export const googleSignInAvailable = () => process.env.EXPO_PUBLIC_GOOGLE_WEB === "yes";
export async function appleSignInAvailable() {
  return false;
}
export async function getGoogleToken() {
  return { popup: true };
}
export async function getAppleToken() {
  throw new Error("Sign in with Apple is available in the iPhone app.");
}
export async function signOutSocial() {}
