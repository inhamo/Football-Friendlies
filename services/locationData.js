import AsyncStorage from "./storage";
import { guessPlace, loadSpots, spotsForSport } from "./world";
import { ZIMBABWE_PLACES } from "./zimbabwePlaces";

const API_ROOT = "https://countriesnow.space/api/v0.1";
const homeCountry = () => guessPlace()?.country || "Zimbabwe";
const CACHE_PREFIX = "grassroots_location_v1";
const memoryCache = new Map();

const FALLBACK = {
  Zimbabwe: Object.fromEntries(
    Object.entries(ZIMBABWE_PLACES).map(([province, towns]) => [
      province,
      towns.map(([name]) => name),
    ]),
  ),
  Botswana: {},
  Mozambique: {},
  "South Africa": {},
  Zambia: {},
};

// GPS for a Zimbabwe town from the built-in GeoNames list, or null.
export const placeCoordinate = (country, province, city) => {
  if (country !== "Zimbabwe" || !city) return null;
  const lists = province
    ? [ZIMBABWE_PLACES[province] || []]
    : Object.values(ZIMBABWE_PLACES);
  for (const list of lists) {
    const hit = list.find(([name]) => name === city);
    if (hit && hit[1] != null) return { latitude: hit[1], longitude: hit[2] };
  }
  return null;
};

const cacheKey = (...parts) =>
  `${CACHE_PREFIX}_${parts.map((part) => String(part).toLowerCase()).join("_")}`;

const readCache = async (key) => {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const stored = await AsyncStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : null;
    if (Array.isArray(parsed) && parsed.length) {
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {}
  return null;
};

const writeCache = async (key, value) => {
  memoryCache.set(key, value);
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

const request = async (path, body) => {
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 9000) : null;
  try {
    const response = await fetch(`${API_ROOT}${path}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller?.signal,
    });
    if (!response.ok) throw new Error("Location service unavailable");
    const payload = await response.json();
    if (payload?.error || payload?.data == null)
      throw new Error("Location list unavailable");
    return payload.data;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
};

const alphabetical = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

const cleanProvinceName = (name, country) =>
  country === "Zimbabwe" ? String(name).replace(/ Province$/i, "") : String(name);

export const fallbackCountries = () => Object.keys(FALLBACK);

export const fallbackProvinces = (country) =>
  Object.keys(FALLBACK[country] || {}).map((name) => ({ name, apiName: name }));

export const fallbackCities = (country, province) =>
  FALLBACK[country]?.[province] || [];

export async function loadCountries() {
  const key = cacheKey("countries", "world");
  const cached = await readCache(key);
  if (cached) return cached;
  const data = await request("/countries/iso");
  if (!Array.isArray(data)) throw new Error("Country list unavailable");
  const countries = alphabetical(data.map((item) => item?.name));
  const home = homeCountry();
  const ordered = countries.includes(home)
    ? [home, ...countries.filter((name) => name !== home)]
    : countries;
  await writeCache(key, ordered);
  return ordered;
}

export async function loadProvinces(country) {
  if (country === "Zimbabwe") return fallbackProvinces(country);
  const key = cacheKey("provinces", country);
  const cached = await readCache(key);
  if (cached) return cached;
  const data = await request("/countries/states", { country });
  const states = Array.isArray(data) ? data : data?.states;
  if (!Array.isArray(states)) throw new Error("Province list unavailable");
  const provinces = states
    .map((item) => ({
      name: cleanProvinceName(item?.name, country),
      apiName: item?.name,
    }))
    .filter((item) => item.name && item.apiName)
    .sort((a, b) => a.name.localeCompare(b.name));
  await writeCache(key, provinces);
  return provinces;
}

export async function loadCities(country, provinceApiName) {
  if (country === "Zimbabwe") return fallbackCities(country, provinceApiName);
  const key = cacheKey("cities", country, provinceApiName);
  const cached = await readCache(key);
  if (cached) return cached;
  const data = await request("/countries/state/cities", {
    country,
    state: provinceApiName,
  });
  if (!Array.isArray(data)) throw new Error("City list unavailable");
  const cities = alphabetical(data);
  await writeCache(key, cities);
  return cities;
}

// ---- OpenStreetMap (free, no key). Data © OpenStreetMap contributors, ODbL. ----
// Runs on the phone; results are cached so each area is only fetched once.
const OVERPASS_SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const askOverpass = async (server, query) => {
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 9000) : null;
  try {
    const response = await fetch(server, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller?.signal,
    });
    if (!response.ok) throw new Error("Map data unavailable");
    const payload = await response.json();
    return Array.isArray(payload?.elements) ? payload.elements : [];
  } finally {
    if (timeout) clearTimeout(timeout);
  }
};
// These free servers are often busy, so try the next one before giving up.
const overpass = async (query) => {
  let problem;
  for (const server of OVERPASS_SERVERS) {
    try {
      return await askOverpass(server, query);
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
};
const pointOf = (element) =>
  element.lat != null
    ? { latitude: element.lat, longitude: element.lon }
    : element.center
      ? { latitude: element.center.lat, longitude: element.center.lon }
      : null;
const roundKey = (value) => Number(value).toFixed(2);

// Suburbs / neighbourhoods within ~15 km of a town centre.
export async function loadNearbySuburbs(coordinate) {
  if (!coordinate) return [];
  const key = cacheKey("suburbs", roundKey(coordinate.latitude), roundKey(coordinate.longitude));
  const cached = await readCache(key);
  if (cached) return cached;
  const { latitude, longitude } = coordinate;
  const elements = await overpass(
    `[out:json][timeout:20];node["place"~"^(suburb|neighbourhood|quarter|village)$"]["name"](around:15000,${latitude},${longitude});out body 400;`,
  );
  const seen = new Set();
  const suburbs = elements
    .map((element) => ({ name: element.tags?.name?.trim(), ...pointOf(element) }))
    .filter((item) => item.name && item.latitude != null && !seen.has(item.name) && seen.add(item.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (suburbs.length) await writeCache(key, suburbs);
  return suburbs;
}

// Football pitches, sports grounds and schools within ~6 km.
// Schools are listed so coaches can ask permission to use the field.
const haversineKm = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};
export async function loadNearbyPlayingPlaces(coordinate, radiusKm = 6) {
  if (!coordinate) return [];
  const key = cacheKey("pitches2", roundKey(coordinate.latitude), roundKey(coordinate.longitude), radiusKm);
  const cached = await readCache(key);
  if (cached) return cached;
  const { latitude, longitude } = coordinate;
  const r = Math.round(radiusKm * 1000);
  let elements;
  try {
    elements = await overpass(
    `[out:json][timeout:25];(` +
      `nwr["leisure"="pitch"]["sport"~"soccer|football|multi"](around:${r},${latitude},${longitude});` +
      `nwr["leisure"="sports_centre"]["sport"~"soccer|multi"](around:${r},${latitude},${longitude});` +
      `nwr["amenity"="school"](around:${r},${latitude},${longitude});` +
      `);out center tags 300;`,
    );
  } catch {
    // The search service knows most of the same pitches.
    return spotsForSport(await loadSpots(coordinate), "football", coordinate).map((place) => ({ ...place, kind: "Football pitch", surface: "" }));
  }
  const places = elements
    .map((element) => {
      const point = pointOf(element);
      if (!point) return null;
      const tags = element.tags || {};
      const kind =
        tags.amenity === "school"
          ? "School"
          : tags.leisure === "stadium"
            ? "Stadium"
            : tags.leisure === "sports_centre"
              ? "Sports ground"
              : "Football pitch";
      return {
        id: `${element.type}/${element.id}`,
        name: tags.name || kind,
        kind,
        surface: tags.surface || "",
        ...point,
        distanceKm: Math.round(haversineKm(coordinate, point) * 10) / 10,
      };
    })
    .filter(Boolean)
    .sort((a, b) =>
      a.kind === "School" && b.kind !== "School"
        ? 1
        : b.kind === "School" && a.kind !== "School"
          ? -1
          : a.distanceKm - b.distanceKm,
    )
    .slice(0, 60);
  if (places.length) await writeCache(key, places);
  return places;
}
