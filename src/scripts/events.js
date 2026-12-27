// events.js: Events page behaviour.
// - List / Calendar switch
// - Type filter chips (apply to both views)
// - Month calendar drawn from the event data on the page
// - "Add to calendar" buttons download a .ics file
import { eventToIcs } from "../lib/ics.js";
import { fullDate } from "../lib/dates.js";

const root = document.querySelector("[data-events]");
const events = JSON.parse(document.getElementById("events-data")?.textContent || "[]");

if (root && events.length) {
  const list = root.querySelector("[data-list]");
  const month = root.querySelector("[data-month]");
  const grid = month.querySelector("[data-grid]");
  const title = month.querySelector("[data-title]");
  const prev = month.querySelector("[data-prev]");
  const next = month.querySelector("[data-next]");
  let filter = "All";

  // Months that have events; the calendar only pages between these.
  const months = [...new Set(events.map((e) => e.date.slice(0, 7)))].sort();
  const nowKey = new Date().toISOString().slice(0, 7);
  let mi = Math.max(0, months.findIndex((m) => m >= nowKey));
  if (months[mi] < nowKey) mi = months.length - 1;

  const visible = (e) => filter === "All" || e.type === filter;

  // ---------- Filter ----------
  root.querySelectorAll("[data-filter]").forEach((btn) =>
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      root.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      let shown = 0;
      list.querySelectorAll(".event").forEach((el) => {
        const on = filter === "All" || el.dataset.type === filter;
        el.hidden = !on;
        if (on) shown++;
      });
      list.querySelector("[data-empty]").hidden = shown > 0;
      drawMonth();
    }),
  );

  // ---------- View switch ----------
  root.querySelectorAll("[data-view]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      root.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      list.hidden = view !== "list";
      month.hidden = view !== "month";
      if (view === "month") drawMonth();
    }),
  );

  // ---------- Month calendar ----------
  function drawMonth() {
    const [y, m] = months[mi].split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const days = new Date(y, m, 0).getDate();
    title.textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    prev.disabled = mi === 0;
    next.disabled = mi === months.length - 1;

    const cells = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => {
      const el = document.createElement("div");
      el.className = "dow";
      el.textContent = d;
      return el;
    });
    for (let i = 0; i < first.getDay(); i++) cells.push(Object.assign(document.createElement("div"), { className: "cell out" }));

    const todayKey = new Date().toISOString().slice(0, 10);
    for (let d = 1; d <= days; d++) {
      const key = `${months[mi]}-${String(d).padStart(2, "0")}`;
      const cell = document.createElement("div");
      cell.className = "cell" + (key === todayKey ? " today" : "");
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = d;
      cell.append(n);
      // An event shows on every day from its start to its end.
      for (const e of events.filter((e) => visible(e) && e.date <= key && (e.end || e.date) >= key)) {
        const a = document.createElement("a");
        a.href = `#${e.id}`;
        a.dataset.type = e.type;
        a.textContent = e.title;
        a.title = `${e.title}, ${e.time}`;
        a.setAttribute("aria-label", `${e.title}, ${e.type}, ${fullDate(key)}, ${e.time}`);
        // Jump back to the list and highlight the event.
        a.addEventListener("click", (ev) => {
          ev.preventDefault();
          root.querySelector('[data-view="list"]').click();
          highlight(e.id);
        });
        cell.append(a);
      }
      cells.push(cell);
    }
    grid.replaceChildren(...cells);
  }
  prev.addEventListener("click", () => { if (mi > 0) { mi--; drawMonth(); } });
  next.addEventListener("click", () => { if (mi < months.length - 1) { mi++; drawMonth(); } });

  // ---------- Highlight an event (from the calendar or a #link) ----------
  function highlight(id) {
    const el = document.getElementById(id);
    if (!el) return;
    list.querySelectorAll(".sel").forEach((x) => x.classList.remove("sel"));
    el.hidden = false;
    el.classList.add("sel");
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
  }
  // Only known event ids are used; a broken #link is ignored.
  const fromHash = () => {
    let id = "";
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (events.some((e) => e.id === id)) highlight(id);
  };
  fromHash();
  addEventListener("hashchange", fromHash);

  // ---------- Add to calendar ----------
  root.querySelectorAll("[data-ics]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const e = events.find((x) => x.id === btn.dataset.ics);
      const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UNLV SEC//Events//EN", eventToIcs(e, location.origin), "END:VCALENDAR"].join("\r\n");
      const url = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `${e.id}.ics` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }),
  );
}
