// Free crash reporting: unexpected errors are written to Firestore
// "crashReports" (create-only for signed-in users; nobody can read them from
// the app). Read them in the Firebase console. Small, rate-limited per session.
import { Platform } from "react-native";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { firebaseAuth, firebaseConfigured, firestore } from "./firebaseClient";

const APP_VERSION = "1.0.0";
let sentThisSession = 0;
const seen = new Set();

const clip = (value, max) => String(value || "").slice(0, max);

export async function reportCrash(error, context = "") {
  try {
    if (__DEV__) {
      console.warn("Crash report (dev, not sent):", error?.message || error);
      return;
    }
    if (!firebaseConfigured || !firebaseAuth?.currentUser) return;
    const message = clip(error?.message || error, 500);
    const key = `${context}|${message}`;
    if (seen.has(key) || sentThisSession >= 5) return;
    seen.add(key);
    sentThisSession += 1;
    await addDoc(collection(firestore, "crashReports"), {
      uid: firebaseAuth.currentUser.uid,
      message,
      stack: clip(error?.stack, 4000),
      context: clip(context, 200),
      platform: Platform.OS,
      appVersion: APP_VERSION,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Never let crash reporting cause another crash.
  }
}

// Errors outside React rendering (timers, event handlers) on iOS/Android.
export function installGlobalCrashHandler() {
  const errorUtils = globalThis.ErrorUtils;
  if (!errorUtils?.getGlobalHandler) return;
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((error, isFatal) => {
    reportCrash(error, isFatal ? "fatal" : "global");
    previous?.(error, isFatal);
  });
}
