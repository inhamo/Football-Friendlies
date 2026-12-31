// Runs every five minutes, called by the small "grassroots-clock" worker.
// Reminds players before a game and closes results nobody answered.
import { answer, json, Refuse } from "../_lib";
import { note } from "../_ring";
import { settle } from "../_games";
import { forgetOld } from "../_gone";

export function onRequest({ request, env }) {
  return answer("tick", async () => {
    const db = env.PUSH_DB;
    const key = db && (await db.prepare("SELECT v FROM settings WHERE k = 'tick'").first("v"));
    if (!key || request.headers.get("x-tick") !== key) throw new Refuse("Not found.", 404);
    const now = Date.now();
    const soon = (await db.prepare("SELECT * FROM dares WHERE state = 'yes' AND start > ? AND start < ? LIMIT 200").bind(now, now + 121 * 60e3).all()).results;
    let rung = 0;
    for (const game of soon) {
      const along = (await db.prepare("SELECT uid FROM joins WHERE dare = ? AND state = 'yes'").bind(game.id).all()).results.map((x) => x.uid);
      for (const uid of [game.a, game.b, ...along]) {
        const wanted = await db.prepare("SELECT remind FROM prefs WHERE uid = ?").bind(uid).first("remind") ?? 15;
        const minutes = Math.round((game.start - now) / 60e3);
        if (!wanted || minutes > wanted + 2) continue;
        const first = await db.prepare("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)").bind(`soon:${game.id}:${game.start}:${uid}`, uid, now).run();
        if (!first.meta.changes) continue;
        const vs = uid === game.a ? game.b_name : uid === game.b ? game.a_name : `${game.a_name} and ${game.b_name}`;
        await note(db, [uid], { title: `You play in ${minutes} minutes`, body: `${vs}, ${game.time}, ${game.place}`, tag: `soon-${game.id}`, open: "Home" }).catch(() => 0);
        rung += 1;
      }
    }
    const closed = await settle(db, now);
    await db.prepare("DELETE FROM notes WHERE at < ?").bind(now - 30 * 864e5).run();
    await forgetOld(db, now);
    return json({ ok: true, rung, closed });
  });
}
