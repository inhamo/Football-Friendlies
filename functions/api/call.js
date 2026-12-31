// Voice calls. The sound goes straight from phone to phone; this only introduces
// the two phones to each other. Only people with an agreed game can call.
import { Refuse, answer, clean, json, member, record, slow } from "../_lib";
import { note, ring } from "../_ring";

const ID = /^[\w-]{1,128}$/;
const RING = 60e3;
const notice = (name, id) => ({ title: `${name} is calling you`, body: "Tap to answer", tag: "call", open: `Call:${id}` });
const sound = (sdp) => typeof sdp === "string" && sdp.length < 12000 && sdp.startsWith("v=0") && sdp.includes("m=audio") && !sdp.includes("m=video");

export function onRequest({ request, env }) {
  return answer("call", async () => {
    const db = env.PUSH_DB;
    const project = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
    if (!db || !project) throw new Refuse("Calls are not set up yet.", 503);
    if (request.method !== "POST") throw new Refuse("Not allowed.", 405);
    let ask;
    try {
      ask = JSON.parse((await request.text()).slice(0, 14000));
    } catch {
      throw new Refuse("Unknown.", 400);
    }
    const now = Date.now();
    // "No" pressed on the phone's notice, with Grassroots closed. The long random
    // id reached only the two phones, and all it can do is stop that ringing.
    if (ask?.do === "no") {
      if (!/^[a-f0-9]{24}$/.test(ask.id || "")) throw new Refuse("Unknown.", 400);
      await slow(env, ask.id, "no", 5);
      await db.prepare("UPDATE calls SET state = 'end', offer = '', answer = '' WHERE id = ? AND state = 'ring'").bind(ask.id).run();
      return json({ ok: true });
    }
    const { uid, token } = await member(request, env);
    await slow(env, uid, "call", 240);
    // an open app asks this every few seconds, so a call rings without leaving it
    if (ask.do === "wait") {
      const call = await db.prepare("SELECT id, a_name AS name FROM calls WHERE b = ? AND state = 'ring' AND at > ? ORDER BY at DESC LIMIT 1").bind(uid, now - RING).first();
      return json({ call: call || null });
    }
    if (ask.do === "start") {
      const them = ask.who;
      if (!ID.test(them || "") || them === uid || !sound(ask.offer)) throw new Refuse("Unknown.", 400);
      const known = await db.prepare("SELECT 1 AS x FROM pairs WHERE open = 1 AND ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1)) LIMIT 1").bind(uid, them).first();
      const blocked = await db.prepare("SELECT 1 AS x FROM swipes WHERE yes = -1 AND ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1)) LIMIT 1").bind(uid, them).first();
      if (!known || blocked) throw new Refuse("You can call after you two agree a game.");
      const me = await record(project, token, `users/${uid}`);
      if (me.agreed?.age !== "18+") throw new Refuse("Calls are for members who are 18 or over.");
      const lately = await db.prepare("SELECT COUNT(*) AS n FROM calls WHERE a = ? AND b = ? AND at > ?").bind(uid, them, now - 36e5).first("n");
      if (lately >= 5) throw new Refuse("You called a lot. Try again later.", 429);
      const id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const name = clean(me.displayName, 40) || "A player";
      await db.batch([
        db.prepare("DELETE FROM calls WHERE at < ?").bind(now - 864e5),
        db.prepare("INSERT INTO calls (id, a, b, a_name, offer, state, at) VALUES (?,?,?,?,?,'ring',?)").bind(id, uid, them, name, ask.offer, now),
      ]);
      const phones = await ring(db, [them], notice(name, id), 45).catch(() => 0);
      return json({ id, rings: phones > 0 });
    }
    const call = ID.test(ask.id || "") && (await db.prepare("SELECT * FROM calls WHERE id = ? AND (a = ? OR b = ?)").bind(ask.id, uid, uid).first());
    if (!call) throw new Refuse("That call has ended.", 404);
    const live = call.state === "ring" && now - call.at > RING ? "end" : call.state;
    // a phone rings again and again, not once, until it is picked up or its app shows the call
    if (ask.do === "again") {
      if (call.a !== uid || live !== "ring") return json({ ok: false });
      const mine = await db.prepare("UPDATE calls SET rung = ?1 WHERE id = ?2 AND state = 'ring' AND rung < ?1 - 4500").bind(now, call.id).run();
      if (mine.meta.changes) await ring(db, [call.b], notice(call.a_name, call.id), 10).catch(() => 0);
      return json({ ok: true });
    }
    if (ask.do === "look" && call.b === uid && live === "ring") await db.prepare("UPDATE calls SET rung = ? WHERE id = ? AND state = 'ring'").bind(now + 36e5, call.id).run();
    if (ask.do === "look") return json({ state: live, name: call.a_name, uid: call.a, ...(call.b === uid ? { offer: call.offer } : { answer: call.answer }) });
    if (ask.do === "answer") {
      if (call.b !== uid || live !== "ring" || !sound(ask.answer)) throw new Refuse("That call has ended.", 409);
      await db.prepare("UPDATE calls SET answer = ?, state = 'on' WHERE id = ? AND state = 'ring'").bind(ask.answer, call.id).run();
      return json({ ok: true });
    }
    if (ask.do === "end") {
      await db.prepare("UPDATE calls SET state = 'end', offer = '', answer = '' WHERE id = ?").bind(call.id).run();
      // nobody picked up: the ringing notice becomes a missed call
      if (call.state === "ring" && call.a === uid) await note(db, [call.b], { title: `Missed call from ${call.a_name}`, body: "Open Grassroots to call back.", tag: "call", open: "Home" }).catch(() => 0);
      return json({ ok: true });
    }
    throw new Refuse("Unknown.", 400);
  });
}
