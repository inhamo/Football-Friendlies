// Putting the website on the phone's Home Screen. Every phone does it another way.
// index.html keeps Android's own "install" question until someone asks for it.
const inside = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|Snapchat|Twitter|Line\/|; wv\)/i;

// "iphone" | "iphone-chrome" | "iphone-inside" | "android" | "samsung" | "android-inside", or null: already there, or a computer
// again: show the steps even when it is there already
export function phoneKind(again) {
  if (typeof window === "undefined") return null;
  if (!again && (window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true)) return null;
  const phone = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(phone) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    if (inside.test(phone) || !/Safari\//.test(phone)) return "iphone-inside";
    return /CriOS|FxiOS|EdgiOS/.test(phone) ? "iphone-chrome" : "iphone";
  }
  if (!/Android/.test(phone)) return null;
  if (inside.test(phone)) return "android-inside";
  return /SamsungBrowser/.test(phone) ? "samsung" : "android";
}
export const canInstallNow = () => typeof window !== "undefined" && Boolean(window.askInstall);
// true when they said yes
export async function installNow() {
  const ask = window.askInstall;
  if (!ask) return false;
  window.askInstall = null; // a browser lets it be asked once
  ask.prompt();
  return (await ask.userChoice)?.outcome === "accepted";
}
