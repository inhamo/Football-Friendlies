// Web: Google's own sign-in button. It hands over a signed token under our own
// address, so nobody is sent through another site. Sign in with Apple is not
// offered on the web build.
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

// This number is public: it only says which app is asking.
const CLIENT = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || "308723464230-6igvsegtbjaeaab4j9c79ddk92d02op4.apps.googleusercontent.com";
export const googleSignInAvailable = () => typeof window !== "undefined" && process.env.EXPO_PUBLIC_GOOGLE_WEB !== "no";

let loading = null;
const load = () =>
  (loading =
    loading ||
    new Promise((done, fail) => {
      const tag = document.createElement("script");
      tag.src = "https://accounts.google.com/gsi/client";
      tag.async = true;
      tag.onload = () => (window.google?.accounts?.id ? done(window.google.accounts.id) : fail(new Error("google")));
      tag.onerror = () => {
        loading = null;
        fail(new Error("google"));
      };
      document.head.appendChild(tag);
    }));

// Takes no room until Google has loaded, so a blocked or slow Google never
// leaves a dead button behind.
export function GoogleButton({ onToken }) {
  const box = useRef(null);
  const latest = useRef(onToken);
  latest.current = onToken;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let here = true;
    load()
      .then((google) => {
        if (!here || !box.current) return;
        google.initialize({ client_id: CLIENT, callback: (said) => said?.credential && latest.current(said.credential), ux_mode: "popup", itp_support: true });
        google.renderButton(box.current, { type: "standard", theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "center", width: Math.min(400, Math.max(220, box.current.offsetWidth || 320)) });
        setReady(true);
      })
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);
  return <View ref={box} style={{ width: "100%", minHeight: ready ? 44 : 0, alignItems: "center" }} />;
}
export async function appleSignInAvailable() {
  return false;
}
export async function getGoogleToken() {
  return null;
}
export async function getAppleToken() {
  throw new Error("Sign in with Apple is available in the iPhone app.");
}
export async function signOutSocial() {
  window.google?.accounts?.id?.disableAutoSelect?.();
}
