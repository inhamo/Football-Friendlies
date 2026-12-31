// A person's own record: every game or session they played, in any sport.
// It is private, lives on the phone, and follows the account when they sign in.
import { dayKey, isPast } from "./games";
import { sportInfo } from "./sports";

export const EMPTY_JOURNAL = { nick: "", games: [], next: [], gone: [], about: {} };
const MAX = 600;
const byNewest = (a, b) => (b.date === a.date ? String(b.id).localeCompare(String(a.id)) : b.date < a.date ? -1 : 1);

// The phone and the account can both have games. Keep every one of them once.
export function mergeJournal(phone, cloud) {
  const a = { ...EMPTY_JOURNAL, ...phone };
  const b = { ...EMPTY_JOURNAL, ...cloud };
  const gone = [...new Set([...a.gone, ...b.gone])].slice(-300);
  const union = (x, y) => Object.values(Object.fromEntries([...y, ...x].map((item) => [item.id, item]))).filter((item) => !gone.includes(item.id));
  return { nick: a.nick || b.nick, games: union(a.games, b.games).sort(byNewest).slice(0, MAX), next: union(a.next, b.next).slice(-40), gone, about: { ...b.about, ...a.about } };
}

export const countsWins = (sport) => sportInfo(sport).kind !== "group";
export const canDraw = (sport) => sportInfo(sport).kind === "team" && !["basketball", "volleyball"].includes(sport);
export const countsGoals = (sport) => ["football", "hockey", "netball"].includes(sport);
export const sessionWord = (sport, n) => (countsWins(sport) ? (n === 1 ? "game" : "games") : sport === "athletics" ? (n === 1 ? "run" : "runs") : n === 1 ? "session" : "sessions");

const mondayOf = (key) => {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return dayKey(date);
};

export function recordFor(journal, sport) {
  const list = (journal?.games || []).filter((game) => game.sport === sport).sort(byNewest);
  const count = (result) => list.filter((game) => game.result === result).length;
  const decided = list.filter((game) => game.result);
  let streak = 0;
  while (decided[streak]?.result === "won") streak += 1;
  // weeks in a row with at least one session, counting this week or last week
  const weeks = new Set(list.map((game) => mondayOf(game.date)));
  const cursor = new Date(`${mondayOf(dayKey(new Date()))}T12:00:00`);
  const thisWeek = list.filter((game) => mondayOf(game.date) === dayKey(cursor)).length;
  if (!weeks.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 7);
  let weekRun = 0;
  while (weeks.has(dayKey(cursor))) {
    weekRun += 1;
    cursor.setDate(cursor.getDate() - 7);
  }
  const sum = (field) => Math.round(list.reduce((total, game) => total + (Number(game[field]) || 0), 0) * 10) / 10;
  return { list, played: list.length, won: count("won"), lost: count("lost"), draw: count("draw"), streak, last: decided.slice(0, 5), thisWeek, weekRun, goals: sum("goals"), km: sum("km") };
}

export const plansFor = (journal, sport) => {
  const mine = (journal?.next || []).filter((game) => game.sport === sport).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const weekAgo = Date.now() - 7 * 864e5;
  return {
    next: mine.find((game) => !isPast(game)) || null,
    // played, but not written down yet
    ask: [...mine].reverse().find((game) => isPast(game) && new Date(`${game.date}T12:00:00`).getTime() > weekAgo) || null,
  };
};
