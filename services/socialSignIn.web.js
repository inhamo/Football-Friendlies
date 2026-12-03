// Web: Google sign-in uses Firebase's own popup (see firebaseAuth.js).
// Sign in with Apple is not offered on the web build.
export const googleSignInAvailable = () => true;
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
