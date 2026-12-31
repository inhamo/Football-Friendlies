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
export const flipScore = (text) => {
  const sets = parseSets(text);
  return sets ? writeSets(sets.map(([a, b]) => [b, a])) : String(text || "");
};
export function winnerOf(sets) {
  const mine = sets.filter(([a, b]) => a > b).length;
  return mine * 2 === sets.length ? "draw" : mine * 2 > sets.length ? "me" : "them";
}
// 0 for a very close game, 1 for one player winning everything.
export function gapOf(text) {
  const sets = parseSets(text);
  if (!sets) return null;
  const [a, b] = sets.reduce(([x, y], [p, q]) => [x + p, y + q], [0, 0]);
  return Math.abs(a - b) / (a + b);
}
