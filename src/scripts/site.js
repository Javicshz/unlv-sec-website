// site.js: behaviour shared by every page.
// 1. Phone menu button (opens and closes the menu).
// 2. Header search: loads /search.json the first time you type, then
//    shows matching pages, events, people and resources as you type.

// ---------- 1. Phone menu ----------
const header = document.querySelector("[data-header]");
const toggle = document.querySelector("[data-menu-toggle]");
toggle?.addEventListener("click", () => {
  const open = header.classList.toggle("menu-open");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
});
// Close the menu with Escape.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && header?.classList.contains("menu-open")) toggle.click();
});

// ---------- 2. Search ----------
const form = document.querySelector("[data-search]");
const input = form?.querySelector("input");
const box = form?.querySelector(".results");
let index = null;   // loaded once, on first use
let active = -1;    // highlighted result for arrow keys

async function loadIndex() {
  if (!index) {
    const res = await fetch("/search.json");
    index = res.ok ? await res.json() : [];
  }
  return index;
}

// Build a result link with DOM methods (never innerHTML), so text from
// the index can never inject markup.
function resultLink(item) {
  const a = document.createElement("a");
  a.href = item.url;
  a.setAttribute("role", "option");
  const b = document.createElement("b");
  const kind = document.createElement("small");
  kind.textContent = item.kind;
  b.append(kind, item.title);
  const span = document.createElement("span");
  span.textContent = item.text || "";
  a.append(b, span);
  return a;
}

export function searchItems(items, q) {
  // Every word typed must appear somewhere in the title, text or tags.
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((it) => {
    const hay = `${it.title} ${it.text} ${it.tags || ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

async function update() {
  const q = input.value.trim();
  if (q.length < 2) { form.classList.remove("open"); return; }
  const hits = searchItems(await loadIndex(), q).slice(0, 8);
  box.replaceChildren(...(hits.length ? hits.map(resultLink) : [Object.assign(document.createElement("p"), { textContent: "No matches. Try another word." })]));
  active = -1;
  form.classList.add("open");
}

if (form) {
  input.addEventListener("input", update);
  input.addEventListener("focus", () => { loadIndex(); if (input.value.trim().length >= 2) update(); });
  input.addEventListener("keydown", (e) => {
    const items = [...box.querySelectorAll("a")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!items.length) return;
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle("active", i === active));
    } else if (e.key === "Enter" && active >= 0 && items[active]) {
      e.preventDefault();
      location.href = items[active].href;
    } else if (e.key === "Escape") {
      form.classList.remove("open");
    }
  });
  // Submitting goes to the first result instead of a results page.
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    const first = searchItems(await loadIndex(), q)[0];
    if (first) location.href = first.url; else update();
  });
  document.addEventListener("click", (e) => { if (!form.contains(e.target)) form.classList.remove("open"); });
}
