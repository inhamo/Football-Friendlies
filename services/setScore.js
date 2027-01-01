// Score lines such as "6-4 3-6 10-8". Used by the app and by the server, so both
// read a score the same way. It is always written from one player's side.
export function parseSets(text) {
  const parts = String(text || "").trim().split(/[\s,;]+/).filter(Boolean);
  if (!parts.length || parts.length > 5) return null;
  const sets = parts.map((part) => part.match(/^(\d{1,2})[-:/](\d{1,2})$/)?.slice(1, 3).map(Number));
  return sets.every((set) => set && set[0] !== set[1] && set[0] <= 25 && set[1] <= 25) ? sets : null;
}
export const writeSets = (sets) => sets.map((set) => set.join("-")).join(" ");
// The same score, read by the other player.
export const flipScore = (text) => readScore(text)?.other ?? String(text || "");
export function winnerOf(sets) {
  const mine = sets.filter(([a, b]) => a > b).length;
  return mine * 2 === sets.length ? "draw" : mine * 2 > sets.length ? "me" : "them";
}
// 0 for a very close game, 1 for one player winning everything.
export const gapOf = (text) => readScore(text)?.gap ?? null;

// A race or a contest: "24:10 v 25:02" (a time, lower wins) or "42 v 38" (higher wins).
const amount = (word) => {
  if (/^\d{1,4}$/.test(word)) return { value: Number(word), time: false };
  const parts = word.match(/^(?:(\d{1,2}):)?(\d{1,3}):(\d{2}(?:\.\d{1,2})?)$/);
  return parts && Number(parts[3]) < 60 ? { value: Number(parts[1] || 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3]), time: true } : null;
};
function parseDuel(text) {
  const words = String(text || "").trim().split(/\s+v\s+/);
  const [a, b] = words.length === 2 ? words.map(amount) : [];
  return a && b && a.time === b.time && a.value + b.value > 0 ? { words, a: a.value, b: b.value, time: a.time } : null;
}
// Any score of any sport: who won, the other side's view, and how close it was.
export function readScore(text, kind = "") {
  const duel = kind === "sets" ? null : parseDuel(text);
  if (duel && (!kind || (kind === "time") === duel.time)) {
    const ahead = duel.time ? duel.b - duel.a : duel.a - duel.b;
    return { words: duel.words.join(" v "), other: [...duel.words].reverse().join(" v "), won: ahead > 0 ? "me" : ahead < 0 ? "them" : "draw", gap: Math.min(1, (Math.abs(ahead) / Math.max(duel.a, duel.b)) * 4) };
  }
  const sets = kind === "time" || kind === "count" ? null : parseSets(text);
  if (!sets) return null;
  const [a, b] = sets.reduce(([x, y], [p, q]) => [x + p, y + q], [0, 0]);
  return { words: writeSets(sets), other: writeSets(sets.map(([p, q]) => [q, p])), won: winnerOf(sets), gap: Math.abs(a - b) / (a + b) };
}
