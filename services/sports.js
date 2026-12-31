// Sports Grassroots supports. Picture first (emoji), word second, so people
// who read little can still pick the right one.
//
// kind "team"    → teams, friendlies and leagues (the Teams and Matches tabs).
// kind "partner" → one-on-one or doubles: find a partner at your level.
// kind "group"   → clubs that meet up (run clubs, fitness groups).
// Every sport can have coaches and group classes.
// Order follows how widely each sport is played in Zimbabwe: football first,
// then the school and community sports (netball, cricket, rugby, hockey,
// basketball, volleyball, tennis), then sports people mostly train for.
export const SPORTS = [
  { key: "football", icon: "soccer", label: "Football", emoji: "⚽", kind: "team" },
  { key: "netball", icon: "basketball-hoop-outline", label: "Netball", emoji: "🥅", kind: "team" },
  { key: "cricket", icon: "cricket", label: "Cricket", emoji: "🏏", kind: "team" },
  { key: "rugby", icon: "rugby", label: "Rugby", emoji: "🏉", kind: "team" },
  { key: "hockey", icon: "hockey-sticks", label: "Hockey", emoji: "🏑", kind: "team" },
  { key: "basketball", icon: "basketball", label: "Basketball", emoji: "🏀", kind: "team" },
  { key: "volleyball", icon: "volleyball", label: "Volleyball", emoji: "🏐", kind: "team" },
  { key: "tennis", icon: "tennis", label: "Tennis", emoji: "🎾", kind: "partner" },
  { key: "athletics", icon: "run-fast", label: "Running", emoji: "🏃", kind: "group" },
  { key: "fitness", icon: "dumbbell", label: "Fitness", emoji: "💪", kind: "group" },
  { key: "swimming", icon: "swim", label: "Swimming", emoji: "🏊", kind: "group" },
  { key: "boxing", icon: "boxing-glove", label: "Boxing", emoji: "🥊", kind: "group" },
].map((sport) => ({ ...sport, team: sport.kind === "team" }));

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

export const PARTNER_LEVELS = ["Beginner", "Improver", "Club player", "Strong"];
export const PARTNER_FORMATS = ["Singles", "Doubles", "Mixed doubles", "Either"];
export const PARTNER_WITH = [["Women", "Women"], ["Men", "Men"], ["Anyone", "Mixed"]]; // saved word, shown word
export const ownSide = (gender) => ({ female: "Women", male: "Men" })[gender] || "Anyone";
export const GROUP_PACES = ["All levels", "Beginners", "Fast"];
// What a group's "activity" line means for each sport.
export const GROUP_ACTIVITY_HINT = {
  athletics: { label: "Distance", placeholder: "For example, 5 km easy run", choices: ["3 km", "5 km", "10 km", "21 km"] },
  fitness: { label: "What you do", placeholder: "For example, bootcamp circuits", choices: ["Bootcamp", "Aerobics", "Walking", "Stretching"] },
  swimming: { label: "What you do", placeholder: "For example, lengths and drills", choices: ["Learn to swim", "Lengths", "Drills"] },
  boxing: { label: "What you do", placeholder: "For example, pads and fitness, no sparring", choices: ["Fitness boxing", "Pads", "Sparring (adults)"] },
};

export const KIND_INFO = {
  team: { title: "Team sports", sub: "Teams play friendlies and leagues" },
  partner: { title: "Play with a partner", sub: "Singles or doubles at your level" },
  group: { title: "Clubs and groups", sub: "Meet up and train together" },
};
export const SPORT_KEYS = SPORTS.map((sport) => sport.key);
