// The picture board. Pictures live in their own free Cloudflare database.
//  - only people with an account can see the list or add to it
//  - a picture of a team match needs a real match, and someone from it
//  - pictures from youth teams are only for the two teams
//  - one report takes a picture down until it has been checked
import { hasBadWords } from "../../services/words";
import { Refuse, answer, clean, json, member, record, staff, slow } from "../_lib";

const DAY = 864e5;
const MOST = 260 * 1024;
const FULL = 3600; // keeps the board inside the free 500 MB
const bare = (id) => /^[a-f0-9]{32}$/.test(id || "");
const SPORT = /^[a-z_]{2,30}$/;
const youth = (team) => /^U\d/i.test(String(team?.ageGroup || "").trim()) || /youth|junior|under/i.test(String(team?.ageGroup || ""));

// Only a real JPEG goes in, and never the notes phones hide inside one, such as
// where it was taken. iPhones add them to every picture, so they are cut out here.
export function plainJpeg(data) {
  if (data.length < 200 || data[0] !== 0xff || data[1] !== 0xd8) return null;
  const parts = [data.subarray(0, 2)];
  const done = () => {
    const out = new Uint8Array(parts.reduce((all, part) => all + part.length, 0));
    let put = 0;
    for (const part of parts) { out.set(part, put); put += part.length; }
    return out;
  };
  let at = 2;
  let drawn = false;
  while (at + 1 < data.length) {
    if (data[at] !== 0xff) return null;
    const mark = data[at + 1];
    if (mark === 0xff) { at += 1; continue; }
    // the picture ends here: some phones hide a second picture, a film or a place after it
    if (mark === 0xd9) { parts.push(data.subarray(at, at + 2)); return drawn ? done() : null; }
    if (at + 4 > data.length) return null;
    const size = 2 + data[at + 2] * 256 + data[at + 3];
    if (size < 4 || at + size > data.length) return null;
    // keep what draws the picture (tables, sizes, JFIF, colour); drop the rest
    const colour = mark === 0xe2 && String.fromCharCode(...data.subarray(at + 4, at + 15)) === "ICC_PROFILE";
    if (mark === 0xda) {
      let end = at + size;
      while (end + 1 < data.length && !(data[end] === 0xff && data[end + 1] !== 0 && data[end + 1] !== 0xff && !(data[end + 1] >= 0xd0 && data[end + 1] <= 0xd7))) end += 1;
      if (end + 1 >= data.length) end = data.length;
      parts.push(data.subarray(at, end));
      drawn = true;
      at = end;
      continue;
    }
    if (!(mark >= 0xe1 && mark <= 0xef && !colour && mark !== 0xee) && mark !== 0xfe) parts.push(data.subarray(at, at + size));
    at += size;
  }
  // cut short on the way here: still a picture
  return drawn ? done() : null;
}

export function onRequest({ request, env }) {
  return answer("pictures", async () => {
    const db = env.PICTURES_DB;
    const project = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
    if (!db || !project) throw new Refuse("Pictures are not set up yet.", 503);
    const url = new URL(request.url);
    const now = Date.now();

    // one picture, by its unguessable number
    if (request.method === "GET" && url.searchParams.has("id")) {
      const id = url.searchParams.get("id");
      const row = bare(id) && (await db.prepare("SELECT data FROM pictures WHERE id = ? AND down = 0").bind(id).first());
      if (!row) return new Response("Gone", { status: 404 });
      return new Response(new Uint8Array(row.data), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
    }
    const { uid, token } = await member(request, env);
    await slow(env, uid, "pictures", 60);

    if (request.method === "GET") {
      const sport = url.searchParams.get("sport") || "";
      const before = Number(url.searchParams.get("before")) || now + DAY;
      const match = clean(url.searchParams.get("match"), 200);
      const rows = (await db.prepare(
        "SELECT id, uid, name, sport, match, title, note, day, w, h, at FROM pictures WHERE down = 0 AND at < ?1 AND (?2 = '' OR sport = ?2) AND (?3 = '' OR match = ?3) AND (only_for = '' OR instr(only_for, ?4) > 0) ORDER BY at DESC LIMIT 30",
      ).bind(before, SPORT.test(sport) ? sport : "", match, `"${uid}"`).all()).results;
      return json({ pictures: rows.map(({ uid: owner, ...row }) => ({ ...row, mine: owner === uid })) });
    }
    if (request.method !== "POST") throw new Refuse("Not allowed.", 405);

    // adding: the body is the picture, the words come in one header
    if ((request.headers.get("content-type") || "").startsWith("image/jpeg")) {
      if (Number(request.headers.get("content-length")) > MOST) throw new Refuse("That picture is too big.", 413);
      let words;
      try {
        words = JSON.parse(decodeURIComponent(request.headers.get("x-picture") || ""));
      } catch {
        throw new Refuse("Unknown.", 400);
      }
      if (words.agreed !== true) throw new Refuse("Ask the people in the picture first.", 400);
      if (!SPORT.test(words.sport || "")) throw new Refuse("Unknown sport.", 400);
      if (hasBadWords(`${words.title} ${words.note}`)) throw new Refuse("Please take out the rude word.", 400);
      const sent = new Uint8Array(await request.arrayBuffer());
      if (sent.length > MOST) throw new Refuse("That picture is too big.", 413);
      const data = plainJpeg(sent);
      if (!data) throw new Refuse("That picture did not open. Choose another one.", 400);
      const counts = await db.prepare("SELECT (SELECT COUNT(*) FROM pictures) AS everyone, (SELECT COUNT(*) FROM pictures WHERE uid = ?1 AND at > ?2) AS today, (SELECT COUNT(*) FROM pictures WHERE uid = ?1 AND down = 1) AS down").bind(uid, now - DAY).first();
      if (counts.down >= 3) throw new Refuse("Your pictures were reported. You cannot add more until they are checked.");
      if (counts.today >= 12) throw new Refuse("That is enough for today. Add more tomorrow.", 429);
      if (counts.everyone >= FULL) throw new Refuse("The board is full right now.", 507);
      let title = clean(words.title, 60);
      let day = /^\d{4}-\d{2}-\d{2}$/.test(words.day || "") ? words.day : "";
      let onlyFor = "";
      let match = "";
      if (words.match) {
        match = clean(words.match, 200);
        if (!/^[\w-]{1,200}$/.test(match)) throw new Refuse("Unknown match.", 400);
        const game = await record(project, token, `matches/${match}`);
        const sides = await Promise.all([game.homeTeamId, game.awayTeamId].map((id) => record(project, token, `teams/${clean(id, 200)}`).catch(() => null)));
        const people = [...new Set([...(game.participantUserIds || []), ...sides.filter(Boolean).flatMap((team) => [...staff(team), ...(team.memberIds || [])])])];
        if (!people.includes(uid)) throw new Refuse("Only the two teams can add pictures of this match.");
        title = `${clean(game.homeTeamName, 40)} v ${clean(game.awayTeamName, 40)}`;
        day = clean(game.matchDate, 10);
        if (sides.some((team) => !team || youth(team))) onlyFor = JSON.stringify(people.slice(0, 200));
      }
      const me = await record(project, token, `users/${uid}`).catch(() => ({}));
      const id = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const side = (n) => Math.min(4000, Math.max(1, Math.round(Number(n) || 1)));
      const picture = { id, name: clean(me.displayName, 40) || "A player", sport: words.sport, match, title, note: clean(words.note, 120), day, w: side(words.w), h: side(words.h), at: now };
      await db.prepare("INSERT INTO pictures (id, uid, name, sport, match, title, note, day, w, h, at, only_for, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, uid, picture.name, picture.sport, match, title, picture.note, day, picture.w, picture.h, now, onlyFor, data.buffer).run();
      return json({ picture: { ...picture, mine: true }, teamsOnly: Boolean(onlyFor) });
    }

    let ask;
    try {
      ask = JSON.parse((await request.text()).slice(0, 1000));
    } catch {
      throw new Refuse("Unknown.", 400);
    }
    if (ask.do === "forget") {
      await db.prepare("DELETE FROM pictures WHERE uid = ?").bind(uid).run();
      return json({ ok: true });
    }
    if (!bare(ask.id)) throw new Refuse("Unknown.", 400);
    if (ask.do === "remove") {
      const gone = await db.prepare("DELETE FROM pictures WHERE id = ? AND uid = ?").bind(ask.id, uid).run();
      if (!gone.meta.changes) throw new Refuse("Only the person who added it can remove it.");
      return json({ ok: true });
    }
    if (ask.do === "report") {
      const lately = await db.prepare("SELECT COUNT(*) AS n FROM reports WHERE uid = ? AND at > ?").bind(uid, now - DAY).first("n");
      if (lately >= 8) throw new Refuse("Too many reports today.", 429);
      const seen = await db.prepare("SELECT id FROM pictures WHERE id = ? AND (only_for = '' OR instr(only_for, ?) > 0)").bind(ask.id, `"${uid}"`).first();
      if (!seen) throw new Refuse("That picture is gone.", 404);
      await db.prepare("INSERT OR IGNORE INTO reports (id, uid, why, at) VALUES (?, ?, ?, ?)").bind(ask.id, uid, clean(ask.why, 200), now).run();
      await db.prepare("UPDATE pictures SET down = 1 WHERE id = ? AND checked = 0").bind(ask.id).run();
      return json({ ok: true });
    }
    throw new Refuse("Unknown.", 400);
  });
}
