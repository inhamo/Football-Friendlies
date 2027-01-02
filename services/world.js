// Everything that lets Grassroots work in any country: where the phone is,
// phone numbers, place search and places to play.
// Place data © OpenStreetMap contributors (ODbL), searched through Nominatim:
// one request at a time, one per second, only when a person asks, and cached.
import { Platform } from "react-native";
import { getCountryCallingCode } from "libphonenumber-js/min";
import AsyncStorage from "./storage";
import DATA from "./worldData.json";
import { ZIMBABWE_PLACES } from "./zimbabwePlaces";

export const COUNTRIES = DATA.countries.map(([iso, name]) => ({ iso, name }));
const NAME = Object.fromEntries(DATA.countries);
export const countryName = (iso) => NAME[String(iso || "").toUpperCase()] || "";
export const dialCode = (iso) => {
  try {
    return `+${getCountryCallingCode(iso)}`;
  } catch {
    return "";
  }
};

// A first guess from the clock and language settings. No permission, no
// network. It is only ever offered as a guess: many Windows and Android
// devices in Zimbabwe, for example, report Johannesburg time.
export function guessPlace() {
  let zone = "";
  let region = "";
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const locale =
      globalThis.navigator?.language || Intl.DateTimeFormat().resolvedOptions().locale || "";
    region = locale.split("-").find((part) => /^[A-Z]{2}$/.test(part)) || "";
  } catch {}
  const zoneFor = (iso) =>
    Object.entries(DATA.zones).find(([, item]) => item[0] === iso);
  let entry = DATA.zones[zone] ? [zone, DATA.zones[zone]] : null;
  // en-US and en-GB are factory settings nearly everywhere, so they prove nothing.
  if (region && !["US", "GB"].includes(region) && entry?.[1][0] !== region)
    entry = zoneFor(region) || entry;
  if (!entry) return null;
  const [name, [iso, latitude, longitude, canonical]] = entry;
  const city = (canonical || name).split("/").pop().replace(/_/g, " ");
  return { iso, country: countryName(iso), province: "", city, suburb: "", latitude, longitude, guess: true };
}

const PLACE_KEY = "grassroots.place";
export async function loadMyPlace() {
  try {
    const place = JSON.parse(await AsyncStorage.getItem(PLACE_KEY));
    return place?.city && place?.country ? place : null;
  } catch {
    return null;
  }
}
export const saveMyPlace = (place) =>
  AsyncStorage.setItem(PLACE_KEY, JSON.stringify(place)).catch(() => {});

const cache = new Map();
const cached = async (key, load) => {
  if (cache.has(key)) return cache.get(key);
  try {
    const stored = JSON.parse(await AsyncStorage.getItem(key));
    if (Array.isArray(stored) && stored.length) {
      cache.set(key, stored);
      return stored;
    }
  } catch {}
  const value = await load();
  if (value.length) {
    cache.set(key, value);
    AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
  }
  return value;
};

let queue = Promise.resolve();
let lastCall = 0;
const nominatim = (path, params) => {
  const run = queue.then(async () => {
    const wait = lastCall + 1100 - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastCall = Date.now();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;
    try {
      const search = Object.entries({ format: "jsonv2", "accept-language": "en", ...params })
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&");
      const response = await fetch(`https://nominatim.openstreetmap.org/${path}?${search}`, {
        headers: Platform.OS === "web" ? undefined : { "User-Agent": "Grassroots/1.0 (https://alonegrassroots.com)" },
        signal: controller?.signal,
      });
      if (!response.ok) throw new Error("Place search is not available");
      return await response.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  });
  queue = run.catch(() => {});
  return run;
};

const toPlace = (item) => {
  const a = item?.address || {};
  const iso = String(a.country_code || "").toUpperCase();
  const country = countryName(iso) || a.country || "";
  const clean = (value) => String(value || "").replace(/^Greater /, "");
  const city = clean(a.city || a.town || a.municipality || a.village || a.hamlet || a.county || a.state || country);
  const province = String(a.state || a.region || a.province || a.county || city).replace(/ Province$/i, "");
  const suburb = a.suburb || a.neighbourhood || a.quarter || a.city_district || "";
  const latitude = Number(item.lat);
  const longitude = Number(item.lon);
  if (!country || !city || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { iso, country, province, city, suburb: suburb === city ? "" : suburb, latitude, longitude };
};

const offlineSearch = (text) => {
  const needle = text.toLowerCase();
  return Object.entries(ZIMBABWE_PLACES)
    .flatMap(([province, towns]) =>
      towns
        .filter(([name, latitude]) => latitude != null && name.toLowerCase().startsWith(needle))
        .map(([city, latitude, longitude]) => ({ iso: "ZW", country: "Zimbabwe", province, city, suburb: "", latitude, longitude })),
    )
    .slice(0, 5);
};

export async function searchPlaces(text) {
  const query = String(text || "").trim();
  if (query.length < 2) return [];
  try {
    return await cached(`grassroots_place_${query.toLowerCase()}`, async () => {
      const items = await nominatim("search", { q: query, addressdetails: 1, limit: 8, layer: "address" });
      const seen = new Set();
      return items
        .map(toPlace)
        .filter((place) => {
          const key = place && placeLabel(place);
          return key && !seen.has(key) && seen.add(key);
        })
        .slice(0, 6);
    });
  } catch (error) {
    const offline = offlineSearch(query);
    if (offline.length) return offline;
    throw error;
  }
}

export async function placeAt({ latitude, longitude }) {
  const item = await nominatim("reverse", { lat: latitude.toFixed(3), lon: longitude.toFixed(3), zoom: 14 });
  const place = toPlace(item);
  return place ? { ...place, latitude, longitude } : null;
}

export const placeLabel = (place) =>
  [...new Set([place?.suburb, place?.city, place?.province, place?.country].filter(Boolean))].join(", ");

const kmBetween = (a, b) => {
  const rad = (deg) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

// ---- Places to play, by sport ----
// OpenStreetMap says which sport each pitch is for, so a tennis player only
// sees courts. Stadiums are left out: people cannot just go and play there.
const SPORT_TAGS = {
  soccer: "football", futsal: "football", "five-a-side": "football",
  netball: "netball", cricket: "cricket", cricket_nets: "cricket",
  rugby: "rugby", rugby_union: "rugby", rugby_league: "rugby",
  hockey: "hockey", field_hockey: "hockey", basketball: "basketball",
  volleyball: "volleyball", beachvolleyball: "volleyball", tennis: "tennis",
  padel: "padel", paddle_tennis: "padel",
  running: "athletics", athletics: "athletics", fitness: "fitness", gym: "fitness",
  swimming: "swimming", boxing: "boxing",
};
const MULTI = ["football", "netball", "basketball", "volleyball"];
const tagsToSports = (value) =>
  [...new Set(String(value || "").split(";").flatMap((tag) => {
    const key = tag.trim().toLowerCase();
    return key === "multi" ? MULTI : SPORT_TAGS[key] || [];
  }))];

const toSpot = (kind) => (item) => {
  const a = item.address || {};
  return {
    id: `${item.osm_type}/${item.osm_id}`,
    name: String(item.name || "").trim(),
    kind,
    sports: tagsToSports(item.extratags?.sport),
    area: [a.road, a.suburb || a.neighbourhood || a.village].filter(Boolean).join(", "),
    private: ["private", "no", "customers"].includes(item.extratags?.access),
    latitude: Number(item.lat),
    longitude: Number(item.lon),
  };
};

// Everything near a point, once per town, then kept on the device.
// `onPart` gets the list as it grows, so the screen fills early.
export async function loadSpots(point, onPart) {
  if (!Number.isFinite(point?.latitude) || !Number.isFinite(point?.longitude)) return [];
  const { latitude, longitude } = point;
  const d = 0.12;
  const viewbox = [longitude - d, latitude + d, longitude + d, latitude - d].map((n) => n.toFixed(3)).join(",");
  return cached(`grassroots_spots_${latitude.toFixed(2)}_${longitude.toFixed(2)}`, async () => {
    const all = [];
    for (const [tag, pages] of [["sports_centre", 2], ["pitch", 4]]) {
      const seen = [];
      for (let page = 0; page < pages; page++) {
        const items = await nominatim("search", {
          q: `[leisure=${tag}]`, viewbox, bounded: 1, limit: 40, extratags: 1, addressdetails: 1,
          ...(seen.length ? { exclude_place_ids: seen.join(",") } : {}),
        });
        seen.push(...items.map((item) => item.place_id));
        all.push(...items.map(toSpot(tag)));
        onPart?.([...all]);
        if (items.length < 35) break;
      }
    }
    return all;
  });
}

// Garden tennis courts and pools are on the map too. Without a name we only
// show kinds of ground that are normally open.
const OPEN_KINDS = { football: "Football pitch", netball: "Netball court", basketball: "Basketball court", volleyball: "Volleyball court", cricket: "Cricket ground", rugby: "Rugby field", hockey: "Hockey pitch" };
export function spotsForSport(spots, sport, point) {
  const pitches = spots.filter((spot) => spot.kind === "pitch");
  const fits = [];
  for (const spot of spots) {
    if (spot.private || /stadium/i.test(spot.name)) continue;
    // a club with no sport on the map takes the sports of the pitches inside it
    const sports = spot.sports.length || spot.kind === "pitch" || !spot.name
      ? spot.sports
      : [...new Set(pitches.filter((pitch) => kmBetween(pitch, spot) < 0.25).flatMap((pitch) => pitch.sports))];
    if (!sports.includes(sport)) continue;
    const name = spot.name || (spot.kind === "pitch" ? OPEN_KINDS[sport] : "");
    if (!name) continue;
    fits.push({ ...spot, name, named: Boolean(spot.name), sports, distanceKm: Math.round(kmBetween(point, spot) * 10) / 10 });
  }
  fits.sort((a, b) => b.named - a.named || a.distanceKm - b.distanceKm);
  return fits
    .filter((spot, i) => !fits.slice(0, i).some((other) => kmBetween(other, spot) < 0.2))
    .slice(0, 20);
}
export { kmBetween };
