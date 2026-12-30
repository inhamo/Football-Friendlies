// People never see "FirebaseError: permission-denied" or "undefined".
const WORDS = {
  "permission-denied": "This did not save. The problem is on our side, not yours.",
  unauthenticated: "You are signed out. Sign in and try again.",
  unavailable: "There is no connection. Check your internet and try again.",
  "network-request-failed": "There is no connection. Check your internet and try again.",
  "deadline-exceeded": "The connection is slow. Try again.",
  "resource-exhausted": "Grassroots is very busy. Try again in a few minutes.",
  "not-found": "This is no longer there. Go back and refresh.",
  "already-exists": "This was already saved.",
  "too-many-requests": "Too many tries. Wait a few minutes and try again.",
};
const TECHNICAL = /firebase|firestore|undefined|null\b|\bNaN\b|TypeError|ReferenceError|is not a function|JSON|fetch|insufficient permissions|\bat\s+\w+\s*\(|https?:\/\/|\[object|invalid-|auth\//i;
export function plainError(error) {
  const code = String(error?.code || "").split("/").pop();
  if (WORDS[code]) return WORDS[code];
  const message = String(error?.message || "");
  return message && message.length < 220 && !TECHNICAL.test(message) ? message : "";
}
