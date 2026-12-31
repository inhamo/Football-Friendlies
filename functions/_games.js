// Counting finished games, in one place, so a game can never count twice.
import { gapOf } from "../services/setScore";
import { ELSEWHERE, newRatings, scoreWeight, startRating } from "./_score";

const DAY = 864e5;
export const STARTED = 20 * 60e3; // a result can be sent this long after the start
const SILENT = 3 * DAY; // no answer about an agreed game: the result stands
const FORGOTTEN = 7 * DAY; // no answer about a game never planned here: it does not count

export async function count(db, game, now) {
  const claimed = await db.prepare("UPDATE games SET state = 'yes' WHERE id = ? AND state = 'waiting'").bind(game.id).run();
  if (!claimed.meta.changes) return false;
  if (game.dare) await db.prepare("UPDATE dares SET state = ? WHERE id = ?").bind(game.result === "none" ? "void" : "done", game.dare).run();
  if (game.result === "none") return true;
  // three or four players: it is in everyone's record, but moves no ratings
  const extra = game.dare ? await db.prepare("SELECT COUNT(*) AS n FROM joins WHERE dare = ? AND state = 'yes'").bind(game.dare).first("n") : 0;
  if (extra) return true;
  const player = (uid) => db.prepare("SELECT elo, games FROM players WHERE uid = ? AND sport = ?").bind(uid, game.sport).first();
  const add = (uid, name) => db.prepare("INSERT OR IGNORE INTO players (uid, sport, name, level, format, area, days, time, elo, seen, live) VALUES (?,?,?,'Improver','','','','',?,?,0)").bind(uid, game.sport, name || "A player", startRating("Improver"), now).run();
  await add(game.a, game.a_name);
  await add(game.b, game.b_name);
  const [a, b] = [await player(game.a), await player(game.b)];
  const again = await db.prepare("SELECT COUNT(*) AS n FROM games WHERE pair = ? AND state = 'yes' AND result <> 'none' AND at > ? AND id <> ?").bind(game.pair, now - 14 * DAY, game.id).first("n");
  const [one, two] = newRatings(a, b, game.result === "draw" ? 0.5 : game.result === game.a ? 1 : 0, again, (game.dare ? 1 : ELSEWHERE) * scoreWeight(gapOf(game.score)));
  const upset = game.result === game.a && b.elo - a.elo >= 100 ? game.a : game.result === game.b && a.elo - b.elo >= 100 ? game.b : "";
  await db.batch([
    db.prepare("UPDATE players SET elo = ?, games = games + 1 WHERE uid = ? AND sport = ?").bind(one, game.a, game.sport),
    db.prepare("UPDATE players SET elo = ?, games = games + 1 WHERE uid = ? AND sport = ?").bind(two, game.b, game.sport),
    db.prepare("UPDATE games SET upset = ? WHERE id = ?").bind(upset, game.id),
  ]);
  return true;
}

// Nobody can stop a result by staying silent.
export async function settle(db, now, uid = "") {
  const who = uid ? " AND (a = ?3 OR b = ?3)" : "";
  const args = uid ? [now - SILENT, now - FORGOTTEN, uid] : [now - SILENT, now - FORGOTTEN];
  const old = (await db.prepare(`SELECT * FROM games WHERE state = 'waiting' AND ((dare <> '' AND at < ?1) OR (dare = '' AND at < ?2))${who} LIMIT 20`).bind(...args).all()).results;
  for (const game of old) {
    if (game.dare) await count(db, game, now);
    else await db.batch([db.prepare("UPDATE games SET state = 'no' WHERE id = ? AND state = 'waiting'").bind(game.id), db.prepare("DELETE FROM marks WHERE game = ?").bind(game.id)]);
  }
  return old.length;
}
