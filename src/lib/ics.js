// ics.js: turns events from src/content/events/ into calendar (.ics) text.
// Used at build time for /events.ics (subscribe in Google or Apple
// Calendar) and in the browser for each "Add to calendar" button.

// Escape text per RFC 5545 so commas, semicolons and new lines are safe.
const esc = (s = "") => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// "2027-02-03" + "18:00" -> "20270203T180000" (floating local time with TZID)
const stamp = (day, time = "00:00") => `${day.replace(/-/g, "")}T${time.replace(":", "")}00`;

export function eventToIcs(e, siteUrl = "") {
  return [
    "BEGIN:VEVENT",
    `UID:${e.id}@unlvsec`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=America/Los_Angeles:${stamp(e.date, e.start)}`,
    `DTEND;TZID=America/Los_Angeles:${stamp(e.end || e.date, e.finish || e.start)}`,
    `SUMMARY:${esc(e.title)}`,
    `LOCATION:${esc(e.place)}`,
    `DESCRIPTION:${esc(e.blurb)}`,
    siteUrl ? `URL:${siteUrl}/events/#${e.id}` : "",
    "END:VEVENT",
  ].filter(Boolean).join("\r\n");
}

export function calendar(events, siteUrl = "") {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UNLV SEC//Events//EN", "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:UNLV Software Engineering Club", "X-WR-TIMEZONE:America/Los_Angeles",
    ...events.map((e) => eventToIcs(e, siteUrl)),
    "END:VCALENDAR",
  ].join("\r\n");
}
