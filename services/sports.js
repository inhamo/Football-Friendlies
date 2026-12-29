// Sports Grassroots supports. Picture first (emoji), word second, so people
// who read little can still pick the right one.
//
// `team: true`  → teams can be created and play friendlies against each other.
// Every sport can have coaches and group classes.
// Order follows how widely each sport is played in Zimbabwe: football first,
// then the school and community sports (netball, cricket, rugby, hockey,
// basketball, volleyball, tennis), then sports people mostly train for.
export const SPORTS = [
  { key: "football", label: "Football", emoji: "⚽", team: true },
  { key: "netball", label: "Netball", emoji: "🥅", team: true },
  { key: "cricket", label: "Cricket", emoji: "🏏", team: true },
  { key: "rugby", label: "Rugby", emoji: "🏉", team: true },
  { key: "hockey", label: "Hockey", emoji: "🏑", team: true },
  { key: "basketball", label: "Basketball", emoji: "🏀", team: true },
  { key: "volleyball", label: "Volleyball", emoji: "🏐", team: true },
  { key: "tennis", label: "Tennis", emoji: "🎾", team: true },
  { key: "athletics", label: "Running", emoji: "🏃", team: false },
  { key: "boxing", label: "Boxing", emoji: "🥊", team: false },
  { key: "fitness", label: "Fitness", emoji: "💪", team: false },
  { key: "swimming", label: "Swimming", emoji: "🏊", team: false },
];

export const TEAM_SPORTS = SPORTS.filter((sport) => sport.team);
export const DEFAULT_SPORT = "football";

const BY_KEY = Object.fromEntries(SPORTS.map((sport) => [sport.key, sport]));

export function sportInfo(key) {
  return BY_KEY[key] || BY_KEY[DEFAULT_SPORT];
}

// Teams made before multi-sport have no `sport` field: they are football.
export function sportOf(record) {
  const key = record?.sport;
  return BY_KEY[key] ? key : DEFAULT_SPORT;
}

export function sameSport(a, b) {
  return sportOf(a) === sportOf(b);
}

export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const CLASS_LEVELS = ["Beginners", "Everyone", "Advanced"];
export const CLASS_AGES = ["Kids (under 13)", "Teens (13–17)", "Adults", "All ages"];

export const isKidsClass = (item) =>
  item?.ages === "Kids (under 13)" || item?.ages === "Teens (13–17)";

export const spotsLeft = (item) =>
  Math.max(0, Number(item?.capacity || 0) - Number(item?.memberCount || 0));
