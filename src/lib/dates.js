// dates.js: small date helpers used by pages at build time and in the browser.
// Dates in the data files are "YYYY-MM-DD" strings. They are read as local
// calendar days (no time zone shifts), which is what a club calendar wants.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "2027-02-03" -> Date at local midnight */
export const parseDay = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
/** "2027-02-03" -> { mon: "Feb", day: "03" } for date blocks */
export const dateBlock = (s) => { const d = parseDay(s); return { mon: MONTHS[d.getMonth()], day: String(d.getDate()).padStart(2, "0") }; };
/** "2027-02-03" -> "Wednesday, February 3" */
export const longDate = (s) => parseDay(s).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
export { MONTHS, DAYS };

/** Events that have not ended yet, soonest first. `today` is "YYYY-MM-DD". */
export const upcoming = (events, today) =>
  [...events].filter((e) => (e.end || e.date) >= today).sort((a, b) => a.date.localeCompare(b.date));
/** "December 2026" */
export const monthYear = (s) => parseDay(s).toLocaleDateString("en-US", { month: "long", year: "numeric" });
/** "September 3, 2026" */
export const fullDate = (s) => parseDay(s).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
