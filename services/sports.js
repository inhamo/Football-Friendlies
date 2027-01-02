// Sports Grassroots supports. Picture first (emoji), word second, so people
// who read little can still pick the right one.
//
// kind "team"    → teams, friendlies and leagues (the Teams and Matches tabs).
// kind "partner" → one-on-one or doubles: find a partner at your level.
// kind "group"   → one-on-one too (race, spar, compete), plus clubs that meet up.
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
  { key: "padel", icon: "table-tennis", label: "Padel", emoji: "🎾", kind: "partner" },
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
  group: { title: "Race, spar and train", sub: "Find a rival, or train with a group" },
};
export const SPORT_KEYS = SPORTS.map((sport) => sport.key);

// Every sport that is not a team sport has one-on-one matches: a challenge, a
// result both agree on, a rating and a table. This is what changes per sport.
// score "sets"  → 6-4 6-3, or 10-9 for a boxing round
// score "time"  → 24:10 v 25:02, the lower one wins
// score "count" → 42 v 38, the higher one wins
export const DUELS = {
  tennis: { tab: "Players", people: "players", want: "I want to play tennis", go: "Play", ask: "Singles or doubles?", kinds: PARTNER_FORMATS, usual: "Either", score: "sets", unit: "Set", placeHint: "Courts or area, and town", noteHint: "For example, I have balls, need a hitting partner" },
  padel: { tab: "Players", people: "players", want: "I want to play padel", go: "Play", ask: "Singles or doubles?", kinds: PARTNER_FORMATS, usual: "Doubles", score: "sets", unit: "Set", placeHint: "Courts or area, and town", noteHint: "For example, we are three and need one more" },
  athletics: { tab: "Rivals", people: "runners", want: "I want to race", go: "Race", ask: "Which race?", kinds: ["100 m", "400 m", "1 km", "5 km", "10 km", "21 km", "Any distance"], usual: "Any distance", score: "time", scoreHint: "Write times like 24:10. For a sprint, 0:12.4", placeHint: "Track, park or route, and town", noteHint: "For example, I run 5 km in about 28 minutes", care: "Run in daylight, on a track or a busy route." },
  fitness: { tab: "Rivals", people: "people", want: "I want a challenge", go: "Compete", ask: "Which challenge?", kinds: ["Push-ups", "Squats", "Burpees", "Plank", "Any challenge"], usual: "Any challenge", score: "count", scoreHint: "How many each of you did. For a plank, count seconds.", placeHint: "Gym or park, and town", noteHint: "For example, I do 40 push-ups in a minute", care: "Warm up first. Stop if something hurts." },
  swimming: { tab: "Rivals", people: "swimmers", want: "I want to race", go: "Race", ask: "Which race?", kinds: ["25 m", "50 m", "100 m", "200 m", "Any distance"], usual: "Any distance", score: "time", scoreHint: "Write times like 0:48.5", placeHint: "Pool, and town", noteHint: "For example, freestyle, 50 m in about 45 seconds", care: "Only in a pool with a lifeguard, never alone." },
  boxing: { tab: "Rivals", people: "boxers", want: "I want to spar", go: "Spar", ask: "What kind?", kinds: ["Light sparring", "Body only", "Either"], usual: "Either", score: "sets", unit: "Round", scoreHint: "The coach's points for each round, like 10-9.", placeHint: "Boxing gym, and town", noteHint: "For example, 2 years training, southpaw", care: "At a boxing gym with a coach watching. Gloves, headguard and gum shield on. Stop at once if anyone is hurt or dizzy, and see a doctor.", promise: "A coach will be there, and we will both wear gloves, headguard and gum shield." },
};
export const oneOnOne = (sport) => Boolean(DUELS[sport]);
// "find someone to ...": nobody plays swimming
export const doWith = (sport) => ({ tennis: "play", padel: "play", athletics: "run with", swimming: "swim with", fitness: "train with", boxing: "spar with" })[sport] || "play with";
export const capital = (word) => word[0].toUpperCase() + word.slice(1);
export const duelOf = (sport) => DUELS[sport] || DUELS.tennis;
// tennis and padel: you "play" each other, singles or doubles, and score in sets
export const onCourt = (sport) => sport === "tennis" || sport === "padel";
export const isAnyKind = (kind) => /^(Either|Any)\b/.test(kind || "");
// Boxers only meet their own weight or the next one.
export const WEIGHTS = ["Under 57 kg", "57-63 kg", "63-71 kg", "71-80 kg", "80-92 kg", "Over 92 kg"];
export const levelWord = (level, sport) => (level === "Club player" && !onCourt(sport) ? "Regular" : level);
