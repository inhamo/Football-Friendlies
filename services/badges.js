// Badges of honour. Only games both players agreed on can earn a winning badge.
import { recordFor, sessionWord } from "./journal";
import { SPORTS } from "./sports";

const bestRun = (list) => {
  let best = 0;
  let run = 0;
  for (const game of [...list].reverse()) {
    if (!game.result) continue;
    run = game.result === "won" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
};

export function badgesFor(journal, sport) {
  const record = recordFor(journal, sport);
  const wins = true; // every sport has games to win now
  const words = sessionWord(sport, 2);
  const rivals = new Set(record.list.map((game) => game.vsUid || game.vs).filter(Boolean)).size;
  const sports = SPORTS.filter((item) => recordFor(journal, item.key).played).length;
  const run = bestRun(record.list);
  const all = [
    ["first", "flag", "First one", `Finish your first ${sessionWord(sport, 1)}`, record.played, 1],
    ["ten", "fitness", "Ten up", `Finish 10 ${words}`, record.played, 10],
    ["fifty", "medal", "Fifty club", `Finish 50 ${words}`, record.played, 50],
    ...(wins
      ? [
          ["win", "trophy", "First win", "Win a game", record.won, 1],
          ["hat", "flame", "On fire", "Win 3 in a row", run, 3],
          ["giant", "flash", "Giant killer", "Beat someone rated much higher", record.list.filter((game) => game.upset).length, 1],
          ["rivals", "people", "Everyone's rival", "Play 5 different people", rivals, 5],
        ]
      : []),
    ["month", "calendar", "Four weeks strong", "Play 4 weeks in a row", record.weekRun, 4],
    ["season", "ribbon", "Season ticket", "Play 12 weeks in a row", record.weekRun, 12],
    ["allround", "earth", "All-rounder", "Take part in 3 sports", sports, 3],
  ];
  return all.map(([key, icon, name, how, now, need]) => ({ key, icon, name, how, now: Math.min(now, need), need, have: now >= need }));
}
