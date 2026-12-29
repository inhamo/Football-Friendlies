// A game invite lives entirely in its link, so it needs no account and no
// database. Only the sport, time, place and number of players are in it.
import { SPORT_KEYS } from "./sports";

const SITE = "https://alone-grassroots.pages.dev";
const text = (value, max) => String(value || "").replace(/[\u0000-\u001f~]/g, " ").trim().slice(0, max);

export function gameLink(game, origin = SITE) {
  const point = Number.isFinite(game.latitude) ? `${game.latitude.toFixed(5)},${game.longitude.toFixed(5)}` : "";
  const parts = [game.sport, game.date, game.time, text(game.place, 80), text(game.area, 80), point, game.players || ""];
  return `${origin}/?g=${encodeURIComponent(parts.join("~"))}`;
}

export function gameFromUrl(url) {
  try {
    const raw = new URL(url).searchParams.get("g");
    if (!raw || raw.length > 400) return null;
    const [sport, date, time, place, area, point, players] = raw.split("~");
    if (!SPORT_KEYS.includes(sport) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
    if (!text(place, 80) || Number.isNaN(new Date(`${date}T${time}:00`).getTime())) return null;
    const [latitude, longitude] = (point || "").split(",").map(Number);
    const pinned = point && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
    return {
      sport, date, time,
      place: text(place, 80),
      area: text(area, 80),
      players: Math.min(99, Math.max(0, parseInt(players, 10) || 0)),
      ...(pinned ? { latitude, longitude } : {}),
    };
  } catch {
    return null;
  }
}

const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function dayLabel(key, short = false) {
  const date = new Date(`${key}T12:00:00`);
  const gap = Math.round((date - new Date(`${dayKey(new Date())}T12:00:00`)) / 864e5);
  if (gap === 0) return "Today";
  if (gap === 1) return "Tomorrow";
  const name = DAYS[date.getDay()];
  return `${short ? name.slice(0, 3) : name} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
export const nextDays = (count) =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + i);
    return dayKey(date);
  });
export const isPast = (game) => new Date(`${game.date}T${game.time}:00`).getTime() + 2 * 36e5 < Date.now();
// "Today" would be wrong once a message is read tomorrow, so messages use the date.
export function dateForMessage(key) {
  const date = new Date(`${key}T12:00:00`);
  return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
export function calendarLink(game, label) {
  const start = new Date(`${game.date}T${game.time}:00`);
  const stamp = (d) => `${dayKey(d).replace(/-/g, "")}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const q = { action: "TEMPLATE", text: `${label} at ${game.place}`, dates: `${stamp(start)}/${stamp(new Date(start.getTime() + 2 * 36e5))}`, location: [game.place, game.area].filter(Boolean).join(", ") };
  return `https://calendar.google.com/calendar/render?${Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}
