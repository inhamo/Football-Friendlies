// Phone alerts. Runs on Cloudflare Pages, next to the website. Free.
//
// Nobody can make a phone ring with words of their own: the caller only names a
// challenge or a chat. This function reads the real record from Firestore with
// the caller's own sign-in, checks they are part of it, and writes the words.
import { buildPushPayload } from "@block65/webcrypto-web-push";

const SITE = "https://alone-grassroots.pages.dev";
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const HOUR = 36e5;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const clean = (value, max) => String(value || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
class Refuse extends Error {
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
  return claims.sub;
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
async function record(project, token, path) {
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}`, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Refuse("That is not yours to send.", 403);
  const found = await response.json();
  return { ...plain({ mapValue: { fields: found.fields } }), changed: Date.parse(found.updateTime) };
}
const staff = (team) => [...new Set([team.ownerId, ...(team.adminIds || []), ...(team.coachIds || []), ...(team.captainIds || [])].filter(Boolean))];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (terms = {}) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(terms.day || "") ? new Date(`${terms.day}T12:00:00Z`) : null;
  return [date ? `${DAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}` : "", clean(terms.time, 12), terms.venue ? `at ${clean(terms.venue, 50)}` : ""].filter(Boolean).join(" ");
};

// What to say, and to whom. `read` fetches one record as the caller.
export async function compose(kind, id, uid, read, now = Date.now()) {
  if (!/^[\w-]{1,200}$/.test(id || "")) throw new Refuse("Unknown.", 400);
  if (kind === "challenge") {
    const ask = await read(`matchRequests/${id}`);
    const others = ask.recipientUserIds || [];
    if (ask.ownerId !== uid && !others.includes(uid)) throw new Refuse("That is not yours to send.");
    if (now - ask.changed > 10 * 60e3) throw new Refuse("Too late to send that.", 409);
    if (ask.type === "team_join") {
      const team = await read(`teams/${clean(ask.teamId, 200)}`);
      const said = ask.ownerId === uid
        ? { to: staff(team).filter((x) => others.includes(x)), title: `Someone wants to join ${clean(team.name, 40)}`, body: "Open to say yes or no.", open: "Matches" }
        : staff(team).includes(uid) && ask.status === "accepted" ? { to: [ask.ownerId], title: `You are in ${clean(team.name, 40)}`, body: "The team said yes.", open: "Teams" } : null;
      if (!said) throw new Refuse("Nothing to say.", 409);
      return { ...said, once: `${kind}:${id}:${ask.status}:${ask.changed}` };
    }
    const [mine, theirs] = await Promise.all([read(`teams/${clean(ask.senderTeamId, 200)}`), read(`teams/${clean(ask.recipientTeamId, 200)}`)]);
    const once = `${kind}:${id}:${ask.status}:${ask.changed}`;
    if (ask.ownerId === uid && ["pending", "negotiating"].includes(ask.status)) {
      if (!staff(mine).includes(uid)) throw new Refuse("That is not your team.");
      const to = staff(theirs).filter((x) => others.includes(x));
      const name = clean(mine.name, 40);
      return ask.status === "pending"
        ? { to, once, title: `${name} challenged you!`, body: when(ask.terms) ? `${when(ask.terms)}. Do you accept?` : "Do you accept?", open: "Matches" }
        : { to, once, title: `${name} suggested a change`, body: when(ask.terms) || "Open to see it.", open: "Matches" };
    }
    if (others.includes(uid) && staff(theirs).includes(uid) && ["accepted", "declined", "rejected"].includes(ask.status)) {
      const name = clean(theirs.name, 40);
      return ask.status === "accepted"
        ? { to: [ask.ownerId], once, title: `${name} said yes. Game on!`, body: when(ask.terms) || "Open to see the match.", open: "Matches" }
        : { to: [ask.ownerId], once, title: `${name} cannot play this time`, body: "Find another team near you.", open: "Teams" };
    }
    throw new Refuse("Nothing to say.", 409);
  }
  if (kind === "message") {
    const chat = await read(`conversations/${id}`);
    if (!(chat.participantIds || []).includes(uid) || chat.blockedBy?.length) throw new Refuse("That is not your chat.");
    if (chat.lastMessageSenderId !== uid || now - chat.changed > 10 * 60e3) throw new Refuse("Nothing new to tell.", 409);
    const me = await read(`users/${uid}`).catch(() => ({}));
    // The words of the message stay in the app: phones show alerts on a locked screen.
    return { to: chat.participantIds.slice(0, 60), quiet: `message:${id}:${uid}:${Math.floor(now / 12e4)}`, title: `${clean(me.displayName, 40) || "Someone"} sent you a message`, body: "Open Grassroots to read it.", open: "Chat" };
  }
  throw new Refuse("Unknown.", 400);
}

// ---- our own sending key: made once, kept only in this database
async function keys(db) {
  const read = () => db.prepare("SELECT v FROM settings WHERE k = 'vapid'").first("v");
  let saved = await read();
  if (!saved) {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
    const open = btoa(String.fromCharCode(...raw)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    await db.prepare("INSERT OR IGNORE INTO settings (k, v) VALUES ('vapid', ?)").bind(JSON.stringify({ open, secret: (await crypto.subtle.exportKey("jwk", pair.privateKey)).d })).run();
    saved = await read();
  }
  return JSON.parse(saved);
}

async function ring(db, uids, note) {
  if (!uids.length) return 0;
  const { open, secret } = await keys(db);
  const vapid = { subject: SITE, publicKey: open, privateKey: secret };
  const phones = (await db.prepare(`SELECT endpoint, p256dh, auth FROM phones WHERE uid IN (${uids.map(() => "?").join(",")}) LIMIT 100`).bind(...uids).all()).results;
  const sent = await Promise.all(phones.map(async (phone) => {
    try {
      const sealed = await buildPushPayload(
        { data: note, options: { ttl: 86400, urgency: "high" } },
        { endpoint: phone.endpoint, expirationTime: null, keys: { p256dh: phone.p256dh, auth: phone.auth } },
        vapid,
      );
      const answer = await fetch(phone.endpoint, { ...sealed, method: "POST" });
      if (answer.status === 404 || answer.status === 410) await db.prepare("DELETE FROM phones WHERE endpoint = ?").bind(phone.endpoint).run();
      else if (!answer.ok) console.error("push refused", answer.status, new URL(phone.endpoint).hostname);
      return answer.ok ? 1 : 0;
    } catch (problem) {
      console.error("push not sent", problem?.message);
      return 0;
    }
  }));
  return sent.reduce((a, b) => a + b, 0);
}

export async function onRequest({ request, env }) {
  const db = env.PUSH_DB;
  const project = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  try {
    if (!db || !project) throw new Refuse("Alerts are not set up yet.", 503);
    if (request.method === "GET") return json({ key: (await keys(db)).open });
    if (request.method !== "POST") throw new Refuse("Not allowed.", 405);
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    const uid = await whoIs(token, project);
    const text = await request.text();
    if (text.length > 4000) throw new Refuse("Too long.", 413);
    let ask;
    try {
      ask = JSON.parse(text);
    } catch {
      throw new Refuse("Unknown.", 400);
    }
    const now = Date.now();
    if (ask.do === "on") {
      const { endpoint, keys: k } = ask.phone || {};
      let host = "";
      try {
        const url = new URL(endpoint);
        host = url.protocol === "https:" ? url.hostname : "";
      } catch {}
      if (!PUSH_HOSTS.test(host) || endpoint.length > 1000 || !/^[\w-]{80,100}=*$/.test(k?.p256dh || "") || !/^[\w-]{16,40}=*$/.test(k?.auth || "")) throw new Refuse("This phone cannot get alerts.", 400);
      await db.prepare("INSERT INTO phones (endpoint, uid, p256dh, auth, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(endpoint) DO UPDATE SET uid = ?2, p256dh = ?3, auth = ?4, at = ?5").bind(endpoint, uid, k.p256dh, k.auth, now).run();
      await db.prepare("DELETE FROM phones WHERE uid = ?1 AND endpoint NOT IN (SELECT endpoint FROM phones WHERE uid = ?1 ORDER BY at DESC LIMIT 8)").bind(uid).run();
      return json({ ok: true });
    }
    if (ask.do === "off") {
      await db.prepare("DELETE FROM phones WHERE uid = ? AND endpoint = ?").bind(uid, String(ask.endpoint || "")).run();
      return json({ ok: true });
    }
    if (ask.do === "forget") {
      await db.prepare("DELETE FROM phones WHERE uid = ?").bind(uid).run();
      return json({ ok: true });
    }
    // every way of ringing a phone counts towards the hourly limit
    if (ask.do !== "tell" && ask.do !== "test") throw new Refuse("Unknown.", 400);
    const lately = await db.prepare("SELECT COUNT(*) AS n FROM sent WHERE uid = ? AND at > ?").bind(uid, now - HOUR).first("n");
    if (lately >= 40) throw new Refuse("Too many alerts. Try later.", 429);
    if (ask.do === "test") {
      await db.prepare("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)").bind(`test:${uid}:${now}`, uid, now).run();
      return json({ sent: await ring(db, [uid], { title: "Alerts are on", body: "We will tell you when someone challenges you.", open: "Home", tag: "test" }) });
    }
    const say = await compose(ask.kind, ask.id, uid, (path) => record(project, token, path), now);
    const key = say.once || say.quiet;
    const fresh = await db.prepare("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)").bind(key, uid, now).run();
    if (!fresh.meta.changes) return json({ sent: 0 });
    await db.prepare("DELETE FROM sent WHERE at < ?").bind(now - 48 * HOUR).run();
    const to = [...new Set(say.to)].filter((x) => x && x !== uid).slice(0, 60);
    return json({ sent: await ring(db, to, { title: say.title, body: say.body, open: say.open, tag: `${ask.kind}-${ask.id}`.slice(0, 120) }) });
  } catch (problem) {
    if (!(problem instanceof Refuse)) console.error("push", problem?.message);
    return json({ error: problem instanceof Refuse ? problem.message : "Something went wrong." }, problem instanceof Refuse ? problem.status : 500);
  }
}
