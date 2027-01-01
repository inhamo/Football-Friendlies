// Who should you play next? Sixteen small answers, each between 0 and 1, added
// up by importance. Everything here is plain arithmetic, so it can be tested.
import { isAnyKind } from "../services/sports";

const clamp = (x) => Math.max(0, Math.min(1, x));
const DAY = 864e5;
export const START = { Beginner: 900, Improver: 1050, "Club player": 1200, Strong: 1350 };
export const startRating = (level) => START[level] || 1050;

// Elo. New players move faster, so they reach their true level in a few games.
// `weight`: how much the game says. A game arranged on Grassroots says most, and a
// clear score says more than a close one.
export const ELSEWHERE = 0.4;
export const scoreWeight = (gap) => (gap === null ? 1 : 0.85 + 0.4 * clamp(gap));
export function newRatings(a, b, scoreA, again = 0, weight = 1) {
  const expected = 1 / (1 + 10 ** ((b.elo - a.elo) / 400));
  const calm = 1 / (1 + again); // the same two people over and over counts less
  const step = (games) => (games < 8 ? 48 : 28) * calm * weight;
  return [a.elo + step(a.games) * (scoreA - expected), b.elo + step(b.games) * (expected - scoreA)].map((x) => Math.round(Math.max(400, x) * 10) / 10);
}

export function km(a, b) {
  if (![a.lat, a.lon, b.lat, b.lon].every(Number.isFinite)) return null;
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const hours = (time) => (/^\d{1,2}:\d{2}$/.test(time || "") ? Number(time.split(":")[0]) + Number(time.split(":")[1]) / 60 : null);
// A few marks say little, so they are pulled towards the middle until more come in.
const fair = (sum, n, middle, weight = 3) => (sum + middle * weight) / (n + weight);

const WEIGHT = { proven: 24, level: 22, area: 18, variety: 10, pays: 8, manners: 9, days: 9, time: 4, format: 4, comes: 8, wantsYou: 9, active: 5, friends: 4, fresh: 3, turn: 3, often: 3, taste: 4 };

// me, them: player rows. bond: what has happened between the two.
export function score(me, them, bond = {}, now = Date.now(), width = 1) {
  const gap = Math.abs(me.elo - them.elo);
  const unsure = them.games < 5 || me.games < 5 ? 130 : 0;
  const far = km(me, them);
  const sameTown = me.town && them.town && me.town === them.town;
  const mine = new Set(me.days);
  const shared = them.days.filter((day) => mine.has(day));
  const [h1, h2] = [hours(me.time), hours(them.time)];
  const daysSince = bond.lastAt ? (now - bond.lastAt) / DAY : null;
  const revenge = Boolean(bond.played && bond.lastLost && daysSince >= 3 && daysSince <= 90);
  const quiet = (now - them.seen) / DAY;
  const real = them.real || 0; // finished games that were arranged on Grassroots
  const s = {
    // half way for newcomers, so they are not punished for being new
    proven: 0.5 + 0.5 * clamp(real / 6) * clamp(fair(them.came, them.cameAsked, 0.9)),
    level: clamp(1 - Math.max(0, gap - unsure) / 450),
    area: far === null ? (sameTown ? 1 : 0.35) : clamp(1 - far / (45 * width)),
    variety: revenge ? 1 : bond.close && daysSince >= 7 ? 0.9 : bond.played ? clamp((daysSince || 0) / 45) * 0.8 : 0.85,
    pays: clamp(fair(them.paid, them.payAsked, 0.85)),
    manners: clamp((fair(them.stars, them.starred, 4.1) - 1) / 4),
    days: mine.size && them.days.length ? clamp(shared.length / Math.min(2, mine.size)) : 0.4,
    time: h1 === null || h2 === null ? 0.5 : clamp(1 - Math.abs(h1 - h2) / 6),
    format: me.format === them.format || isAnyKind(me.format) || isAnyKind(them.format) ? 1 : 0.1,
    comes: clamp(fair(them.came, them.cameAsked, 0.9)),
    wantsYou: bond.likesMe ? 1 : 0.3,
    active: clamp(1 - quiet / 30),
    friends: clamp((bond.friends || 0) / 2),
    fresh: them.games < 3 ? 1 : 0.4,
    turn: clamp(1 - (them.shown || 0) / 60),
    often: clamp(1 - Math.abs(me.month - them.month) / 8),
    taste: Number.isFinite(bond.taste) ? clamp(1 - Math.abs(them.elo - me.elo - bond.taste) / 400) : 0.5,
  };
  const total = Object.values(WEIGHT).reduce((a, b) => a + b, 0);
  const sum = Object.entries(WEIGHT).reduce((all, [key, weight]) => all + s[key] * weight, 0) / total;
  const why = [];
  if (revenge) why.push("Revenge game");
  else if (bond.close && daysSince >= 7) why.push("Close game last time");
  if (gap <= 90) why.push("Same level");
  else if (gap <= 200) why.push(them.elo > me.elo ? "A bit stronger" : "A bit easier");
  if (sameTown || (far !== null && far < 12)) why.push("Near you");
  if (shared.length) why.push(`Both free ${shared[0]}`);
  if (real >= 3) why.push("Proven on Grassroots");
  if (bond.friends) why.push("Plays people you played");
  if (!bond.played && them.games < 3) why.push("New here");
  return { score: Math.round(sum * 1000) / 1000, parts: s, revenge, why: why.slice(0, 4), far };
}

// The order of the cards. If everyone close by has been played, look further out.
export function deck(me, people, bonds, now = Date.now(), most = 20) {
  const close = people.filter((them) => (km(me, them) ?? 0) < 25);
  const used = close.length ? close.filter((them) => bonds[them.uid]?.played && now - bonds[them.uid].lastAt < 45 * DAY).length / close.length : 1;
  const width = used >= 0.6 ? 2.5 : 1;
  const ranked = people.map((them) => ({ them, ...score(me, them, bonds[them.uid], now, width) })).sort((a, b) => b.score - a.score);
  // every fifth card is somebody new, so newcomers are not left at the bottom
  const fresh = ranked.slice(8).filter((item) => item.them.games < 3);
  const out = [];
  for (const item of ranked) {
    if (out.length >= most) break;
    if (out.length % 5 === 4 && fresh.length) {
      const next = fresh.shift();
      if (!out.includes(next)) out.push(next);
    }
    if (!out.includes(item)) out.push(item);
  }
  return out.slice(0, most);
}
