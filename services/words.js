// A first filter for words that have no place here. It checks what people type
// before it is saved or sent; reports and blocks handle the rest.
const BAD = [
  "fuck", "motherfucker", "cunt", "nigger", "nigga", "kaffir", "kaffer", "faggot", "retard", "whore", "slut",
  "porn", "nudes", "dickpic", "rape", "rapist", "pedo", "paedo", "childporn", "blowjob", "cumshot", "wanker",
  "mboro", "beche", "hure", "msunu", "voetsek",
];
const LOOKALIKE = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };
const plain = (text) =>
  String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[013457@$!]/g, (c) => LOOKALIKE[c]);
const FOUND = new RegExp(`(^|[^a-z])(${BAD.map((word) => word.split("").map((c) => `${c}+`).join("[^a-z0-9\\s]*")).join("|")})(s|ed|er|ers|ing|in)?(?![a-z])`);

export const hasBadWords = (text) => FOUND.test(plain(text));
const texts = (value) => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(texts) : value && typeof value === "object" && !value.seconds ? Object.entries(value).flatMap(([key, item]) => (/uri|url|id$|ids$|image|photo|badge/i.test(key) ? [] : texts(item))) : []);
export function keepClean(value) {
  if (texts(value).some(hasBadWords)) throw new Error("Please take out the rude word and try again.");
}
