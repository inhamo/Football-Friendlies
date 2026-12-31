// Matching players one to one. Both have to say yes before either can see that
// the other did. Results count only when the other player agrees.
import { Refuse, answer, clean, json, member, record, slow } from "../_lib";
import { hasBadWords } from "../../services/words";
import { ring } from "../_ring";
import { deck, km, newRatings, startRating } from "../_score";

const DAY = 864e5;
const SPORT = /^[a-z_]{2,30}$/;
const ID = /^[\w-]{1,128}$/;
const pairId = (sport, x, y) => `${sport}:${[x, y].sort().join(":")}`;
const NEED = 3; // marks from this many different people before anything is shown

const HISTORY = `SELECT b AS uid, SUM(CASE WHEN stars > 0 THEN stars ELSE 0 END) AS stars, SUM(CASE WHEN stars > 0 THEN 1 ELSE 0 END) AS starred,
  SUM(CASE WHEN paid = 1 THEN 1 ELSE 0 END) AS paid, SUM(CASE WHEN paid IS NOT NULL THEN 1 ELSE 0 END) AS payAsked,
  SUM(CASE WHEN came = 1 THEN 1 ELSE 0 END) AS came, SUM(CASE WHEN came IS NOT NULL THEN 1 ELSE 0 END) AS cameAsked, COUNT(DISTINCT a) AS people
  FROM marks WHERE sport = ?1 GROUP BY b`;

// The marks table is added up once a minute per sport, not for every person.
const kept = new Map();
async function once(key, work, ms = 60e3) {
  const now = Date.now();
  const old = kept.get(key);
  if (old && now - old.at < ms) return old.value;
  const value = await work();
  if (kept.size > 200) kept.clear();
  kept.set(key, { at: now, value });
  return value;
}

const row = (p, marks = {}, month = 0) => ({ ...p, days: p.days ? p.days.split(",") : [], stars: 0, starred: 0, paid: 0, payAsked: 0, came: 0, cameAsked: 0, people: 0, ...marks, month });
// What other people may see. Good things are shown; a poor record only moves
// someone down the pile, it is never written on their card.
const card = (p) => ({
  uid: p.uid, name: p.name, level: p.level, format: p.format, area: p.area, days: p.days, time: p.time, note: p.note,
  rating: p.games >= NEED ? Math.round(p.elo) : null, games: p.games,
  stars: p.people >= NEED && p.starred ? Math.round((p.stars / p.starred) * 10) / 10 : null,
  pays: p.people >= NEED && p.payAsked >= NEED && p.paid / p.payAsked >= 0.9,
  comes: p.people >= NEED && p.cameAsked >= NEED && p.came / p.cameAsked >= 0.9,
});

export function onRequest({ request, env }) {
  return answer("match", async () => {
    const db = env.PUSH_DB;
    const project = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
    if (!db || !project) throw new Refuse("Matching is not set up yet.", 503);
    if (request.method !== "POST") throw new Refuse("Not allowed.", 405);
    const { uid, token } = await member(request, env);
    let ask;
    try {
      ask = JSON.parse((await request.text()).slice(0, 2000));
    } catch {
      throw new Refuse("Unknown.", 400);
    }
    const all = async (sql, ...args) => (await db.prepare(sql).bind(...args).all()).results;
    const one = (sql, ...args) => db.prepare(sql).bind(...args).first();
    const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
    const now = Date.now();

    await slow(env, uid, "match", 120);
    if (ask.do === "forget") {
      await db.batch([
        db.prepare("DELETE FROM players WHERE uid = ?").bind(uid),
        db.prepare("DELETE FROM swipes WHERE a = ?1 OR b = ?1").bind(uid),
        db.prepare("DELETE FROM marks WHERE a = ?1 OR b = ?1").bind(uid),
        db.prepare("DELETE FROM games WHERE a = ?1 OR b = ?1").bind(uid),
        db.prepare("DELETE FROM pairs WHERE a = ?1 OR b = ?1").bind(uid),
        db.prepare("DELETE FROM dares WHERE a = ?1 OR b = ?1").bind(uid),
      ]);
      return json({ ok: true });
    }
    const sport = ask.sport;
    if (!SPORT.test(sport || "")) throw new Refuse("Unknown sport.", 400);
    const them = ask.who;
    const needThem = () => {
      if (!ID.test(them || "") || them === uid) throw new Refuse("Unknown player.", 400);
    };
    const mine = () => one("SELECT * FROM players WHERE uid = ? AND sport = ?", uid, sport);
    const tell = (who, note) => ring(db, [who], { ...note, open: "Partners" }).catch(() => 0);

    if (ask.do === "off") {
      await run("UPDATE players SET live = 0 WHERE uid = ? AND sport = ?", uid, sport);
      return json({ ok: true });
    }

    if (ask.do === "deck") {
      const profile = await record(project, token, `users/${uid}`);
      if (profile.agreed?.age !== "18+") throw new Refuse("Player matching is for members who are 18 or over.");
      const today = new Date(now - DAY / 2).toISOString().slice(0, 10);
      const dares = (await all("SELECT * FROM dares WHERE sport = ?1 AND (a = ?2 OR b = ?2) AND state IN ('ask','yes') AND day >= ?3 ORDER BY state, day LIMIT 20", sport, uid, today))
        .map((d) => ({ id: d.id, mine: d.a === uid, uid: d.a === uid ? d.b : d.a, name: d.a === uid ? d.b_name : d.a_name, day: d.day, time: d.time, place: d.place, state: d.state }));
      const post = await record(project, token, `partnerPosts/${uid}_${sport}`).catch(() => null);
      if (!post) {
        await run("UPDATE players SET live = 0 WHERE uid = ? AND sport = ?", uid, sport);
        return json({ needsPost: true, dares, cards: [], matches: [], table: [] });
      }
      // about five kilometres, never the exact spot
      const spot = (x, most) => (Number.isFinite(x) && Math.abs(x) <= most ? Math.round(x * 20) / 20 : null);
      if (hasBadWords(`${post.name} ${post.note} ${post.area}`)) throw new Refuse("Please take the rude word out of your post.", 400);
      const level = clean(post.level, 30);
      await run(
        `INSERT INTO players (uid, sport, name, level, format, area, town, lat, lon, days, time, note, elo, seen) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)
         ON CONFLICT(uid, sport) DO UPDATE SET name=?3, format=?5, area=?6, town=?7, lat=?8, lon=?9, days=?10, time=?11, note=?12, seen=?14, live=1,
         elo = CASE WHEN games = 0 THEN ?13 ELSE elo END, level = ?4`,
        uid, sport, clean(post.name, 40), level, clean(post.format, 20), clean(post.area, 80), clean(ask.town, 60).toLowerCase(), spot(ask.lat, 90), spot(ask.lon, 180),
        (Array.isArray(post.days) ? post.days : []).map((d) => clean(d, 3)).slice(0, 7).join(","), clean(post.time, 5), clean(post.note, 140), startRating(level), now,
      );
      const [players, history, mySwipes, likes, games, months, pairs] = await Promise.all([
        all("SELECT * FROM players WHERE sport = ? AND (live = 1 AND seen > ? OR uid = ?) ORDER BY seen DESC LIMIT 400", sport, now - 60 * DAY, uid),
        once(`marks:${sport}`, () => all(HISTORY, sport)),
        all("SELECT b, yes, at FROM swipes WHERE sport = ? AND a = ?", sport, uid),
        all("SELECT a, yes FROM swipes WHERE sport = ? AND b = ? AND yes <> 0", sport, uid),
        all("SELECT * FROM games WHERE sport = ?1 AND (a = ?2 OR b = ?2) AND state <> 'no' ORDER BY at DESC LIMIT 200", sport, uid),
        once(`month:${sport}`, () => all("SELECT uid, COUNT(*) AS n FROM (SELECT a AS uid FROM games WHERE sport = ?1 AND at > ?2 AND state = 'yes' UNION ALL SELECT b FROM games WHERE sport = ?1 AND at > ?2 AND state = 'yes') GROUP BY uid", sport, now - 30 * DAY)),
        all("SELECT * FROM pairs WHERE sport = ?1 AND open = 1 AND (a = ?2 OR b = ?2) ORDER BY at DESC LIMIT 60", sport, uid),
      ]);
      const marks = Object.fromEntries(history.map((h) => [h.uid, h]));
      const month = Object.fromEntries(months.map((m) => [m.uid, m.n]));
      const people = players.map((p) => row(p, marks[p.uid], month[p.uid] || 0));
      const me = people.find((p) => p.uid === uid);
      const byId = Object.fromEntries(people.map((p) => [p.uid, p]));
      const bonds = {};
      const bond = (id) => (bonds[id] = bonds[id] || {});
      for (const game of games.filter((g) => g.state === "yes")) {
        const other = bond(game.a === uid ? game.b : game.a);
        if (!other.played) {
          other.lastAt = game.at;
          other.lastLost = game.result !== "draw" && game.result !== uid;
        }
        other.played = (other.played || 0) + 1;
      }
      likes.filter((l) => l.yes === 1).forEach((l) => { bond(l.a).likesMe = true; });
      const rivals = Object.keys(bonds).filter((id) => bonds[id].played).slice(0, 20);
      if (rivals.length) {
        const holes = rivals.map(() => "?").join(",");
        const links = await all(`SELECT DISTINCT a, b FROM games WHERE sport = ? AND state = 'yes' AND (a IN (${holes}) OR b IN (${holes})) LIMIT 400`, sport, ...rivals, ...rivals);
        for (const link of links) for (const [friend, other] of [[link.a, link.b], [link.b, link.a]]) if (rivals.includes(friend) && other !== uid && !rivals.includes(other)) bond(other).friends = (bond(other).friends || 0) + 1;
      }
      const liked = mySwipes.filter((s) => s.yes === 1 && byId[s.b]).map((s) => byId[s.b].elo - me.elo);
      if (liked.length >= 3) {
        const taste = liked.reduce((a, b) => a + b, 0) / liked.length;
        people.forEach((p) => { bond(p.uid).taste = taste; });
      }
      const blocked = new Set([...likes, ...mySwipes].filter((x) => x.yes === -1).map((x) => x.a || x.b));
      const swiped = Object.fromEntries(mySwipes.map((s) => [s.b, s]));
      const paired = new Set(pairs.map((p) => (p.a === uid ? p.b : p.a)));
      const free = people.filter((p) => {
        if (p.uid === uid || blocked.has(p.uid) || paired.has(p.uid)) return false;
        if ((km(me, p) ?? 0) > 150) return false; // nobody travels that far for a game
        const past = swiped[p.uid];
        return !past || (past.yes === 0 && now - past.at > 14 * DAY);
      });
      const cards = deck(me, free, bonds, now).map((item) => ({ ...card(item.them), why: item.why, revenge: item.revenge, played: bonds[item.them.uid]?.played || 0 }));
      if (cards.length) await run(`UPDATE players SET shown = shown + 1 WHERE sport = ? AND uid IN (${cards.slice(0, 5).map(() => "?").join(",")})`, sport, ...cards.slice(0, 5).map((c) => c.uid));
      const missing = [...paired].filter((id) => !byId[id]).slice(0, 30);
      if (missing.length) (await all(`SELECT * FROM players WHERE sport = ? AND uid IN (${missing.map(() => "?").join(",")})`, sport, ...missing)).forEach((p) => { byId[p.uid] = row(p, marks[p.uid]); });
      const matches = [...paired].filter((id) => byId[id] && !blocked.has(id)).map((id) => {
        const wait = games.find((g) => g.state === "waiting" && (g.a === id || g.b === id));
        return { ...card(byId[id]), played: bonds[id]?.played || 0, asks: wait && wait.b === uid ? { game: wait.id, won: wait.result === uid ? "me" : wait.result === "draw" ? "draw" : "them", score: wait.score } : null, waiting: Boolean(wait && wait.a === uid) };
      });
      const table = people.filter((p) => p.games >= NEED && p.live).sort((a, b) => b.elo - a.elo).slice(0, 10).map((p, i) => ({ place: i + 1, uid: p.uid, name: p.name, rating: Math.round(p.elo), games: p.games, me: p.uid === uid }));
      return json({ dares, cards, matches, table, me: { rating: Math.round(me.elo), games: me.games } });
    }

    // ---- challenges: ask, answer, suggest a change
    const terms = () => {
      const day = clean(ask.day, 10);
      const at = Date.parse(`${day}T12:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !(at > now - DAY) || at > now + 60 * DAY) throw new Refuse("Choose a day in the next two months.", 400);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(ask.time || "")) throw new Refuse("Choose a time.", 400);
      const place = clean(ask.place, 80);
      if (place.length < 2) throw new Refuse("Write where you want to play.", 400);
      if (hasBadWords(place)) throw new Refuse("Please take out the rude word.", 400);
      return { day, time: ask.time, place };
    };
    const grown = async () => {
      const profile = await record(project, token, `users/${uid}`);
      if (profile.agreed?.age !== "18+") throw new Refuse("Player matching is for members who are 18 or over.");
      return clean(profile.displayName, 40) || "A player";
    };
    const blocked = (other) => one("SELECT 1 AS x FROM swipes WHERE sport = ?1 AND yes = -1 AND ((a = ?2 AND b = ?3) OR (a = ?3 AND b = ?2))", sport, uid, other);
    const say = (t) => `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${t.day}T12:00:00Z`).getUTCDay()]} ${Number(t.day.slice(8))}, ${t.time}, ${t.place}`;
    const rally = (id) => [...crypto.getRandomValues(new Uint8Array(id))].map((x) => x.toString(16).padStart(2, "0")).join("");
    if (ask.do === "dare") {
      needThem();
      const t = terms();
      const name = await grown();
      const post = await record(project, token, `partnerPosts/${them}_${sport}`).catch(() => null);
      if (!post || (await blocked(them))) throw new Refuse("That player is not taking challenges now.", 404);
      const waiting = await one("SELECT 1 AS x FROM dares WHERE sport = ?1 AND state = 'ask' AND day >= ?4 AND ((a = ?2 AND b = ?3) OR (a = ?3 AND b = ?2))", sport, uid, them, new Date(now - DAY).toISOString().slice(0, 10));
      if (waiting) throw new Refuse("There is already a challenge between you two. Answer that one first.", 409);
      const today = await one("SELECT COUNT(*) AS n FROM dares WHERE a = ? AND at > ?", uid, now - DAY);
      if (today.n >= 10) throw new Refuse("That is enough challenges for today.", 429);
      const id = rally(12);
      await run("INSERT INTO dares (id, sport, a, b, a_name, b_name, day, time, place, at) VALUES (?,?,?,?,?,?,?,?,?,?)", id, sport, uid, them, name, clean(post.name, 40) || "A player", t.day, t.time, t.place, now);
      await tell(them, { title: `${name} challenged you!`, body: `${say(t)}. Do you accept?`, tag: `dare-${id}` });
      return json({ ok: true });
    }
    if (ask.do === "answer") {
      const dare = ID.test(ask.dare || "") && (await one("SELECT * FROM dares WHERE id = ? AND sport = ? AND state = 'ask' AND (a = ? OR b = ?)", ask.dare, sport, uid, uid));
      if (!dare) throw new Refuse("That challenge was already answered.", 409);
      const other = dare.a === uid ? dare.b : dare.a;
      if (dare.a === uid) {
        if (ask.say !== "back") throw new Refuse("The other player has to answer.");
        await run("UPDATE dares SET state = 'back' WHERE id = ? AND state = 'ask'", dare.id);
        return json({ ok: true });
      }
      if (ask.say === "no") {
        await run("UPDATE dares SET state = 'no' WHERE id = ? AND state = 'ask'", dare.id);
        await tell(other, { title: `${dare.b_name} cannot play this time`, body: "Try another day or another player.", tag: `dare-${dare.id}` });
        return json({ ok: true });
      }
      await grown();
      if (await blocked(other)) throw new Refuse("That player is not taking challenges now.", 404);
      if (ask.say === "change") {
        const t = terms();
        // whoever suggests the change is now the one asking
        const swapped = await run("UPDATE dares SET a = ?1, b = ?2, a_name = ?3, b_name = ?4, day = ?5, time = ?6, place = ?7, at = ?8 WHERE id = ?9 AND state = 'ask' AND b = ?1", uid, other, dare.b_name, dare.a_name, t.day, t.time, t.place, now, dare.id);
        if (!swapped.meta.changes) throw new Refuse("That challenge was already answered.", 409);
        await tell(other, { title: `${dare.b_name} suggested a change`, body: `${say(t)}. Is that good?`, tag: `dare-${dare.id}` });
        return json({ ok: true });
      }
      if (ask.say !== "yes") throw new Refuse("Unknown.", 400);
      const done = await run("UPDATE dares SET state = 'yes' WHERE id = ? AND state = 'ask' AND b = ?", dare.id, uid);
      if (!done.meta.changes) throw new Refuse("That challenge was already answered.", 409);
      // now they can chat, send a result and rate each other
      await run("INSERT INTO pairs (id, sport, a, b, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(id) DO UPDATE SET open = 1, at = ?5", pairId(sport, uid, other), sport, uid, other, now);
      await tell(other, { title: `${dare.b_name} said yes. Game on!`, body: say(dare), tag: `dare-${dare.id}` });
      return json({ ok: true });
    }

    const self = await mine();
    if (!self) throw new Refuse("Post that you want to play first.", 409);

    if (ask.do === "swipe") {
      needThem();
      const yes = ask.yes === true ? 1 : ask.yes === "never" ? -1 : 0;
      const other = await one("SELECT * FROM players WHERE uid = ? AND sport = ?", them, sport);
      if (!other) throw new Refuse("That player has gone.", 404);
      const today = await one("SELECT COUNT(*) AS n FROM swipes WHERE a = ? AND at > ?", uid, now - DAY);
      if (today.n >= 150) throw new Refuse("That is enough for today. More tomorrow.", 429);
      await run("INSERT INTO swipes (sport, a, b, yes, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(sport, a, b) DO UPDATE SET yes=?4, at=?5", sport, uid, them, yes, now);
      if (yes === -1) await run("UPDATE pairs SET open = 0 WHERE id = ?", pairId(sport, uid, them));
      if (yes !== 1) return json({ match: false });
      const back = await one("SELECT yes FROM swipes WHERE sport = ? AND a = ? AND b = ?", sport, them, uid);
      if (back?.yes === 1) {
        const made = await run("INSERT INTO pairs (id, sport, a, b, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(id) DO UPDATE SET open = 1, at = ?5 WHERE open = 0", pairId(sport, uid, them), sport, uid, them, now);
        if (made.meta.changes) await tell(them, { title: `${self.name} wants to play you too!`, body: "It is a match. Agree a day.", tag: `match-${uid}` });
        return json({ match: true, name: other.name });
      }
      // one quiet nudge a day, without saying who
      if (back?.yes !== -1) {
        const key = `want:${them}:${Math.floor(now / DAY)}`;
        const first = await run("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)", key, uid, now);
        if (first.meta.changes) await tell(them, { title: "Someone wants to play you", body: "Open Grassroots and see who is near you.", tag: "want" });
      }
      return json({ match: false });
    }

    // ---- after a game
    const pair = await one("SELECT * FROM pairs WHERE id = ?", ID.test(them || "") ? pairId(sport, uid, them) : "");
    if (!pair) throw new Refuse("You two have not matched yet.");
    const mark = (game) => {
      const stars = Math.round(Number(ask.stars));
      const paid = ask.paid === true ? 1 : ask.paid === false ? 0 : null;
      return db.prepare("INSERT OR IGNORE INTO marks (game, sport, a, b, stars, paid, came, at) VALUES (?,?,?,?,?,?,?,?)").bind(game, sport, uid, them, stars >= 1 && stars <= 5 ? stars : null, paid, ask.came === false ? 0 : 1, now);
    };
    if (ask.do === "played") {
      const open = await one("SELECT id FROM games WHERE pair = ? AND state = 'waiting'", pair.id);
      if (open) throw new Refuse("There is already a result waiting for an answer.", 409);
      const lately = await one("SELECT COUNT(*) AS n FROM games WHERE pair = ? AND at > ?", pair.id, now - DAY);
      if (lately.n >= 3) throw new Refuse("That is enough results for today.", 429);
      const id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
      if (ask.came === false) {
        // nobody has to agree that they did not come; it is only a mark
        await db.batch([db.prepare("INSERT INTO games (id, sport, pair, a, b, result, at, state) VALUES (?,?,?,?,?,'none',?,'no')").bind(id, sport, pair.id, uid, them, now), db.prepare("INSERT INTO marks (game, sport, a, b, came, at) VALUES (?,?,?,?,0,?)").bind(id, sport, uid, them, now)]);
        return json({ ok: true });
      }
      const result = ask.won === "me" ? uid : ask.won === "them" ? them : ask.won === "draw" ? "draw" : "";
      if (!result) throw new Refuse("Say who won.", 400);
      await db.batch([db.prepare("INSERT INTO games (id, sport, pair, a, b, result, score, at) VALUES (?,?,?,?,?,?,?,?)").bind(id, sport, pair.id, uid, them, result, clean(ask.score, 30), now), mark(id)]);
      await tell(them, { title: `${self.name} sent the result`, body: "Is it right? Open to answer.", tag: `game-${id}` });
      return json({ ok: true });
    }
    if (ask.do === "agree") {
      const game = ID.test(ask.game || "") && (await one("SELECT * FROM games WHERE id = ? AND pair = ? AND b = ? AND state = 'waiting'", ask.game, pair.id, uid));
      if (!game) throw new Refuse("That result was already answered.", 409);
      if (ask.yes !== true) {
        await db.batch([db.prepare("UPDATE games SET state = 'no' WHERE id = ?").bind(game.id), db.prepare("DELETE FROM marks WHERE game = ?").bind(game.id)]);
        await tell(them, { title: `${self.name} says the result is wrong`, body: "Talk about it, then send it again.", tag: `game-${game.id}` });
        return json({ ok: true });
      }
      const claimed = await run("UPDATE games SET state = 'yes' WHERE id = ? AND state = 'waiting'", game.id);
      if (!claimed.meta.changes) throw new Refuse("That result was already answered.", 409);
      const other = await one("SELECT * FROM players WHERE uid = ? AND sport = ?", them, sport);
      const again = await one("SELECT COUNT(*) AS n FROM games WHERE pair = ? AND state = 'yes' AND at > ? AND id <> ?", pair.id, now - 14 * DAY, game.id);
      const points = game.result === "draw" ? 0.5 : game.result === uid ? 1 : 0;
      const [a, b] = newRatings(self, other || { elo: 1050, games: 9 }, points, again.n);
      await db.batch([
        db.prepare("UPDATE players SET elo = ?, games = games + 1 WHERE uid = ? AND sport = ?").bind(a, uid, sport),
        db.prepare("UPDATE players SET elo = ?, games = games + 1 WHERE uid = ? AND sport = ?").bind(b, them, sport),
        mark(game.id),
      ]);
      return json({ ok: true, rating: Math.round(a), change: Math.round(a - self.elo) });
    }
    throw new Refuse("Unknown.", 400);
  });
}
