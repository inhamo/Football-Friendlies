// Making a phone ring. Shared by functions/api/push.js and functions/api/match.js.
import { buildPushPayload } from "@block65/webcrypto-web-push";

const SITE = "https://alone-grassroots.pages.dev";
// ---- our own sending key: made once, kept only in this database
export async function keys(db) {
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

export async function ring(db, uids, note, ttl = 86400) {
  if (!uids.length) return 0;
  const { open, secret } = await keys(db);
  const vapid = { subject: SITE, publicKey: open, privateKey: secret };
  const phones = (await db.prepare(`SELECT endpoint, p256dh, auth FROM phones WHERE uid IN (${uids.map(() => "?").join(",")}) LIMIT 100`).bind(...uids).all()).results;
  const sent = await Promise.all(phones.map(async (phone) => {
    try {
      const sealed = await buildPushPayload(
        { data: note, options: { ttl, urgency: "high" } },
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

// The same words kept inside the app too, for people whose phone does not ring.
export async function note(db, uids, words) {
  if (!uids.length) return 0;
  const now = Date.now();
  const { title = "", body = "", open = "Home", tag = "" } = words;
  await db.batch(uids.map((uid) => db.prepare("INSERT INTO notes (id, uid, title, body, open, at, seen) VALUES (?1,?2,?3,?4,?5,?6,0) ON CONFLICT(id) DO UPDATE SET title = ?3, body = ?4, open = ?5, at = ?6, seen = 0").bind(`${uid}:${tag || now}`, uid, title, body, open, now)));
  return ring(db, uids, words);
}
