// qa/check.mjs: automatic tester and bug finder for the built site.
//
//   npm run qa              build first (npm run build), then check every page
//   npm run qa -- --external   also check that outside links still work
//
// It opens every page in your installed Google Chrome at two sizes:
//   desktop 1920 x 1080 (most visitors) and phone 390 x 844
// and reports:
//   - JavaScript errors and console errors
//   - broken images, files or internal links (404s)
//   - images without alt text
//   - content wider than the screen (sideways scrolling)
//   - a footer taller than the design allows (flat footer rule)
//   - interaction checks: phone menu, search, calendar view, project dialog
// Full-page screenshots go to qa/out/<size>/ so you can eyeball every page.
// Exit code 1 means something needs fixing.

import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { readdirSync, statSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative, extname, normalize } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const PORT = 4399;
const BASE = `http://localhost:${PORT}`;
const EXTERNAL = process.argv.includes("--external");
const SIZES = [
  { name: "desktop-1920", width: 1920, height: 1080, footerMax: 130 },
  { name: "phone-390", width: 390, height: 844, footerMax: 210, mobile: true },
];

// Every built page = every index.html in dist/ (plus 404.html).
function pages(dir = DIST) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (f !== "_astro" && f !== "admin") out.push(...pages(p)); }
    else if (f === "index.html") out.push("/" + relative(DIST, dir).replace(/\\/g, "/") + (dir === DIST ? "" : "/"));
  }
  return out.map((p) => p.replace(/^\/\/$/, "/"));
}

const problems = [];
const report = (where, msg) => { problems.push(`${where}: ${msg}`); console.log(`  ✗ ${msg}`); };

// Serve dist/ like a static host would: folder/index.html, 404.html for misses.
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".ics": "text/calendar", ".xml": "application/xml", ".txt": "text/plain", ".yml": "text/yaml" };
const server = createServer((req, res) => {
  let file = join(DIST, normalize(decodeURIComponent(new URL(req.url, BASE).pathname)).replace(/^(\.\.[\/\\])+/, ""));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  const found = existsSync(file);
  res.writeHead(found ? 200 : 404, { "Content-Type": TYPES[extname(found ? file : ".html")] || "application/octet-stream" });
  res.end(readFileSync(found ? file : join(DIST, "404.html")));
}).listen(PORT);
const stop = () => server.close();

const browser = await chromium.launch({ channel: "chrome", headless: true });
const links = new Set();

for (const size of SIZES) {
  console.log(`\n== ${size.name} ==`);
  mkdirSync(join(ROOT, "qa/out", size.name), { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: !!size.mobile, hasTouch: !!size.mobile });

  for (const path of pages()) {
    const where = `${size.name} ${path}`;
    console.log(path);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => report(where, `JS error: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") report(where, `console error: ${m.text()}`); });
    page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400 && !r.url().endsWith("/404/")) report(where, `${r.status()} ${r.url().replace(BASE, "")}`); });
    await page.goto(BASE + path, { waitUntil: "networkidle" });

    const facts = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      // Elements that stick out past the right edge cause sideways scrolling.
      const wide = [...document.querySelectorAll("body *")]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1 && getComputedStyle(el).position !== "fixed"; })
        .filter((el) => !el.closest(".rb, .sr-only, .hp, .site-header"))
        .slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")} (right ${Math.round(el.getBoundingClientRect().right)}px)`);
      return {
        overflow: document.documentElement.scrollWidth > vw + 1,
        wide,
        noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.src),
        broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
        footer: document.querySelector(".site-footer")?.getBoundingClientRect().height ?? 0,
        h1: document.querySelectorAll("h1").length,
        links: [...document.querySelectorAll("a[href]")].map((a) => a.href),
      };
    });
    if (facts.overflow) report(where, `page scrolls sideways; widest: ${facts.wide.join(", ") || "unknown"}`);
    facts.noAlt.forEach((s) => report(where, `image missing alt: ${s}`));
    facts.broken.forEach((s) => report(where, `image failed to load: ${s}`));
    if (facts.footer > size.footerMax) report(where, `footer is ${Math.round(facts.footer)}px tall (max ${size.footerMax})`);
    if (facts.h1 !== 1) report(where, `page has ${facts.h1} <h1> headings (should be 1)`);
    facts.links.forEach((l) => links.add(l.split("#")[0]));

    await page.screenshot({ path: join(ROOT, "qa/out", size.name, (path.replace(/\//g, "_") || "_") + ".png"), fullPage: true });
    await page.close();
  }

  // ---------- Interaction checks ----------
  const page = await ctx.newPage();
  page.on("pageerror", (e) => report(`${size.name} interaction`, `JS error: ${e.message}`));
  await page.goto(`${BASE}/events/`, { waitUntil: "networkidle" });
  await page.click('[data-view="month"]');
  if (!(await page.isVisible("[data-month] .cell"))) report(`${size.name} /events/`, "calendar view did not draw");
  await page.click('[data-filter="Workshop"]');
  await page.click('[data-view="list"]');
  const shown = await page.$$eval(".event:not([hidden])", (els) => els.map((e) => e.dataset.type));
  if (!shown.length || shown.some((t) => t !== "Workshop")) report(`${size.name} /events/`, "Workshop filter shows other types");

  await page.goto(`${BASE}/projects/`, { waitUntil: "networkidle" });
  const detail = page.locator(".project button").first();
  if (await detail.count()) {
    await detail.click();
    if (!(await page.isVisible("dialog[open]"))) report(`${size.name} /projects/`, "details dialog did not open");
    await page.keyboard.press("Escape");
  }

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  if (size.mobile) {
    await page.click("[data-menu-toggle]");
    if (!(await page.isVisible("#site-nav a"))) report(`${size.name} /`, "phone menu did not open");
  }
  await page.fill("#site-search", "rebelhacks");
  await page.waitForTimeout(300);
  if (!(await page.locator("#search-results a").count())) report(`${size.name} /`, "search found nothing for 'rebelhacks'");
  await page.close();
  await ctx.close();
}

// ---------- Links ----------
console.log(`\n== links (${links.size}) ==`);
for (const url of links) {
  const internal = url.startsWith(BASE);
  if (!internal && !EXTERNAL) continue;
  if (!/^https?:/.test(url)) continue;
  try {
    const res = await fetch(url, { method: internal ? "GET" : "HEAD", redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (link check)" }, signal: AbortSignal.timeout(15000) });
    // Some sites refuse HEAD or bots (403/405/429); only flag clear failures.
    if (res.status === 404 || res.status === 410 || (internal && !res.ok)) report("links", `${res.status} ${url.replace(BASE, "")}`);
  } catch (e) {
    if (internal) report("links", `unreachable ${url}`); else console.log(`  ? could not check ${url} (${e.name})`);
  }
}

await browser.close();
stop();
console.log(problems.length ? `\n${problems.length} problem(s) found. Screenshots: qa/out/` : "\nNo problems found. Screenshots: qa/out/");
process.exit(problems.length ? 1 : 0);
