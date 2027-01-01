// Matching players one to one. Both have to say yes before either can see that
// the other did. Results count only when the other player agrees.
import { Refuse, answer, clean, json, member, record, slow, staff } from "../_lib";
import { hasBadWords } from "../../services/words";
import { note } from "../_ring";
import { settle, count, STARTED } from "../_games";
import { comeBack, leave } from "../_gone";
import { flipScore, gapOf, readScore } from "../../services/setScore";
import { DUELS, duelOf, isAnyKind, WEIGHTS } from "../../services/sports";
import { deck, km, startRating } from "../_score";

const DAY = 864e5;
const SPORT = /^[a-z_]{2,30}$/;
const ID = /^[\w-]{1,128}$/;
const pairId = (sport, x, y) => `${sport}:${[x, y].sort().join(":")}`;
const placeKey = (place) => String(place || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// Women play women and men play men unless a player chooses mixed. It has to
// suit both sides, and a gender is never sent to anybody else.
const WANTS = { Women: "female", Men: "male" };
const onlyFor = (x, gender) => (WANTS[x] ? x : x === "Anyone" ? "" : { female: "Women", male: "Men" }[gender] || "");
// Boxers also need the same weight (or the next one) and about the same level,
// because there a bad match hurts somebody.
const LEVELS = ["Beginner", "Improver", "Club player", "Strong"];
const fairFight = (me, them) => me.weight > 0 && them.weight > 0 && Math.abs(me.weight - them.weight) <= 1 && Math.abs(LEVELS.indexOf(me.level) - LEVELS.indexOf(them.level)) <= 1;
const suits = (me, them) => (me.sport !== "boxing" || fairFight(me, them)) && (!WANTS[me.wants] || WANTS[me.wants] === them.gender) && (!WANTS[them.wants] || WANTS[them.wants] === me.gender);
const NEED = 3; // marks from this many different people before anything is shown

// What players said about each other. A game arranged here counts in full; one
// that was only added afterwards counts for a third.
const HISTORY = `SELECT b AS uid, SUM(CASE WHEN stars > 0 THEN stars * w ELSE 0 END) AS stars, SUM(CASE WHEN stars > 0 THEN w ELSE 0 END) AS starred,
  SUM(CASE WHEN paid = 1 THEN w ELSE 0 END) AS paid, SUM(CASE WHEN paid IS NOT NULL THEN w ELSE 0 END) AS payAsked,
  SUM(CASE WHEN came = 1 THEN w ELSE 0 END) AS came, SUM(CASE WHEN came IS NOT NULL THEN w ELSE 0 END) AS cameAsked, COUNT(DISTINCT a) AS people
  FROM (SELECT m.*, CASE WHEN g.id IS NOT NULL AND g.dare = '' THEN 0.33 ELSE 1.0 END AS w FROM marks m LEFT JOIN games g ON g.id = m.game WHERE m.sport = ?1) GROUP BY b`;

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
  uid: p.uid, name: p.name, weight: WEIGHTS[p.weight - 1] || "", level: p.level, format: p.format, area: p.area, days: p.days, time: p.time, note: p.note,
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
    const { uid, token, email } = await member(request, env);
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
      await leave(db, { uid, email }, now);
      return json({ ok: true });
    }
    const tell = (who, words) => note(db, [who].flat(), { open: "Partners", ...words }).catch(() => 0);
    // Women who only want to play women rely on this, so it cannot be switched
    // back and forth: one change (a mistake), then it stays for six months.
    const genderOf = async (profile) => {
      const said = ["male", "female"].includes(profile.gender) ? profile.gender : "";
      if (!said) return "";
      const told = (await all("SELECT k FROM sent WHERE uid = ? AND k LIKE 'gender:%' AND at > ? ORDER BY at DESC LIMIT 3", uid, now - 180 * DAY)).map((x) => x.k.split(":")[2]);
      if (told[0] === said) return said;
      if (told.length >= 2) return told[0];
      await run("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)", `gender:${uid}:${said}:${now}`, uid, now);
      if (told.length) await run("UPDATE players SET gender = ? WHERE uid = ? AND gender <> ''", said, uid);
      return said;
    };
    const holes = (list) => list.map(() => "?").join(",");
    const dareName = (d) => (d.a === uid ? d.b_name : d.a_name);
    const dareOther = (d) => (d.a === uid ? d.b : d.a);
    if (ask.do === "mine") {
      // Everything on my calendar, in every sport. Both players read the same record.
      await settle(db, now, uid);
      const [own, along, history, notes, name, pref] = await Promise.all([
        all("SELECT * FROM dares WHERE (a = ?1 OR b = ?1) AND ((state = 'ask' AND start > ?2) OR (state = 'yes' AND start > ?3) OR (state = 'off' AND start > ?2)) ORDER BY start LIMIT 60", uid, now, now - 21 * DAY),
        all("SELECT d.*, j.state AS joined, j.side FROM joins j JOIN dares d ON d.id = j.dare WHERE j.uid = ?1 AND j.state IN ('ask','yes') AND d.state IN ('yes','off') AND d.start > ?2 ORDER BY d.start LIMIT 20", uid, now - 3 * 36e5),
        all("SELECT * FROM games WHERE (a = ?1 OR b = ?1) AND state = 'yes' AND result <> 'none' ORDER BY at DESC LIMIT 300", uid),
        all("SELECT id, title, body, open, at FROM notes WHERE uid = ? AND seen = 0 AND at > ? ORDER BY at DESC LIMIT 12", uid, now - 14 * DAY),
        one("SELECT handle FROM names WHERE uid = ?", uid),
        one("SELECT remind FROM prefs WHERE uid = ?", uid),
      ]);
      const ids = [...own, ...along].map((d) => d.id);
      const [withs, open, claims] = await Promise.all([
        ids.length ? all(`SELECT dare, uid, name, side, state FROM joins WHERE state IN ('ask','yes') AND dare IN (${holes(ids)})`, ...ids) : [],
        ids.length ? all(`SELECT * FROM games WHERE state = 'waiting' AND dare IN (${holes(ids)})`, ...ids) : [],
        all("SELECT * FROM games WHERE state = 'waiting' AND dare = '' AND (a = ?1 OR b = ?1) ORDER BY at DESC LIMIT 20", uid),
      ]);
      const won = (g) => (g.result === "none" ? "none" : g.result === "draw" ? "draw" : g.result === uid ? "me" : "them");
      // a score is stored from the sender's side; everyone reads it from their own
      const seen = (g) => (g.a === uid ? g.score : flipScore(g.score));
      const items = own.map((d) => {
        const game = open.find((g) => g.dare === d.id);
        const over = d.state === "yes" && now > d.start + STARTED;
        return {
          id: d.id, sport: d.sport, mine: d.a === uid, uid: d.a === uid ? d.b : d.a, name: dareName(d), day: d.day, time: d.time, start: d.start, place: d.place, what: d.what || "", state: d.state,
          otherDay: Boolean(d.other_day), offMe: d.off_by === uid, again: d.disputes || 0,
          withs: withs.filter((w) => w.dare === d.id).map(({ dare, ...w }) => w),
          next: game ? (game.b === uid ? "answer" : "wait") : over ? "send" : "",
          asks: game && game.b === uid ? { game: game.id, won: won(game), score: seen(game) } : null,
        };
      });
      const joined = along.map((d) => ({ id: d.id, sport: d.sport, along: true, joined: d.joined, uid: d.side, name: `${d.a_name} v ${d.b_name}`, day: d.day, time: d.time, start: d.start, place: d.place, what: d.what || "", state: d.state, withs: withs.filter((w) => w.dare === d.id).map(({ dare, ...w }) => w), next: "" }));
      return json({
        items: [...items, ...joined],
        claims: claims.map((g) => ({ game: g.id, sport: g.sport, mine: g.a === uid, uid: g.a === uid ? g.b : g.a, name: g.a === uid ? g.b_name : g.a_name, day: g.day, won: won(g), score: seen(g) })),
        history: history.map((g) => ({ id: g.id, sport: g.sport, day: g.day || new Date(g.at).toISOString().slice(0, 10), vs: g.a === uid ? g.b_name : g.a_name, vsUid: /^(gone|past)-/.test(g.a === uid ? g.b : g.a) ? "" : g.a === uid ? g.b : g.a, result: g.result === "draw" ? "draw" : g.result === uid ? "won" : "lost", score: seen(g), here: Boolean(g.dare), upset: g.upset === uid })),
        notes, handle: name?.handle || "", remind: pref ? pref.remind : 15,
      });
    }
    if (ask.do === "seen") {
      await run("UPDATE notes SET seen = 1 WHERE uid = ? AND at <= ?", uid, Number(ask.until) || now);
      return json({ ok: true });
    }
    if (ask.do === "prefs") {
      const remind = [0, 15, 30, 60, 120].includes(ask.remind) ? ask.remind : 15;
      await run("INSERT INTO prefs (uid, remind) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET remind = ?2", uid, remind);
      return json({ ok: true, remind });
    }
    if (ask.do === "name") {
      const handle = String(ask.handle || "").toLowerCase().replace(/^@/, "");
      if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(handle)) throw new Refuse("Use 3 to 20 letters or numbers, no spaces.", 400);
      if (hasBadWords(handle.replace(/[_.]/g, " ")) || /grassroots|layback|admin|support|official|moderator/.test(handle)) throw new Refuse("Choose another username.", 400);
      const changes = await one("SELECT COUNT(*) AS n FROM sent WHERE uid = ? AND k LIKE 'name:%' AND at > ?", uid, now - 30 * DAY);
      if (changes.n >= 4) throw new Refuse("You changed it a lot this month. Try again later.", 429);
      const profile = await record(project, token, `users/${uid}`);
      const said = await run("INSERT INTO names (uid, handle, name, grown, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(uid) DO UPDATE SET handle = ?2, name = ?3, grown = ?4, at = ?5", uid, handle, clean(profile.displayName, 40), profile.agreed?.age === "18+" ? 1 : 0, now).catch((error) => {
        if (/UNIQUE/i.test(error?.message || "")) return null;
        throw error;
      });
      if (!said) throw new Refuse("Somebody has that username. Try another.", 409);
      await run("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)", `name:${uid}:${now}`, uid, now);
      return json({ ok: true, handle });
    }
    if (ask.do === "people") {
      const words = clean(ask.q, 30).toLowerCase().replace(/^@/, "").replace(/[%_\\]/g, "");
      if (words.length < 2) return json({ people: [] });
      const found = await all(
        `SELECT n.uid, n.handle, n.name FROM names n WHERE n.grown = 1 AND n.uid <> ?1 AND (n.handle LIKE ?2 || '%' OR lower(n.name) LIKE ?2 || '%' OR lower(n.name) LIKE '% ' || ?2 || '%')
         AND NOT EXISTS (SELECT 1 FROM swipes s WHERE s.yes = -1 AND ((s.a = ?1 AND s.b = n.uid) OR (s.a = n.uid AND s.b = ?1))) ORDER BY length(n.handle) LIMIT 8`, uid, words);
      return json({ people: found });
    }
    if (ask.do === "recruit") {
      // a coach invites a member; the member decides
      if (!ID.test(ask.who || "") || ask.who === uid || !ID.test(ask.id || "") || !["class", "team"].includes(ask.kind)) throw new Refuse("Unknown.", 400);
      const what = await record(project, token, `${ask.kind === "class" ? "classes" : "teams"}/${ask.id}`);
      if (ask.kind === "class" ? what.ownerId !== uid : !staff(what).includes(uid)) throw new Refuse("Only the coach can invite.");
      const person = await one("SELECT 1 AS x FROM names WHERE uid = ? AND grown = 1", ask.who);
      if (!person || (await one("SELECT 1 AS x FROM swipes WHERE yes = -1 AND ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1))", uid, ask.who))) throw new Refuse("That person cannot be invited.", 404);
      const today = await one("SELECT COUNT(*) AS n FROM sent WHERE uid = ? AND k LIKE 'recruit:%' AND at > ?", uid, now - DAY);
      if (today.n >= 30) throw new Refuse("That is enough invites for today.", 429);
      const first = await run("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)", `recruit:${ask.id}:${ask.who}:${Math.floor(now / (7 * DAY))}`, uid, now);
      if (!first.meta.changes) throw new Refuse("You already invited them this week.", 409);
      const name = clean(what.title || what.name, 60);
      await tell(ask.who, { title: `A coach wants you in ${name}`, body: ask.kind === "class" ? "Look for it in Coaches and press Join." : "Find the team in Teams and ask to join.", tag: `recruit-${ask.id}`, open: "Home" });
      return json({ ok: true });
    }
    const sport = ask.sport;
    if (!SPORT.test(sport || "")) throw new Refuse("Unknown sport.", 400);
    const them = ask.who;
    const needThem = () => {
      if (!ID.test(them || "") || them === uid) throw new Refuse("Unknown player.", 400);
    };
    const mine = () => one("SELECT * FROM players WHERE uid = ? AND sport = ?", uid, sport);

    if (ask.do === "off") {
      await run("UPDATE players SET live = 0 WHERE uid = ? AND sport = ?", uid, sport);
      return json({ ok: true });
    }

    if (ask.do === "deck") {
      const profile = await record(project, token, `users/${uid}`);
      if (profile.agreed?.age !== "18+") throw new Refuse("Player matching is for members who are 18 or over.");
      const gender = await genderOf(profile);
      const today = new Date(now - DAY / 2).toISOString().slice(0, 10);
      const dares = (await all("SELECT * FROM dares WHERE sport = ?1 AND (a = ?2 OR b = ?2) AND state IN ('ask','yes') AND day >= ?3 ORDER BY state, day LIMIT 20", sport, uid, today))
        .map((d) => ({ id: d.id, mine: d.a === uid, uid: d.a === uid ? d.b : d.a, name: d.a === uid ? d.b_name : d.a_name, day: d.day, time: d.time, place: d.place, state: d.state }));
      const post = await record(project, token, `partnerPosts/${uid}_${sport}`).catch(() => null);
      if (!post) {
        await run("UPDATE players SET live = 0 WHERE uid = ? AND sport = ?", uid, sport);
        return json({ needsPost: true, gender, dares, cards: [], matches: [], table: [] });
      }
      // about five kilometres, never the exact spot
      const spot = (x, most) => (Number.isFinite(x) && Math.abs(x) <= most ? Math.round(x * 20) / 20 : null);
      if (hasBadWords(`${post.name} ${post.note} ${post.area}`)) throw new Refuse("Please take the rude word out of your post.", 400);
      const level = clean(post.level, 30);
      const back = !(await mine()) && (await comeBack(db, { uid, email }));
      await run(
        `INSERT INTO players (uid, sport, name, level, format, area, town, lat, lon, days, time, note, elo, seen, gender, wants, weight) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17)
         ON CONFLICT(uid, sport) DO UPDATE SET name=?3, format=?5, area=?6, town=?7, lat=?8, lon=?9, days=?10, time=?11, note=?12, seen=?14, live=1, gender=?15, wants=?16, weight=?17,
         elo = CASE WHEN games = 0 THEN ?13 ELSE elo END, level = ?4`,
        uid, sport, clean(post.name, 40), level, clean(post.format, 20), clean(post.area, 80), clean(ask.town, 60).toLowerCase(), spot(ask.lat, 90), spot(ask.lon, 180),
        (Array.isArray(post.days) ? post.days : []).map((d) => clean(d, 3)).slice(0, 7).join(","), clean(post.time, 5), clean(post.note, 140), startRating(level), now, gender, onlyFor(post.with, gender), WEIGHTS.indexOf(post.weight) + 1,
      );
      const [players, history, mySwipes, likes, games, months, pairs, reals] = await Promise.all([
        all("SELECT * FROM players WHERE sport = ? AND (live = 1 AND seen > ? OR uid = ?) ORDER BY seen DESC LIMIT 400", sport, now - 60 * DAY, uid),
        once(`marks:${sport}`, () => all(HISTORY, sport)),
        all("SELECT b, yes, at FROM swipes WHERE sport = ? AND a = ?", sport, uid),
        all("SELECT a, yes FROM swipes WHERE sport = ? AND b = ? AND yes <> 0", sport, uid),
        all("SELECT * FROM games WHERE sport = ?1 AND (a = ?2 OR b = ?2) AND state <> 'no' ORDER BY at DESC LIMIT 200", sport, uid),
        once(`month:${sport}`, () => all("SELECT uid, COUNT(*) AS n FROM (SELECT a AS uid FROM games WHERE sport = ?1 AND at > ?2 AND state = 'yes' UNION ALL SELECT b FROM games WHERE sport = ?1 AND at > ?2 AND state = 'yes') GROUP BY uid", sport, now - 30 * DAY)),
        all("SELECT * FROM pairs WHERE sport = ?1 AND open = 1 AND (a = ?2 OR b = ?2) ORDER BY at DESC LIMIT 60", sport, uid),
        once(`real:${sport}`, () => all("SELECT uid, COUNT(*) AS n FROM (SELECT a AS uid FROM games WHERE sport = ?1 AND state = 'yes' AND dare <> '' AND result <> 'none' AND at > ?2 UNION ALL SELECT b FROM games WHERE sport = ?1 AND state = 'yes' AND dare <> '' AND result <> 'none' AND at > ?2) GROUP BY uid", sport, now - 365 * DAY)),
      ]);
      const real = Object.fromEntries(reals.map((x) => [x.uid, x.n]));
      const marks = Object.fromEntries(history.map((h) => [h.uid, h]));
      const month = Object.fromEntries(months.map((m) => [m.uid, m.n]));
      const people = players.map((p) => ({ ...row(p, marks[p.uid], month[p.uid] || 0), real: real[p.uid] || 0 }));
      const me = people.find((p) => p.uid === uid);
      const byId = Object.fromEntries(people.map((p) => [p.uid, p]));
      const bonds = {};
      const bond = (id) => (bonds[id] = bonds[id] || {});
      for (const game of games.filter((g) => g.state === "yes" && g.result !== "none")) {
        const other = bond(game.a === uid ? game.b : game.a);
        if (!other.played) {
          other.lastAt = game.at;
          other.close = (gapOf(game.score) ?? 1) <= 0.15;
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
      // who suits you: the people you really played here say three times as much
      // as the people you only liked
      const liked = [
        ...mySwipes.filter((s) => s.yes === 1 && byId[s.b]).map((s) => byId[s.b].elo - me.elo),
        ...games.filter((g) => g.state === "yes" && g.dare && g.result !== "none").flatMap((g) => { const other = byId[g.a === uid ? g.b : g.a]; return other ? Array(3).fill(other.elo - me.elo) : []; }),
      ];
      if (liked.length >= 3) {
        const taste = liked.reduce((a, b) => a + b, 0) / liked.length;
        people.forEach((p) => { bond(p.uid).taste = taste; });
      }
      const blocked = new Set((await all("SELECT a, b FROM swipes WHERE yes = -1 AND (a = ?1 OR b = ?1)", uid)).map((x) => (x.a === uid ? x.b : x.a)));
      const swiped = Object.fromEntries(mySwipes.map((s) => [s.b, s]));
      const paired = new Set(pairs.map((p) => (p.a === uid ? p.b : p.a)));
      const free = people.filter((p) => {
        if (p.uid === uid || blocked.has(p.uid) || paired.has(p.uid)) return false;
        if (!suits(me, p)) return false;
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
      const met = Object.fromEntries((await once(`met:${sport}`, () => all("SELECT uid, COUNT(DISTINCT other) AS n FROM (SELECT a AS uid, b AS other FROM games WHERE sport = ?1 AND state = 'yes' AND dare <> '' AND result <> 'none' UNION SELECT b, a FROM games WHERE sport = ?1 AND state = 'yes' AND dare <> '' AND result <> 'none') GROUP BY uid", sport))).map((x) => [x.uid, x.n]));
      // a place in the ranking needs three different opponents, in games arranged here
// (men and women apart; mixed only when somebody asks for it)
      const best = (of) => people.filter((p) => p.games >= NEED && p.live && (met[p.uid] || 0) >= NEED && of(p)).sort((a, b) => b.elo - a.elo).slice(0, 10).map((p, i) => ({ place: i + 1, uid: p.uid, name: p.name, rating: Math.round(p.elo), games: p.games, me: p.uid === uid }));
      const tables = { Women: best((p) => p.gender === "female"), Men: best((p) => p.gender === "male"), Mixed: best(() => true) };
      const table = tables[{ female: "Women", male: "Men" }[gender] || "Mixed"];
      return json({ dares, cards, matches, table, gender, fit: people.filter((p) => suits(me, p)).map((p) => p.uid), tables, wait: Math.max(0, NEED - (met[uid] || 0)), back, me: { rating: Math.round(me.elo), games: me.games } });
    }

    // ---- challenges: ask, answer, suggest a change
    const terms = () => {
      const day = clean(ask.day, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Refuse("Choose a day.", 400);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(ask.time || "")) throw new Refuse("Choose a time.", 400);
      // The phone says when that is where the players live; it can only differ
      // from the written time by a real time zone.
      const written = Date.parse(`${day}T${ask.time}:00Z`);
      const start = Number(ask.start);
      if (!Number.isFinite(start) || Math.abs(start - written) > 15 * 36e5) throw new Refuse("Choose the time again.", 400);
      if (start < now + 5 * 60e3) throw new Refuse("That time has passed. Pick a later one.", 400);
      if (start > now + 60 * DAY) throw new Refuse("Choose a day in the next two months.", 400);
      const place = clean(ask.place, 80);
      if (place.length < 2) throw new Refuse("Write where you want to play.", 400);
      if (hasBadWords(place)) throw new Refuse("Please take out the rude word.", 400);
      return { day, time: ask.time, start, place, key: placeKey(place) };
    };
    // The last game has to be finished first. Only the person who still has
    // something to do is held back.
    const finished = async () => {
      const waiting = await one("SELECT a_name FROM games WHERE sport = ? AND b = ? AND state = 'waiting' LIMIT 1", sport, uid);
      if (waiting) throw new Refuse(`${waiting.a_name || "A player"} sent a result. Answer it first.`, 409);
      const last = await one("SELECT * FROM dares d WHERE sport = ?1 AND (a = ?2 OR b = ?2) AND state = 'yes' AND start < ?3 AND start > ?4 AND NOT EXISTS (SELECT 1 FROM games g WHERE g.dare = d.id AND g.state = 'waiting') LIMIT 1", sport, uid, now - 3 * 36e5, now - 21 * DAY);
      if (last) throw new Refuse(`First say how your game with ${dareName(last)} went.`, 409);
    };
    let myGender = "";
    const grown = async () => {
      const profile = await record(project, token, `users/${uid}`);
      if (profile.agreed?.age !== "18+") throw new Refuse("Player matching is for members who are 18 or over.");
      myGender = await genderOf(profile);
      return clean(profile.displayName, 40) || "A player";
    };
    // a block is about the person, so it holds in every sport
    const blocked = (other, mine = uid) => one("SELECT 1 AS x FROM swipes WHERE yes = -1 AND ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1))", mine, other);
    const say = (t) => `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${t.day}T12:00:00Z`).getUTCDay()]} ${Number(t.day.slice(8))}, ${t.time}, ${t.place}`;
    const rally = (id) => [...crypto.getRandomValues(new Uint8Array(id))].map((x) => x.toString(16).padStart(2, "0")).join("");
    // sparring only with a coach there: both have to say so
    const promised = () => {
      if (duelOf(sport).promise && ask.safe !== true) throw new Refuse("Tick the safety box first.", 400);
    };
    // which race or contest it is, so both train for the same one
    const chosen = () => {
      const what = clean(ask.what, 20);
      if (!DUELS[sport] || sport === "tennis") return "";
      if (!DUELS[sport].kinds.includes(what) || isAnyKind(what)) throw new Refuse(DUELS[sport].ask, 400);
      return what;
    };
    if (ask.do === "dare") {
      needThem();
      const t = terms();
      promised();
      const what = chosen();
      const name = await grown();
      const post = await record(project, token, `partnerPosts/${them}_${sport}`).catch(() => null);
      if (!post || (await blocked(them))) throw new Refuse("That player is not taking challenges now.", 404);
      await finished();
      const theirs = onlyFor(post.with, (await one("SELECT gender FROM players WHERE uid = ? AND sport = ?", them, sport))?.gender);
      if (sport === "boxing") {
        const [a, b] = [await mine(), await one("SELECT weight, level FROM players WHERE uid = ? AND sport = ?", them, sport)];
        if (!a?.weight) throw new Refuse("Say your own weight and level first.", 409);
        if (!b || !fairFight(a, b)) throw new Refuse("You two are too far apart in weight or level to spar.", 409);
      }
      if (!suits({ gender: myGender }, { wants: theirs })) throw new Refuse(`${clean(post.name, 40)} is looking to play ${theirs.toLowerCase()}.`, 409);
      const free = (Array.isArray(post.days) ? post.days : []).map((x) => clean(x, 3));
      const wanted = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${t.day}T12:00:00Z`).getUTCDay()];
      const otherDay = free.length > 0 && !free.includes(wanted);
      if (otherDay && ask.otherDay !== true) throw new Refuse(`${clean(post.name, 40)} plays on ${free.join(", ")}.`, 409);
      const waiting = await one("SELECT 1 AS x FROM dares WHERE sport = ?1 AND state IN ('ask','yes') AND start > ?4 AND ((a = ?2 AND b = ?3) OR (a = ?3 AND b = ?2))", sport, uid, them, now);
      if (waiting) throw new Refuse("You two already have a challenge open.", 409);
      const today = await one("SELECT COUNT(*) AS n FROM dares WHERE a = ? AND at > ?", uid, now - DAY);
      if (today.n >= 10) throw new Refuse("That is enough challenges for today.", 429);
      const id = rally(12);
      await run("INSERT INTO dares (id, sport, a, b, a_name, b_name, day, time, place, at, start, spot, other_day, what) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", id, sport, uid, them, name, clean(post.name, 40) || "A player", t.day, t.time, t.place, now, t.start, t.key, otherDay ? 1 : 0, what);
      await tell(them, { title: `${name} challenged you!`, body: `${what ? `${what}. ` : ""}${otherDay ? "On another day: " : ""}${say(t)}. Do you accept?`, tag: `dare-${id}` });
      return json({ ok: true });
    }
    // what someone acts on is no longer news to them
    const about = ID.test(ask.dare || "") ? [`dare-${ask.dare}`, `join-${ask.dare}`, `soon-${ask.dare}`] : ID.test(ask.game || "") ? [`game-${ask.game}`] : [];
    if (about.length) await run(`UPDATE notes SET seen = 1 WHERE id IN (${holes(about)})`, ...about.map((tag) => `${uid}:${tag}`));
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
        await tell(other, { title: `${dare.b_name} cannot make it this time`, body: "Try another day or someone else.", tag: `dare-${dare.id}` });
        return json({ ok: true });
      }
      await grown();
      promised();
      if (ask.say === "yes" && dare.start < now) throw new Refuse("That time has passed. Suggest another one.", 409);
      await finished();
      if (await blocked(other)) throw new Refuse("That player is not taking challenges now.", 404);
      if (ask.say === "change") {
        const t = terms();
        // whoever suggests the change is now the one asking
        const swapped = await run("UPDATE dares SET a = ?1, b = ?2, a_name = ?3, b_name = ?4, day = ?5, time = ?6, place = ?7, at = ?8, start = ?10, spot = ?11, other_day = 0 WHERE id = ?9 AND state = 'ask' AND b = ?1", uid, other, dare.b_name, dare.a_name, t.day, t.time, t.place, now, dare.id, t.start, t.key);
        if (!swapped.meta.changes) throw new Refuse("That challenge was already answered.", 409);
        await tell(other, { title: `${dare.b_name} suggested a change`, body: `${say(t)}. Is that good?`, tag: `dare-${dare.id}` });
        return json({ ok: true });
      }
      if (ask.say !== "yes") throw new Refuse("Unknown.", 400);
      const done = await run("UPDATE dares SET state = 'yes' WHERE id = ? AND state = 'ask' AND b = ?", dare.id, uid);
      if (!done.meta.changes) throw new Refuse("That challenge was already answered.", 409);
      // now they can chat, send a result and rate each other
      await run("INSERT INTO pairs (id, sport, a, b, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(id) DO UPDATE SET open = 1, at = ?5", pairId(sport, uid, other), sport, uid, other, now);
      await tell(other, { title: `${dare.b_name} said yes. Game on!`, body: say(dare), tag: `dare-${dare.id}`, open: "Home" });
      return json({ ok: true });
    }
    if (ask.do === "booked") {
      // Games other members agreed at the same place that day. Times only, no names.
      const key = placeKey(ask.place);
      const day = clean(ask.day, 10);
      if (key.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ times: [] });
      const found = await all("SELECT time, COUNT(*) AS n FROM dares WHERE spot = ? AND day = ? AND state = 'yes' AND a <> ? AND b <> ? GROUP BY time ORDER BY time LIMIT 20", key, day, uid, uid);
      return json({ times: found.map((x) => x.time) });
    }
    // ---- an agreed game: cancel it, or bring someone along
    const agreed = async (more = "") => {
      const dare = ID.test(ask.dare || "") && (await one(`SELECT * FROM dares WHERE id = ? AND sport = ? AND state = 'yes' AND (a = ? OR b = ?)${more}`, ask.dare, sport, uid, uid));
      if (!dare) throw new Refuse("That game is not open any more.", 409);
      return dare;
    };
    const others = async (dare) => [...new Set([dare.a, dare.b, ...(await all("SELECT uid FROM joins WHERE dare = ? AND state = 'yes'", dare.id)).map((x) => x.uid)])].filter((x) => x !== uid);
    if (ask.do === "cancel") {
      const dare = await agreed();
      if (now > dare.start) throw new Refuse("That game has started. Say how it went instead.", 409);
      const done = await run("UPDATE dares SET state = 'off', off_by = ? WHERE id = ? AND state = 'yes'", uid, dare.id);
      if (done.meta.changes) await tell(await others(dare), { title: `${dare.a === uid ? dare.a_name : dare.b_name} cancelled the game`, body: say(dare), tag: `dare-${dare.id}`, open: "Home" });
      return json({ ok: true });
    }
    if (ask.do === "bring") {
      needThem();
      const dare = await agreed();
      if (now > dare.start) throw new Refuse("That game has started.", 409);
      if ([dare.a, dare.b].includes(them)) throw new Refuse("They are already playing.", 409);
      const friend = await one("SELECT name, handle FROM names WHERE uid = ? AND grown = 1", them);
      if (!friend || (await blocked(them)) || (await blocked(them, dareOther(dare)))) throw new Refuse("That person cannot be invited.", 404);
      const there = await one("SELECT COUNT(*) AS n FROM joins WHERE dare = ? AND state IN ('ask','yes')", dare.id);
      if (there.n >= 2) throw new Refuse("Four players is the most for one game.", 409);
      const made = await run("INSERT INTO joins (dare, uid, name, side, state, at) VALUES (?1,?2,?3,?4,'ask',?5) ON CONFLICT(dare, uid) DO UPDATE SET side = ?4, state = 'ask', at = ?5 WHERE state = 'no'", dare.id, them, friend.name || friend.handle, uid, now);
      if (!made.meta.changes) throw new Refuse("They are already invited.", 409);
      await tell(them, { title: `${dare.a === uid ? dare.a_name : dare.b_name} wants you in the game`, body: `${say(dare)}. Are you in?`, tag: `join-${dare.id}`, open: "Home" });
      return json({ ok: true });
    }
    if (ask.do === "join") {
      const seat = ID.test(ask.dare || "") && (await one("SELECT j.*, d.a, d.b, d.day, d.time, d.place, d.start, d.state AS live FROM joins j JOIN dares d ON d.id = j.dare WHERE j.dare = ? AND j.uid = ?", ask.dare, uid));
      if (!seat || seat.live !== "yes" || !["ask", "yes"].includes(seat.state)) throw new Refuse("That game is not open any more.", 409);
      await run("UPDATE joins SET state = ? WHERE dare = ? AND uid = ?", ask.yes === true ? "yes" : "no", ask.dare, uid);
      await tell([seat.a, seat.b], { title: `${seat.name} ${ask.yes === true ? "is in" : "cannot play"}`, body: say(seat), tag: `join-${ask.dare}`, open: "Home" });
      return json({ ok: true });
    }

    let self = await mine();
    if (!self && ["claim", "played", "agree"].includes(ask.do)) {
      const name = await grown();
      await run("INSERT OR IGNORE INTO players (uid, sport, name, level, format, area, days, time, elo, seen, live) VALUES (?,?,?,'Improver','','','','',?,?,0)", uid, sport, name, startRating("Improver"), now);
      self = await mine();
    }
    if (!self) throw new Refuse("Post that you want to play first.", 409);

    if (ask.do === "swipe") {
      needThem();
      const yes = ask.yes === true ? 1 : ask.yes === "never" ? -1 : 0;
      const other = await one("SELECT * FROM players WHERE uid = ? AND sport = ?", them, sport);
      if (!other || (yes === 1 && (!suits(self, other) || (await blocked(them))))) throw new Refuse("That player has gone.", 404);
      const today = await one("SELECT COUNT(*) AS n FROM swipes WHERE a = ? AND at > ?", uid, now - DAY);
      if (today.n >= 150) throw new Refuse("That is enough for today. More tomorrow.", 429);
      await run("INSERT INTO swipes (sport, a, b, yes, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(sport, a, b) DO UPDATE SET yes=?4, at=?5", sport, uid, them, yes, now);
      if (yes === -1) {
        await run("UPDATE pairs SET open = 0 WHERE (a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1)", uid, them);
        await run("UPDATE dares SET state = 'no' WHERE state = 'ask' AND ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1))", uid, them);
      }
      if (yes !== 1) return json({ match: false });
      const back = await one("SELECT yes FROM swipes WHERE sport = ? AND a = ? AND b = ?", sport, them, uid);
      if (back?.yes === 1) {
        const made = await run("INSERT INTO pairs (id, sport, a, b, at) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(id) DO UPDATE SET open = 1, at = ?5 WHERE open = 0", pairId(sport, uid, them), sport, uid, them, now);
        if (made.meta.changes) await tell(them, { title: `${self.name} wants to ${duelOf(sport).go.toLowerCase()}${sport === "tennis" ? "" : " with"} you too!`, body: "It is a match. Agree a day.", tag: `match-${uid}` });
        return json({ match: true, name: other.name });
      }
      // one quiet nudge a day, without saying who
      if (back?.yes !== -1) {
        const key = `want:${them}:${Math.floor(now / DAY)}`;
        const first = await run("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?, ?, ?)", key, uid, now);
        if (first.meta.changes) await tell(them, { title: sport === "tennis" ? "Someone wants to play you" : `Someone wants to ${duelOf(sport).go.toLowerCase()} with you`, body: "Open Grassroots and see who is near you.", tag: "want" });
      }
      return json({ match: false });
    }

    // ---- after a game
    const mark = (game) => {
      const stars = Math.round(Number(ask.stars));
      const paid = ask.paid === true ? 1 : ask.paid === false ? 0 : null;
      return db.prepare("INSERT OR IGNORE INTO marks (game, sport, a, b, stars, paid, came, at) VALUES (?,?,?,?,?,?,?,?)").bind(game, sport, uid, them, stars >= 1 && stars <= 5 ? stars : null, paid, ask.came === false ? 0 : 1, now);
    };
    const outcome = () => {
      const result = ask.won === "me" ? uid : ask.won === "them" ? them : ["draw", "none"].includes(ask.won) ? ask.won : "";
      if (!result) throw new Refuse("Say who won.", 400);
      const words = clean(ask.score, 30);
      ask.score = "";
      if (words && result !== "none") {
        const how = duelOf(sport).score;
        const read = readScore(words, how);
        if (!read) throw new Refuse(how === "time" ? "Write the times like 24:10 v 25:02." : how === "count" ? "Write how many each of you did." : sport === "boxing" ? "Write the rounds like 10-9 10-9." : "Write the score like 6-4 6-3.", 400);
        if (read.won !== ask.won) throw new Refuse("The score does not match who won.", 400);
        ask.score = read.words;
      }
      return result;
    };
    const save = (id, dare, day, result, theirName) => db.prepare("INSERT INTO games (id, sport, pair, a, b, a_name, b_name, result, score, at, dare, day) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, sport, pairId(sport, uid, them), uid, them, self.name, theirName, result, clean(ask.score, 30), now, dare, day);
    if (ask.do === "played") {
      // a result belongs to a game both agreed to, and only once it has started
      const dare = await agreed();
      if (them !== (dare.a === uid ? dare.b : dare.a)) throw new Refuse("Unknown player.", 400);
      if (now < dare.start + STARTED) throw new Refuse("You can send the result after the game.", 409);
      if (await one("SELECT id FROM games WHERE dare = ? AND state = 'waiting'", dare.id)) throw new Refuse("There is already a result waiting for an answer.", 409);
      const id = rally(12);
      if (ask.came === false) {
        // they can disagree: it is closed as not played only when nobody objects
        ask.won = "none";
        await db.batch([save(id, dare.id, dare.day, "none", dareName(dare)), mark(id)]);
        await tell(them, { title: `${self.name} says you did not come`, body: "Is it right? Open to answer.", tag: `game-${id}`, open: "Home" });
        return json({ ok: true });
      }
      const result = outcome();
      await db.batch([save(id, dare.id, dare.day, result, dareName(dare)), ...(result === "none" ? [] : [mark(id)])]);
      await tell(them, { title: result === "none" ? `${self.name} says you did not play` : `${self.name} sent the result`, body: "Is it right? Open to answer.", tag: `game-${id}`, open: "Home" });
      return json({ ok: true });
    }
    if (ask.do === "claim") {
      // a game from before, not planned here: nothing counts until they agree
      needThem();
      const day = clean(ask.day, 10);
      const at = Date.parse(`${day}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !(at <= now + DAY / 2) || at < now - 31 * DAY) throw new Refuse("Choose a day in the last month.", 400);
      const other = await one("SELECT name, handle FROM names WHERE uid = ? AND grown = 1", them);
      if (!other || (await blocked(them))) throw new Refuse("That player cannot be added.", 404);
      if (await one("SELECT 1 AS x FROM games WHERE pair = ? AND state = 'waiting'", pairId(sport, uid, them))) throw new Refuse("There is already a result waiting for an answer.", 409);
      if (await one("SELECT 1 AS x FROM dares WHERE sport = ?1 AND state = 'yes' AND day = ?4 AND ((a = ?2 AND b = ?3) OR (a = ?3 AND b = ?2))", sport, uid, them, day)) throw new Refuse("That game is on your Home already. Add the result there.", 409);
      const today = await one("SELECT COUNT(*) AS n FROM games WHERE a = ? AND dare = '' AND at > ?", uid, now - DAY);
      if (today.n >= 5) throw new Refuse("That is enough for today.", 429);
      const id = rally(12);
      const result = outcome();
      if (result === "none") throw new Refuse("Say who won.", 400);
      await db.batch([save(id, "", day, result, other.name || other.handle), mark(id)]);
      await tell(them, { title: `${self.name} says you played`, body: "Is the result right? Open to answer.", tag: `game-${id}`, open: "Home" });
      return json({ ok: true });
    }
    if (ask.do === "agree") {
      const game = ID.test(ask.game || "") && (await one("SELECT * FROM games WHERE id = ? AND sport = ? AND a = ? AND b = ? AND state = 'waiting'", ask.game, sport, ID.test(them || "") ? them : "", uid));
      if (!game) throw new Refuse("That result was already answered.", 409);
      if (ask.yes !== true) {
        const gone = await run("UPDATE games SET state = 'no' WHERE id = ? AND state = 'waiting'", game.id);
        if (!gone.meta.changes) throw new Refuse("That result was already answered.", 409);
        await run("DELETE FROM marks WHERE game = ?", game.id);
        let shut = !game.dare;
        if (game.dare) {
          // two answers that do not match, and the game is closed with no result
          await run("UPDATE dares SET disputes = disputes + 1 WHERE id = ?", game.dare);
          shut = Boolean((await run("UPDATE dares SET state = 'void' WHERE id = ? AND disputes >= 2", game.dare)).meta.changes);
        }
        await tell(them, { title: `${self.name} says that is wrong`, body: shut ? (game.dare ? "You two do not agree, so it does not count for anyone." : "It does not count.") : "Talk about it, then send it again.", tag: `game-${game.id}`, open: "Home" });
        return json({ ok: true, shut });
      }
      const before = self.elo;
      if (!(await count(db, game, now))) throw new Refuse("That result was already answered.", 409);
      if (game.result !== "none") await mark(game.id).run();
      const after = await mine();
      await tell(them, { title: `${self.name} agreed`, body: game.result === "none" ? "The game is closed." : "The result counts now.", tag: `game-${game.id}`, open: "Home" });
      return json({ ok: true, rating: Math.round(after.elo), change: Math.round(after.elo - before) });
    }
    throw new Refuse("Unknown.", 400);
  });
}
