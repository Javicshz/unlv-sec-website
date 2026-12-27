// make-logo.mjs: draws every version of the SEC logo as SVG, then renders
// the PNG copies (logo.png, favicon.png, og-card.png) in your local Chrome.
//
//   node scripts/make-logo.mjs
//
// Design: the club's original logo, refreshed. "SEC" in Archivo Black with a
// knockout outline, sitting over two blocks (light blue on top, navy below,
// top-left corner cut like the site's boxes). Club name in Bebas Neue.
// Letters are converted to outlines, so the SVGs need no fonts installed.
// Change colours in K or sizes in lockup(), then re-run.
// Fonts: Archivo Black and Bebas Neue (SIL Open Font License) via @fontsource.

import opentype from "opentype.js";
import { decompress } from "wawoff2";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../public/images/", import.meta.url));
const PUB = fileURLToPath(new URL("../public/", import.meta.url));
const MODS = fileURLToPath(new URL("../node_modules/@fontsource/", import.meta.url));

// Brand colours (same values as src/styles/tokens.css).
const K = { navy: "#1c2669", blue: "#619cde", pale: "#dce9f8", white: "#ffffff" };

async function font(file) {
  const ttf = Buffer.from(await decompress(readFileSync(MODS + file)));
  return opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength));
}
const SEC_FONT = await font("archivo-black/files/archivo-black-latin-400-normal.woff2");
const TAG_FONT = await font("bebas-neue/files/bebas-neue-latin-400-normal.woff2");
const TAG = "SOFTWARE ENGINEERING CLUB";

// Text as outline path data. Returns the path data and its width.
function text(f, s, x, y, size, spacing = 0) {
  let d = "", cx = x;
  for (const ch of s) {
    const g = f.charToGlyph(ch);
    d += g.getPath(cx, y, size).toPathData(2);
    cx += (g.advanceWidth * size) / f.unitsPerEm + spacing;
  }
  return { d, w: cx - x - spacing };
}

// Gradients for the two blocks. ids are per-file so several logos can share a page.
const grads = (id, top, bottom) =>
  `<defs><linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${top[0]}"/><stop offset="1" stop-color="${top[1]}"/></linearGradient>` +
  `<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bottom[0]}"/><stop offset="1" stop-color="${bottom[1]}"/></linearGradient></defs>`;
const LIGHT = { top: ["#9ccaf4", "#4f8fd8"], bottom: ["#2d4a9a", "#151d55"] };
const DARK = { top: ["#9ccaf4", "#4f8fd8"], bottom: ["#4f8fd8", "#2d4a9a"] };

// The two blocks: x is their left edge, cap the letter height.
function blocks(id, x, base, cap, width, gap) {
  const mid = base - cap * 0.52, cut = cap * 0.16;
  return `<path d="M${x + cut},${base - cap}H${x + width}V${mid - gap}H${x}V${base - cap + cut}Z" fill="url(#${id}t)"/>` +
    `<path d="M${x},${mid + gap}H${x + width}V${base}H${x}Z" fill="url(#${id}b)"/>`;
}
// Letters with an outline in the background colour, so they "cut" into the blocks.
const knockout = (d, fill, outline, width) =>
  `<path d="${d}" fill="none" stroke="${outline}" stroke-width="${width}" stroke-linejoin="round"/><path d="${d}" fill="${fill}"/>`;

// The SEC lockup. x is the blocks' left edge.
function lockup(x, base, size, { id, letters, outline, colours }) {
  const cap = (SEC_FONT.charToGlyph("E").getBoundingBox().y2 * size) / SEC_FONT.unitsPerEm;
  const sWidth = (SEC_FONT.charToGlyph("S").advanceWidth * size) / SEC_FONT.unitsPerEm;
  const lx = x + cap * 0.62; // letters start here
  const t = text(SEC_FONT, "SEC", lx, base, size, size * 0.02);
  const svg = grads(id, colours.top, colours.bottom) +
    blocks(id, x, base, cap, cap * 0.62 + sWidth * 0.45, size * 0.013) +
    knockout(t.d, letters, outline, size * 0.09);
  return { svg, w: lx + t.w - x, cap };
}
// Club name stretched to an exact width.
function tagline(x, y, width, size, fill) {
  const bare = text(TAG_FONT, TAG, 0, 0, size).w;
  return `<path d="${text(TAG_FONT, TAG, x, y, size, (width - bare) / (TAG.length - 1)).d}" fill="${fill}"/>`;
}

const NOTE = "<!-- SEC logo. Made by scripts/make-logo.mjs; edit there, not here. -->";
const svg = (w, h, body, label = "UNLV Software Engineering Club") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" role="img" aria-label="${label}">${NOTE}${body}</svg>\n`;
const ON_LIGHT = { letters: K.navy, outline: K.white, colours: LIGHT };
const ON_DARK = { letters: K.white, outline: K.navy, colours: DARK };

// 1. Header logo: the lockup only (reads at 40 px tall).
{
  const L = lockup(8, 118, 150, { id: "h", ...ON_LIGHT });
  writeFileSync(OUT + "logo.svg", svg(L.w + 22, 132, L.svg));
}
// 2. Full logo with the club name, and 3. the white version for dark backgrounds.
for (const [file, id, opts, tagFill] of [["logo-full.svg", "f", ON_LIGHT, K.navy], ["logo-white.svg", "w", ON_DARK, K.white]]) {
  const L = lockup(8, 118, 150, { id, ...opts });
  writeFileSync(OUT + file, svg(L.w + 22, 190, L.svg + tagline(8, 178, L.w, 50, tagFill)));
}
// 4. Circle badge: the full logo centred on a white disc with a navy ring.
{
  const c = 160, size = 70;
  const x = c - lockup(0, 0, size, { id: "p", ...ON_LIGHT }).w / 2, base = c + 10;
  const L = lockup(x, base, size, { id: "c", ...ON_LIGHT });
  writeFileSync(OUT + "logo-circle.svg", svg(320, 320,
    `<circle cx="${c}" cy="${c}" r="154" fill="${K.white}" stroke="${K.navy}" stroke-width="10"/>` +
    `<circle cx="${c}" cy="${c}" r="138" fill="none" stroke="${K.blue}" stroke-width="3"/>` +
    L.svg + tagline(x, base + 36, L.w, 24, K.navy)));
}
// 5. Favicon: the S over its blocks.
{
  const size = 54, cap = (SEC_FONT.charToGlyph("E").getBoundingBox().y2 * size) / SEC_FONT.unitsPerEm;
  const x = 3, base = 32 + cap / 2, s = text(SEC_FONT, "S", x + cap * 0.62, base, size);
  writeFileSync(OUT + "favicon.svg", svg(64, 64,
    grads("i", LIGHT.top, LIGHT.bottom) + blocks("i", x, base, cap, cap * 0.62 + s.w * 0.45, 1.5) +
    knockout(s.d, K.navy, K.white, 4.5), "SEC"));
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
await png(1000, 340, `<img src="${uri("logo-full.svg")}" style="display:block;width:1000px">`, OUT + "logo.png");
await png(64, 64, `<img src="${uri("favicon.svg")}" style="display:block;width:64px">`, PUB + "favicon.png");
await png(1200, 630, `<div style="width:1200px;height:630px;background:#fff;position:relative;overflow:hidden;font-family:Arial,sans-serif">
  <div style="position:absolute;inset:60px;background:${K.pale};clip-path:polygon(110px 0,100% 0,100% calc(100% - 110px),calc(100% - 110px) 100%,0 100%,0 110px)"></div>
  <img src="${uri("logo-full.svg")}" style="position:absolute;left:150px;top:150px;width:640px">
  <div style="position:absolute;left:152px;top:440px;font-size:32px;font-weight:700;color:${K.navy}">UNLV · Workshops · Projects · RebelHacks</div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:24px;background:${K.navy}"></div></div>`, OUT + "og-card.png", false);
await browser.close();
console.log("Logo files written to public/images/ and public/favicon.png");
