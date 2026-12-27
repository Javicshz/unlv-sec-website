// make-logo.mjs: draws every version of the SEC logo as SVG, then renders
// the PNG copies (logo.png, favicon.png, og-card.png) in your local Chrome.
//
//   node scripts/make-logo.mjs
//
// Design ("Signal"): SEC set in Orbitron Black, with three streams that
// come out of the C and fan to the right, and the club name in Michroma.
// Letters are converted to outlines, so the SVGs need no fonts installed.
// Change colours in K, the stream curves in streams(), then re-run.
// Fonts: Orbitron and Michroma (SIL Open Font License) via @fontsource.

import opentype from "opentype.js";
import { decompress } from "wawoff2";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../public/images/", import.meta.url));
const PUB = fileURLToPath(new URL("../public/", import.meta.url));
const MODS = fileURLToPath(new URL("../node_modules/@fontsource/", import.meta.url));

// Brand colours (same values as src/styles/tokens.css).
const K = { navy: "#1c2669", ink: "#10163a", blue: "#619cde", fold: "#235296", silver: "#a3b4c6", pale: "#dce9f8", white: "#ffffff" };

async function font(file) {
  const ttf = Buffer.from(await decompress(readFileSync(MODS + file)));
  return opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength));
}
const ORB = await font("orbitron/files/orbitron-latin-900-normal.woff2");
const MIC = await font("michroma/files/michroma-latin-400-normal.woff2");

// Text as an outline path. Returns the path and its width.
function word(f, text, x, y, size, fill, spacing = 0) {
  let d = "", cx = x;
  for (const ch of text) {
    const g = f.charToGlyph(ch);
    d += g.getPath(cx, y, size).toPathData(2);
    cx += (g.advanceWidth * size) / f.unitsPerEm + spacing;
  }
  return { svg: `<path d="${d}" fill="${fill}"/>`, w: cx - x - spacing };
}

// A tapered stream along a cubic Bézier: thin at both ends, widest in
// the middle. Built by offsetting points along the curve's normal.
function stream(p, width, fill) {
  const at = (t, i) => { const u = 1 - t; return u*u*u*p[0][i] + 3*u*u*t*p[1][i] + 3*u*t*t*p[2][i] + t*t*t*p[3][i]; };
  const dt = (t, i) => { const u = 1 - t; return 3*u*u*(p[1][i]-p[0][i]) + 6*u*t*(p[2][i]-p[1][i]) + 3*t*t*(p[3][i]-p[2][i]); };
  const L = [], R = [];
  for (let k = 0; k <= 64; k++) {
    const t = k / 64, dx = dt(t, 0), dy = dt(t, 1), m = Math.hypot(dx, dy) || 1;
    const h = (width / 2) * Math.pow(Math.sin(Math.PI * (0.08 + t * 0.92)), 0.85);
    L.push([at(t, 0) - (dy / m) * h, at(t, 1) + (dx / m) * h]);
    R.push([at(t, 0) + (dy / m) * h, at(t, 1) - (dx / m) * h]);
  }
  const pts = [...L, ...R.reverse()].map(([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`);
  return `<path d="M${pts.join("L")}Z" fill="${fill}"/>`;
}
// Three streams starting inside the C (x0) between cap top and baseline.
function streams(x0, top, base, len, colours) {
  const s = base - top, mid = (top + base) / 2, w = s * 0.16;
  return [
    [[x0, mid - s*.12], [x0 + len*.35, mid - s*.12], [x0 + len*.5, top - s*.02], [x0 + len*.95, top - s*.08]],
    [[x0, mid], [x0 + len*.4, mid - s*.06], [x0 + len*.65, mid + s*.05], [x0 + len*1.05, mid]],
    [[x0, mid + s*.12], [x0 + len*.35, mid + s*.12], [x0 + len*.5, base + s*.02], [x0 + len*.9, base + s*.08]],
  ].map((p, i) => stream(p, w, colours[i])).join("");
}
const ON_LIGHT = [K.fold, K.blue, K.silver];
const ON_DARK = [K.blue, K.pale, K.silver];

// The SEC letters plus streams at a given position and size.
function mark(x, base, size, letterFill, colours) {
  const top = base - (ORB.charToGlyph("S").getBoundingBox().y2 * size) / ORB.unitsPerEm;
  const sec = word(ORB, "SEC", x, base, size, letterFill, size * 0.05);
  const cWidth = (ORB.charToGlyph("C").advanceWidth * size) / ORB.unitsPerEm;
  const x0 = x + sec.w - cWidth * 0.62 - size * 0.15;
  const len = size * 2.07;
  // Streams go first so the letters sit on top of them.
  return { svg: streams(x0, top, base, len, colours) + sec.svg, w: x0 + len * 1.05 - x, top };
}

const NOTE = "<!-- SEC logo. Made by scripts/make-logo.mjs; edit there, not here. -->";
const svg = (w, h, body, label = "UNLV Software Engineering Club") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" role="img" aria-label="${label}">${NOTE}${body}</svg>\n`;

// 1. Header logo: letters and streams only (reads at 40 px tall).
{
  const m = mark(0, 86, 120, K.navy, ON_LIGHT);
  writeFileSync(OUT + "logo.svg", svg(m.w + 4, 98, m.svg));
}
// 2. Full logo with the club name, and 3. the same in white for dark backgrounds.
for (const [file, fill, tagFill, cols] of [["logo-full.svg", K.navy, K.navy, ON_LIGHT], ["logo-white.svg", K.white, K.pale, ON_DARK]]) {
  const m = mark(2, 96, 120, fill, cols);
  // Spread the name so it runs the full width of the mark.
  const TAG = "SOFTWARE ENGINEERING CLUB", bare = word(MIC, TAG, 0, 0, 17.4, tagFill).w;
  const tag = word(MIC, TAG, 4, 140, 17.4, tagFill, (m.w - 6 - bare) / (TAG.length - 1));
  writeFileSync(OUT + file, svg(Math.max(m.w, tag.w) + 8, 150, m.svg + tag.svg));
}
// 4. Circle badge: club name around the ring, mark in the middle.
{
  const c = 160, R = 150, size = 62;
  const sec = word(ORB, "SEC", 0, 0, size, K.white, size * 0.05);
  const m = mark(c - (sec.w + size * 0.95) / 2, c + 22, size, K.white, ON_DARK);
  // Glyphs placed by arc length so the spacing stays even round the curve.
  const ring = (text, r, centreDeg, sz, fill, bottom, spacing) => {
    const gs = [...text].map((ch) => { const g = MIC.charToGlyph(ch); return { g, w: (g.advanceWidth * sz) / MIC.unitsPerEm }; });
    const total = gs.reduce((a, q) => a + q.w + spacing, -spacing);
    let acc = -total / 2, out = "";
    for (const { g, w } of gs) {
      const ang = (centreDeg * Math.PI) / 180 + ((bottom ? -1 : 1) * (acc + w / 2)) / r;
      const rot = (ang * 180) / Math.PI + (bottom ? -90 : 90);
      out += `<path transform="translate(${(c + r * Math.cos(ang)).toFixed(2)} ${(c + r * Math.sin(ang)).toFixed(2)}) rotate(${rot.toFixed(2)})" d="${g.getPath(-w / 2, bottom ? sz * 0.72 : 0, sz).toPathData(2)}"/>`;
      acc += w + spacing;
    }
    return `<g fill="${fill}">${out}</g>`;
  };
  writeFileSync(OUT + "logo-circle.svg", svg(320, 320,
    `<circle cx="${c}" cy="${c}" r="${R}" fill="${K.navy}"/>` +
    `<circle cx="${c}" cy="${c}" r="${R - 4}" fill="none" stroke="${K.blue}" stroke-width="2"/>` +
    `<circle cx="${c}" cy="${c}" r="${R - 36}" fill="none" stroke="${K.blue}" stroke-width="2"/>` +
    ring("SOFTWARE ENGINEERING", R - 21, -90, 14, K.white, false, 2.5) +
    ring("CLUB  ·  UNLV", R - 21, 90, 14, K.blue, true, 3.5) + m.svg));
}
// 5. Favicon: a white S with one stream on a navy cut-corner tile.
{
  const s = word(ORB, "S", 13, 45, 40, K.white);
  writeFileSync(OUT + "favicon.svg", svg(64, 64,
    `<path d="M14,0H64V50L50,64H0V14Z" fill="${K.navy}"/>` + s.svg +
    stream([[34, 40], [44, 40], [50, 34], [60, 33]], 6, K.blue), "SEC"));
}

// PNG copies for places that need a bitmap (search engines, social cards, CMS).
const { chromium } = await import("playwright-core");
const uri = (f) => "data:image/svg+xml;base64," + readFileSync(OUT + f).toString("base64");
const browser = await chromium.launch({ channel: "chrome" });
async function png(w, h, html, out, transparent = true) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<body style="margin:0">${html}</body>`);
  await page.screenshot({ path: out, omitBackground: transparent });
  await page.close();
}
await png(1000, 300, `<img src="${uri("logo-full.svg")}" style="display:block;width:1000px">`, OUT + "logo.png");
await png(64, 64, `<img src="${uri("favicon.svg")}" style="display:block;width:64px">`, PUB + "favicon.png");
await png(1200, 630, `<div style="width:1200px;height:630px;background:#fff;position:relative;overflow:hidden;font-family:Arial,sans-serif">
  <div style="position:absolute;inset:60px;background:${K.pale};clip-path:polygon(110px 0,100% 0,100% calc(100% - 110px),calc(100% - 110px) 100%,0 100%,0 110px)"></div>
  <img src="${uri("logo-full.svg")}" style="position:absolute;left:150px;top:160px;width:720px">
  <div style="position:absolute;left:152px;top:430px;font-size:32px;font-weight:700;color:${K.navy}">UNLV · Workshops · Projects · RebelHacks</div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:24px;background:${K.navy}"></div></div>`, OUT + "og-card.png", false);
await browser.close();
console.log("Logo files written to public/images/ and public/favicon.png");
