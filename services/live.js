// Who is online, and the picture board. The server halves are functions/api/here.js
// and functions/api/pictures.js.
import { Platform } from "react-native";
import { firebaseAuth } from "./firebaseClient";

const BASE = Platform.OS === "web" ? "" : "https://alonegrassroots.com";

async function call(path, { method = "POST", headers = {}, body } = {}) {
  const user = firebaseAuth?.currentUser;
  if (!user || user.isAnonymous) throw new Error("Join free first.");
  const token = await user.getIdToken();
  let answer;
  try {
    answer = await fetch(`${BASE}${path}`, { method, headers: { authorization: `Bearer ${token}`, ...headers }, body });
  } catch {
    throw new Error("There is no connection. Check your internet and try again.");
  }
  const said = await answer.json().catch(() => null);
  if (!answer.ok || !said) throw new Error(said?.error || "That did not work. Try again.");
  return said;
}

export async function sayHere(hide) {
  const said = await call("/api/here", { body: JSON.stringify(hide ? { hide: true } : {}) });
  return { online: said.online || [], asks: said.asks || 0, news: said.news || 0, call: said.call || null, callable: Boolean(said.callable) };
}

export const pictureUri = (id) => `${BASE}/api/pictures?id=${id}`;
export async function loadPictures({ sport = "", match = "", before = "" } = {}) {
  const ask = Object.entries({ sport, match, before }).filter(([, value]) => value).map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return (await call(`/api/pictures?${ask.join("&") || "all=1"}`, { method: "GET" })).pictures || [];
}
export const addPicture = (blob, words) => call("/api/pictures", { headers: { "content-type": "image/jpeg", "x-picture": encodeURIComponent(JSON.stringify(words)) }, body: blob });
export const removePicture = (id) => call("/api/pictures", { body: JSON.stringify({ do: "remove", id }) });
export const reportPicture = (id) => call("/api/pictures", { body: JSON.stringify({ do: "report", id }) });
export const forgetPictures = () => call("/api/pictures", { body: JSON.stringify({ do: "forget" }) });

// Matching players one to one (functions/api/match.js).
export const askMatch = (sport, ask) => call("/api/match", { body: JSON.stringify({ sport, ...ask }) });
export const callPhone = (ask) => call("/api/call", { body: JSON.stringify(ask) });
export const forgetMatches = () => call("/api/match", { body: JSON.stringify({ do: "forget" }) });

// The owner's page (functions/api/members.js): each phone writes its own line.
export const askMembers = (ask) => call("/api/members", { body: JSON.stringify(ask) });

// One visit a day for each phone, counted after a real touch so robots are left out.
const cameFrom = (() => {
  if (Platform.OS !== "web" || typeof window === "undefined") return "";
  try {
    const said = new URLSearchParams(window.location.search).get("from");
    const site = document.referrer ? new URL(document.referrer).hostname : "";
    return said || (site === window.location.hostname ? "" : site.replace(/^www\./, ""));
  } catch {
    return "";
  }
})();
export function countVisit() {
  if (Platform.OS !== "web" || typeof window === "undefined" || navigator.webdriver) return;
  const send = () => {
    window.removeEventListener("pointerup", send);
    setTimeout(() => {
      try {
        const day = new Date().toDateString();
        if (localStorage.getItem("grassroots.visit") === day) return;
        let id = localStorage.getItem("grassroots.visitor");
        if (!id) localStorage.setItem("grassroots.visitor", (id = [...crypto.getRandomValues(new Uint8Array(9))].map((n) => n.toString(16).padStart(2, "0")).join("")));
        fetch("/api/members", { method: "POST", body: JSON.stringify({ do: "visit", id, from: cameFrom }) }).then((said) => said.ok && localStorage.setItem("grassroots.visit", day)).catch(() => {});
      } catch {
        // a browser that keeps nothing is not counted
      }
    }, 2500);
  };
  window.addEventListener("pointerup", send);
}
