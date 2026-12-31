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
    // challenges and results that are waiting for this person's answer
    const asks = await db.prepare("SELECT (SELECT COUNT(*) FROM dares WHERE b = ?1 AND state = 'ask' AND day >= ?2) + (SELECT COUNT(*) FROM games WHERE b = ?1 AND state = 'waiting') AS n").bind(uid, new Date(now - 864e5).toISOString().slice(0, 10)).first("n").catch(() => 0);
    return json({ online: list.map((row) => row.uid), asks });
  });
}
