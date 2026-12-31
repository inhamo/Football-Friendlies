// A game as a calendar file, with an alarm before it. Everything is in the link.
const safe = (value, max) => String(value || "").replace(/[\u0000-\u001f]/g, " ").slice(0, max).replace(/([\\;,])/g, "\\$1");
const stamp = (at) => new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, "");
export function onRequest({ request }) {
  const ask = new URL(request.url).searchParams;
  const start = Number(ask.get("start"));
  const before = Math.min(1440, Math.max(5, Number(ask.get("before")) || 15));
  if (request.method !== "GET" || !(start > 1.7e12 && start < 4e12)) return new Response("Not found", { status: 404 });
  const title = safe(ask.get("title") || "Game", 80);
  const file = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Grassroots//Games//EN", "BEGIN:VEVENT", `UID:${safe(ask.get("id") || start, 60)}@grassroots`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + 90 * 60e3)}`, `SUMMARY:${title}`, `LOCATION:${safe(ask.get("place"), 80)}`, "BEGIN:VALARM", `TRIGGER:-PT${before}M`, "ACTION:DISPLAY", `DESCRIPTION:${title}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  return new Response(file, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'inline; filename="game.ics"', "x-content-type-options": "nosniff", "cache-control": "no-store" } });
}
