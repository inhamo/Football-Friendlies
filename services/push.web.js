// Phone alerts on the website. The sending half is functions/api/push.js.
import { firebaseAuth } from "./firebaseClient";

const able = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isPhoneFromApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

async function call(body, keepalive = false) {
  const token = await firebaseAuth?.currentUser?.getIdToken();
  if (!token) throw new Error("Sign in first.");
  const answer = await fetch("/api/push", { method: "POST", keepalive, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!answer.ok) throw new Error((await answer.json().catch(() => ({}))).error || "Alerts did not turn on. Try again.");
  return answer.json();
}

// "on" | "off" | "blocked" | "install" (iPhone, not on the Home Screen yet) | "none"
export async function pushState() {
  if (typeof window === "undefined") return "none";
  if (isPhoneFromApple() && !installed()) return "install";
  if (!able()) return "none";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  const worker = await navigator.serviceWorker.getRegistration("/");
  return (await worker?.pushManager.getSubscription()) ? "on" : "off";
}

async function subscribe() {
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  const { key } = await fetch("/api/push").then((r) => (r.ok ? r.json() : {}));
  if (!key) throw new Error("Alerts are resting. Try again soon.");
  const raw = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const same = (a) => a && a.byteLength === raw.length && new Uint8Array(a).every((x, i) => x === raw[i]);
  let phone = await worker.pushManager.getSubscription();
  if (phone && !same(phone.options?.applicationServerKey)) {
    await phone.unsubscribe();
    phone = null;
  }
  phone = phone || (await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }));
  await call({ do: "on", phone: phone.toJSON() });
}

export async function turnOnPush() {
  if ((await Notification.requestPermission()) !== "granted") return pushState();
  await subscribe();
  await call({ do: "test" }).catch(() => {});
  return "on";
}
export async function turnOffPush() {
  const worker = await navigator.serviceWorker?.getRegistration("/");
  const phone = await worker?.pushManager.getSubscription();
  if (!phone) return "off";
  await call({ do: "off", endpoint: phone.endpoint }).catch(() => {});
  await phone.unsubscribe();
  return "off";
}
// The same phone, a new sign-in: alerts go to whoever is signed in now.
export async function keepPush() {
  if (able() && Notification.permission === "granted" && (await pushState()) === "on") await subscribe();
}
// Signing out: this phone stops ringing for that person until they are back.
export async function restPush() {
  if (!able()) return;
  const worker = await navigator.serviceWorker.getRegistration("/").catch(() => null);
  const phone = await worker?.pushManager.getSubscription().catch(() => null);
  if (phone) await Promise.race([call({ do: "off", endpoint: phone.endpoint }).catch(() => {}), new Promise((done) => setTimeout(done, 3000))]);
}
export const forgetPush = () => call({ do: "forget" }).catch(() => {});
export function tellPhones(kind, id) {
  if (id) call({ do: "tell", kind, id }, true).catch(() => {});
}
// Pressing an alert opens the right page, whether the site was open or not.
export function onPushOpen(go) {
  if (typeof window === "undefined") return () => {};
  const open = new URL(window.location.href).searchParams.get("open");
  if (open) {
    window.history.replaceState(window.history.state, "", "/");
    go(open);
  }
  const hear = (event) => event.data?.open && go(event.data.open);
  navigator.serviceWorker?.addEventListener("message", hear);
  return () => navigator.serviceWorker?.removeEventListener("message", hear);
}
// An alert reached this phone while the app is open: fetch the news now.
export function onPushNews(go) {
  if (typeof window === "undefined") return () => {};
  const hear = (event) => event.data?.news && go();
  navigator.serviceWorker?.addEventListener("message", hear);
  return () => navigator.serviceWorker?.removeEventListener("message", hear);
}
// This visit started by pressing a ringing call.
export const openedForCall = typeof window !== "undefined" && /^(Call|Answer):/.test(new URL(window.location.href).searchParams.get("open") || "");
