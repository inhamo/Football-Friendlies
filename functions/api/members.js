// Who joined and where they got stuck, for the owner only. Each phone writes its
// own line; only the account named in settings 'owner' can read the list.
// Never stored here: chats, passwords, dates of birth, exact places.
import { Refuse, answer, clean, json, member, slow } from "../_lib";

const DAY = 864e5;
const today = (now) => new Date(now + 2 * 36e5).toISOString().slice(0, 10); // Harare
// a phone sign-in is kept as 263771234567@phone...
const reach = (login) => {
  const phone = /^(\d{8,15})@phone/.exec(login || "")?.[1] || "";
  return phone ? { phone } : { email: login || "" };
};

export function onRequest({ request, env }) {
  return answer("members", async () => {
    const db = env.PUSH_DB;
    if (!db) throw new Refuse("Not set up yet.", 503);
    if (request.method !== "POST") throw new Refuse("Not allowed.", 405);
    let ask;
    try {
      ask = JSON.parse((await request.text()).slice(0, 600));
    } catch {
      throw new Refuse("Unknown.", 400);
    }
    const now = Date.now();
    const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
    const all = async (sql, ...args) => (await db.prepare(sql).bind(...args).all()).results;

    // a visit: a random number made on the phone and the site they came from, nothing about the person
    if (ask.do === "visit") {
      await slow(env, request.headers.get("cf-connecting-ip") || "?", "visit", 20);
      if (!/^[a-z0-9]{12,24}$/.test(ask.id || "")) throw new Refuse("Unknown.", 400);
      await run("INSERT OR IGNORE INTO visits (day, id, src) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM visits WHERE day = ?1) < 20000", today(now), ask.id, clean(ask.from, 40).toLowerCase().replace(/[^a-z0-9.-]/g, ""));
      return json({ ok: true });
    }

    const { uid, email } = await member(request, env);
    await slow(env, uid, "members", 30);
    const owner = (await db.prepare("SELECT v FROM settings WHERE k = 'owner'").first("v")) === uid;

    if (ask.do === "in") {
      const has = ["card", "team", "coach"].filter((item) => Array.isArray(ask.has) && ask.has.includes(item)).join();
      const sport = /^[a-z_]{2,30}$/.test(ask.sport || "") ? ask.sport : "";
      const step = ["who", "put", "last", "done"].includes(ask.step) ? ask.step : "";
      const alerts = ask.alerts === "on" ? "on" : "off";
      await run(
        `INSERT INTO members (uid, name, login, sport, has, step, alerts, minor, first, last) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,COALESCE((SELECT at FROM names WHERE uid = ?1), ?9),?9)
         ON CONFLICT(uid) DO UPDATE SET name = ?2, login = ?3, sport = ?4, has = ?5, step = CASE WHEN ?6 = '' THEN step ELSE ?6 END, alerts = ?7, minor = ?8, last = ?9`,
        uid, clean(ask.name, 40), email.slice(0, 120), sport, has, step, alerts, ask.minor ? 1 : 0, now);
      return json({ ok: true, owner });
    }

    if (!owner) throw new Refuse("Not allowed.", 403);
    if (ask.do === "told") {
      await run("UPDATE members SET told = ? WHERE uid = ?", now, clean(ask.who, 128));
      return json({ ok: true });
    }
    if (ask.do === "list") {
      const people = await all(
        `SELECT m.*, n.handle, (SELECT COUNT(*) FROM phones p WHERE p.uid = m.uid) AS phones FROM members m LEFT JOIN names n ON n.uid = m.uid ORDER BY m.first DESC LIMIT 500`);
      const days = await all("SELECT day, COUNT(*) AS n FROM visits WHERE day >= ? GROUP BY day ORDER BY day DESC", today(now - 6 * DAY));
      const from = await all("SELECT src, COUNT(DISTINCT id) AS n FROM visits WHERE day >= ? AND src <> '' GROUP BY src ORDER BY n DESC LIMIT 6", today(now - 6 * DAY));
      const week = await db.prepare("SELECT COUNT(DISTINCT id) AS n FROM visits WHERE day >= ?").bind(today(now - 6 * DAY)).first("n");
      await run("DELETE FROM visits WHERE day < ?", today(now - 90 * DAY));
      return json({
        people: people.map(({ login, phones, ...p }) => ({ ...p, has: p.has ? p.has.split(",") : [], alerts: p.alerts === "on" || phones > 0, minor: Boolean(p.minor), ...reach(login), me: p.uid === uid })),
        visits: { today: days.find((d) => d.day === today(now))?.n || 0, week, from },
      });
    }
    throw new Refuse("Unknown.", 400);
  });
}
