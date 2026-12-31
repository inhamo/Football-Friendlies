// Native (iOS/Android) Google and Apple sign-in. Returns raw tokens that
// services/firebaseAuth.js turns into a Firebase login. Free: no SMS costs.
import { Platform } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || "";
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || "";

// The Google library is native code. It is missing in Expo Go, so load it
// lazily and simply hide the Google button when it isn't there.
let google = null;
try {
  google = require("@react-native-google-signin/google-signin");
  google.GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    ...(GOOGLE_IOS_CLIENT_ID ? { iosClientId: GOOGLE_IOS_CLIENT_ID } : {}),
  });
} catch {
  google = null;
}

export const GoogleButton = null; // the phone app draws its own button
export const googleSignInAvailable = () =>
  Boolean(google && GOOGLE_WEB_CLIENT_ID);

export async function appleSignInAvailable() {
  if (Platform.OS !== "ios") return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

// Returns { idToken, name } or null if the person cancelled.
export async function getGoogleToken() {
  if (!googleSignInAvailable())
    throw new Error("Google sign-in is not set up in this build.");
  const { GoogleSignin, isSuccessResponse } = google;
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null;
  const idToken = response.data?.idToken;
  if (!idToken) throw new Error("Google did not return a sign-in token.");
  return { idToken, name: response.data?.user?.name || "" };
}

// Returns { idToken, rawNonce, name } or null if the person cancelled.
export async function getAppleToken() {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    rawNonce,
  );
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken)
      throw new Error("Apple did not return a sign-in token.");
    const name = [credential.fullName?.givenName, credential.fullName?.familyName]
      .filter(Boolean)
      .join(" ");
    return { idToken: credential.identityToken, rawNonce, name };
  } catch (error) {
    if (error?.code === "ERR_REQUEST_CANCELED") return null;
    throw error;
  }
}

export async function signOutSocial() {
  try {
    if (google) await google.GoogleSignin.signOut();
  } catch {}
}
