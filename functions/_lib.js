// Shared by the small server functions in functions/api. Not a page itself.
const HOUR = 36e5;
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export const clean = (value, max) => String(value || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
export class Refuse extends Error {
  constructor(message, status = 403) {
    super(message);
    this.status = status;
  }
}

// ---- who is calling: a Firebase sign-in, checked against Google's public keys
let googleKeys = { at: 0, keys: [] };
export async function whoIs(token, project, now = Date.now(), load) {
  const [head, body, signature] = String(token || "").split(".");
  if (!signature) throw new Refuse("Sign in first.", 401);
  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(bytes(head)));
    claims = JSON.parse(new TextDecoder().decode(bytes(body)));
  } catch {
    throw new Refuse("Sign in first.", 401);
  }
  if (now - googleKeys.at > HOUR || !googleKeys.keys.some((key) => key.kid === header.kid)) {
    const keys = await (load ? load() : fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com").then((r) => r.json()));
    googleKeys = { at: now, keys: keys.keys || [] };
  }
  const jwk = googleKeys.keys.find((key) => key.kid === header.kid);
  const seconds = now / 1000;
  if (header.alg !== "RS256" || !jwk || claims.aud !== project || claims.iss !== `https://securetoken.google.com/${project}` || !claims.sub || claims.exp < seconds || claims.iat > seconds + 300)
    throw new Refuse("Sign in again.", 401);
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(signature), new TextEncoder().encode(`${head}.${body}`)))) throw new Refuse("Sign in again.", 401);
  return claims;
}
// Everyone with a real account (not a visitor looking around).
export async function member(request, env) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const claims = await whoIs(token, env.EXPO_PUBLIC_FIREBASE_PROJECT_ID);
  if (claims.firebase?.sign_in_provider === "anonymous" && !claims.email) throw new Refuse("Join free first.", 401);
  return { token, uid: claims.sub, email: String(claims.email || "").toLowerCase() };
}
export async function answer(name, work) {
  try {
    return await work();
  } catch (problem) {
    if (!(problem instanceof Refuse)) console.error(name, problem?.message);
    return json({ error: problem instanceof Refuse ? problem.message : "Something went wrong." }, problem instanceof Refuse ? problem.status : 500);
  }
}

// ---- Firestore, read with the caller's own rights
const plain = (v) =>
  !v ? undefined
    : "stringValue" in v ? v.stringValue
      : "integerValue" in v ? Number(v.integerValue)
        : "booleanValue" in v ? v.booleanValue
          : "arrayValue" in v ? (v.arrayValue.values || []).map(plain)
            : "mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
              : undefined;
export async function record(project, token, path) {
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}`, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Refuse("That is not yours to send.", 403);
  const found = await response.json();
  return { ...plain({ mapValue: { fields: found.fields } }), changed: Date.parse(found.updateTime) };
}
export const staff = (team) => [...new Set([team.ownerId, ...(team.adminIds || []), ...(team.coachIds || []), ...(team.captainIds || [])].filter(Boolean))];

// A bot with an account can still knock ten thousand times. Each server keeps a
// light count per person and answers "slow down" before touching any database.
const knocks = new Map();
export async function slow(env, uid, door, most) {
  const slot = Math.floor(Date.now() / 60e3);
  const key = `${door}:${uid}`;
  const seen = knocks.get(key);
  const n = seen?.slot === slot ? seen.n + 1 : 1;
  if (knocks.size > 5000) knocks.clear();
  knocks.set(key, { slot, n });
  if (n > most) throw new Refuse("Slow down. Try again in a minute.", 429);
}
