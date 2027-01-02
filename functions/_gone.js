// Someone deletes their account, and maybe comes back. Their name, posts, chats
// and pictures go at once. The games stay under a code nobody can read, so the
// other player's record is still true, and a bad rating or a block cannot be
// wiped by deleting and joining again with the same phone or email.
import { count } from "./_games";
import { note } from "./_ring";

const YEAR = 365 * 864e5;
const hex = (x) => [...new Uint8Array(x)].map((n) => n.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(20)));

// One way: the phone or email cannot be worked out from the code.
async function codeFor(db, email) {
  if (!email) return `gone-${random()}`;
  await db.prepare("INSERT OR IGNORE INTO settings (k, v) VALUES ('gone', ?)").bind(random() + random()).run();
  const secret = await db.prepare("SELECT v FROM settings WHERE k = 'gone'").first("v");
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `gone-${hex(await crypto.subtle.sign("HMAC", key, text.encode(email))).slice(0, 40)}`;
}
const rename = (db, from, to) =>
  [["games", "a"], ["games", "b"], ["games", "result"], ["games", "upset"], ["marks", "a"], ["marks", "b"], ["swipes", "a"], ["swipes", "b"]]
    .map(([table, column]) => db.prepare(`UPDATE OR REPLACE ${table} SET ${column} = ?1 WHERE ${column} = ?2`).bind(to, from));

export async function leave(db, { uid, email }, now) {
  // leaving does not dodge a result the other player already sent
  const open = (await db.prepare("SELECT * FROM games WHERE b = ? AND state = 'waiting' AND dare <> ''").bind(uid).all()).results;
  for (const game of open) await count(db, game, now);
  const planned = (await db.prepare("SELECT * FROM dares WHERE (a = ?1 OR b = ?1) AND state = 'yes' AND start > ?2").bind(uid, now).all()).results;
  const code = await codeFor(db, email);
  const run = (sql) => db.prepare(sql).bind(uid);
  await db.batch([
    run("DELETE FROM players WHERE uid = ? AND games = 0"),
    db.prepare("UPDATE OR REPLACE players SET uid = ?1, name = 'Former player', area = '', town = '', lat = NULL, lon = NULL, days = '', time = '', note = '', gender = '', wants = '', weight = 0, live = 0, seen = ?2 WHERE uid = ?3").bind(code, now, uid),
    run("DELETE FROM swipes WHERE (a = ?1 OR b = ?1) AND yes <> -1"),
    run("DELETE FROM marks WHERE game IN (SELECT id FROM games WHERE (a = ?1 OR b = ?1) AND state <> 'yes')"),
    run("DELETE FROM games WHERE (a = ?1 OR b = ?1) AND state <> 'yes'"),
    run("UPDATE games SET a_name = 'Former player', pair = '' WHERE a = ?"),
    run("UPDATE games SET b_name = 'Former player', pair = '' WHERE b = ?"),
    ...rename(db, uid, code),
    run("DELETE FROM joins WHERE uid = ?1 OR side = ?1 OR dare IN (SELECT id FROM dares WHERE a = ?1 OR b = ?1)"),
    ...["pairs", "dares", "calls"].map((table) => run(`DELETE FROM ${table} WHERE a = ?1 OR b = ?1`)),
    ...["notes", "names", "prefs", "here", "members"].map((table) => run(`DELETE FROM ${table} WHERE uid = ?`)),
  ]);
  for (const game of planned)
    await note(db, [game.a === uid ? game.b : game.a], { title: "Your game is off", body: `${game.a === uid ? game.a_name : game.b_name} left Grassroots. ${game.time}, ${game.place}`, tag: `dare-${game.id}`, open: "Home" }).catch(() => 0);
}

// Same phone or email again: the old rating, games and blocks belong to them.
export async function comeBack(db, { uid, email }) {
  if (!email) return false;
  const code = await codeFor(db, email);
  const old = await db.prepare("SELECT (SELECT COUNT(*) FROM players WHERE uid = ?1) AS n, (SELECT COUNT(*) FROM swipes WHERE a = ?1 OR b = ?1) AS blocks").bind(code).first();
  if (!old.n && !old.blocks) return false;
  await db.batch([db.prepare("UPDATE OR REPLACE players SET uid = ? WHERE uid = ?").bind(uid, code), ...rename(db, code, uid)]);
  return old.n > 0;
}

// After a year nothing links the games to anybody any more.
export async function forgetOld(db, now) {
  const old = (await db.prepare("SELECT DISTINCT uid FROM players WHERE uid LIKE 'gone-%' AND seen < ? LIMIT 20").bind(now - YEAR).all()).results;
  for (const { uid } of old)
    await db.batch([
      db.prepare("DELETE FROM players WHERE uid = ?").bind(uid),
      db.prepare("DELETE FROM swipes WHERE a = ?1 OR b = ?1").bind(uid),
      ...rename(db, uid, `past-${random()}`),
    ]);
  await db.prepare("DELETE FROM swipes WHERE at < ? AND (a LIKE 'gone-%' OR b LIKE 'gone-%')").bind(now - 2 * YEAR).run();
}
