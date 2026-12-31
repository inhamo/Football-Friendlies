// Who is online. A phone with Grassroots open says "here" every minute and a
// half; anyone silent for four minutes is gone. Only ids are sent back, never
// names: the app shows people it can already show.
import { Refuse, answer, json, member, slow } from "../_lib";

const WINDOW = 4 * 60e3;
export function onRequest({ request, env }) {
  return answer("here", async () => {
    const db = env.PUSH_DB;
    if (!db) throw new Refuse("Not set up yet.", 503);
    if (request.method !== "POST") throw new Refuse("Not allowed.", 405);
    const { uid } = await member(request, env);
    await slow(env, uid, "here", 12);
    const ask = JSON.parse((await request.text()).slice(0, 200) || "{}");
    const now = Date.now();
    if (ask.hide) await db.prepare("DELETE FROM here WHERE uid = ?").bind(uid).run();
    else await db.prepare("INSERT INTO here (uid, at) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET at = ?2").bind(uid, now).run();
    const list = (await db.prepare("SELECT uid FROM here WHERE at > ? AND uid <> ? ORDER BY at DESC LIMIT 300").bind(now - WINDOW, uid).all()).results;
    // what is waiting for this person's answer, news, and somebody calling now
    const asks = await db.prepare("SELECT (SELECT COUNT(*) FROM dares WHERE b = ?1 AND state = 'ask' AND start > ?2) + (SELECT COUNT(*) FROM games WHERE b = ?1 AND state = 'waiting') + (SELECT COUNT(*) FROM joins j JOIN dares d ON d.id = j.dare WHERE j.uid = ?1 AND j.state = 'ask' AND d.state = 'yes' AND d.start > ?2) AS n").bind(uid, now).first("n").catch(() => 0);
    const news = await db.prepare("SELECT MAX(at) AS n FROM notes WHERE uid = ? AND seen = 0").bind(uid).first("n").catch(() => 0);
    const call = await db.prepare("SELECT id, a_name AS name FROM calls WHERE b = ? AND state = 'ring' AND at > ? ORDER BY at DESC LIMIT 1").bind(uid, now - 60e3).first().catch(() => null);
    // only people with an agreed game can be called, so only their phones listen closely
    const callable = Boolean(await db.prepare("SELECT 1 AS x FROM pairs WHERE open = 1 AND (a = ?1 OR b = ?1) LIMIT 1").bind(uid).first().catch(() => null));
    return json({ callable, online: list.map((row) => row.uid), asks, news: news || 0, call: call || null });
  });
}
