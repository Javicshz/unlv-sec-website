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
// Fonts: Archivo Black and Bebas Neue,
// all SIL Open Font License, via @fontsource.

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
function blocks(id, x, base, cap, width, gap, cut = cap * 0.16) {
  const mid = base - cap * 0.52;
  return `<path d="M${x + cut},${base - cap}H${x + width}V${mid - gap}H${x}V${base - cap + cut}Z" fill="url(#${id}t)"/>` +
    `<path d="M${x},${mid + gap}H${x + width}V${base}H${x}Z" fill="url(#${id}b)"/>`;
}
// Letters with an outline in the background colour, so they "cut" into the blocks.
const knockout = (d, fill, outline, width) =>
  `<path d="${d}" fill="none" stroke="${outline}" stroke-width="${width}" stroke-linejoin="round"/><path d="${d}" fill="${fill}"/>`;

// The SEC lockup. x is the blocks' left edge.
function lockup(x, base, size, { id, letters, outline, colours, cut }) {
  const cap = (SEC_FONT.charToGlyph("E").getBoundingBox().y2 * size) / SEC_FONT.unitsPerEm;
  const sWidth = (SEC_FONT.charToGlyph("S").advanceWidth * size) / SEC_FONT.unitsPerEm;
  const lx = x + cap * 0.62; // letters start here
  const t = text(SEC_FONT, "SEC", lx, base, size, size * 0.02);
  const svg = grads(id, colours.top, colours.bottom) +
    blocks(id, x, base, cap, cap * 0.62 + sWidth * 0.45, size * 0.013, cut) +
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
// 4. Circle badges: a disc with the site's two cut corners, two offset
// layers behind it and a ribbon on the top-left cut, with the full logo inside.
//   logo-circle.svg          navy disc, light-blue layers and ribbon (main)
//   logo-circle-dark-bg.svg  white disc for dark backgrounds
{
  const c = 160, R = 150, CUT = 118; // CUT: distance from the centre to each cut edge
  const M = 6;                       // margin between the logo and the disc edges
  const P = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("L");
  const s = CUT * Math.SQRT2;        // a cut edge is the line x + y = 2c -/+ s
  const shape = `<path d="M${P([[2 * c - s, 0], [330, 0], [330, s], [s, 330], [0, 330], [0, 2 * c - s]])}Z"/>`;
  const disc = (id, fill, d = 0, stroke = "") =>
    `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})" transform="translate(${d} ${d})">` +
    `<circle cx="${c}" cy="${c}" r="${stroke ? R - 1.5 : R}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="3"` : ""}/></g>`;
  // Ribbon: a band just outside the top-left cut, trimmed to the disc's curve.
  const ribbon = (id, fill) => {
    const o = (a) => a / Math.SQRT2;
    return `<clipPath id="${id}"><circle cx="${c}" cy="${c}" r="${R}"/></clipPath>` +
      `<path clip-path="url(#${id})" d="M${P([[2 * c - s - o(4) * 2, -10], [-10, 2 * c - s - o(4) * 2], [-10, 2 * c - s - o(15) * 2], [2 * c - s - o(15) * 2, -10]])}Z" fill="${fill}"/>`;
  };
  // Largest logo that keeps every corner M inside the circle and both cuts.
  // The blocks' own corner cut is set to run parallel to the disc's cut.
  function fit(opts, id) {
    const ts = 0.23; // club name size, as a share of the SEC size
    for (let size = 110; size > 40; size -= 1) {
      const L0 = lockup(0, 0, size, { id, ...opts });
      const tagH = size * ts + size * 0.09, h = L0.cap + tagH;
      const x = c - L0.w / 2, top = c - h / 2, base = top + L0.cap, bottom = top + h;
      const inCircle = (px, py) => Math.hypot(px - c, py - c) <= R - M;
      const limit = s - M * Math.SQRT2; // |(x - c) + (y - c)| must stay under this
      const blockCut = (2 * c - limit) - (x + top); // chamfer that lands on the inner cut line
      if (blockCut > L0.cap * 0.7) continue;
      if (![[x, bottom], [x + L0.w, top], [x + L0.w, bottom], [x, top + Math.max(blockCut, 0)]].every(([px, py]) => inCircle(px, py))) continue;
      if ((x + L0.w - c) + (bottom - c) > limit) continue;
      const cut = Math.max(blockCut, L0.cap * 0.16);
      const L = lockup(x, base, size, { id, ...opts, cut });
      return L.svg + tagline(x, bottom - size * 0.04, L.w, size * ts, opts.tag);
    }
    throw new Error("logo does not fit the badge");
  }
  const face = `<defs><linearGradient id="nv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25327d"/><stop offset="1" stop-color="#18205c"/></linearGradient></defs>`;
  writeFileSync(OUT + "logo-circle.svg", svg(330, 330, face +
    disc("m1", K.blue, 12) + disc("m2", "#9ccaf4", 6) + disc("m3", "url(#nv)") + ribbon("m4", K.blue) +
    fit({ letters: K.white, outline: "#1f2b72", colours: DARK, tag: K.white }, "mc")));
  writeFileSync(OUT + "logo-circle-dark-bg.svg", svg(330, 330,
    disc("w1", K.blue, 12) + disc("w2", "#9ccaf4", 6) + disc("w3", K.white, 0, K.navy) + ribbon("w4", K.blue) +
    fit({ ...ON_LIGHT, tag: K.navy }, "wc")));
}
// 5. Favicon: the S over its blocks.
{
  const size = 54, cap = (SEC_FONT.charToGlyph("E").getBoundingBox().y2 * size) / SEC_FONT.unitsPerEm;
  const x = 3, base = 32 + cap / 2, s = text(SEC_FONT, "S", x + cap * 0.62, base, size);
  writeFileSync(OUT + "favicon.svg", svg(64, 64,
    grads("i", LIGHT.top, LIGHT.bottom) + blocks("i", x, base, cap, cap * 0.62 + s.w * 0.45, 1.5) +
    knockout(s.d, K.navy, K.white, 4.5), "SEC"));
}

// 6. Rebel REPO (Real Experience, Projects & Opportunities): built like the
// SEC logo. A tile with the git branch from the first Rebel REPO logo, split
// into two blocks (scarlet over navy), sits behind the R the way the SEC blocks
// sit behind the S. REBEL in scarlet, REPO in navy, same font as SEC.
//   rebel-repo.svg       main logo: stacked, "by the Software Engineering Club"
//   rebel-repo-sec.svg   SEC logo + stacked (business outreach, sponsors)
//   rebel-repo-wide.svg  SEC logo + one line (email signatures, banners)
//   rebel-repo-icon.svg  the tile alone (favicon, avatar, stickers)
// Each has a -white version for dark backgrounds (not the icon).
{
  const RED = ["#e5483f", "#c01414"], BRIGHT = "#ff4d4d";
  const C = (dark) => ({ red: dark ? BRIGHT : "#b10202", blue: dark ? K.white : K.navy, bg: dark ? K.navy : K.white, sub: dark ? "#c9d6f2" : K.navy });
  const defs = (id) => `<defs><linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${RED[0]}"/><stop offset="1" stop-color="${RED[1]}"/></linearGradient>` +
    `<linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ccaf4"/><stop offset="1" stop-color="#4f8fd8"/></linearGradient></defs>`;
  // The tile: w wide, h tall, top-left corner cut, split a little above the middle.
  // On dark backgrounds the navy block turns light blue so it still shows.
  const tile = (id, x, y, w, h, dark) => { const c = h * 0.2, m = y + h * 0.52, g = h * 0.02;
    return `<path d="M${x + c} ${y}H${x + w}V${m - g}H${x}V${y + c}Z" fill="url(#${id}r)"/><path d="M${x} ${m + g}H${x + w}V${y + h}H${x}Z" fill="${dark ? `url(#${id}l)` : K.navy}"/>`; };
  // The branch from the first logo (main line, one branch merging back), on a 100-unit grid.
  const branch = (x, y, s) => { const u = s / 100, P = (a, b) => `${(x + a * u).toFixed(2)},${(y + b * u).toFixed(2)}`;
    return `<g fill="none" stroke="#fff" stroke-width="${(8 * u).toFixed(2)}" stroke-linecap="round"><path d="M${P(36, 26)}L${P(36, 76)}"/><path d="M${P(68, 34)}C${P(68, 58)} ${P(36, 50)} ${P(36, 68)}"/></g>` +
      `<g fill="#fff">${[[36, 26], [68, 30], [36, 76]].map(([a, b]) => `<circle cx="${(x + a * u).toFixed(2)}" cy="${(y + b * u).toFixed(2)}" r="${(9 * u).toFixed(2)}"/>`).join("")}</g>`; };
  const capOf = (size) => (SEC_FONT.charToGlyph("E").getBoundingBox().y2 * size) / SEC_FONT.unitsPerEm;
  const word = (str, x, base, size, fill, bg) => { const t = text(SEC_FONT, str, x, base, size, 1); return { svg: knockout(t.d, fill, bg, size * 0.09), w: t.w }; };

  // Stacked: REBEL over REPO, one tall tile behind both R's.
  function stacked(id, x, y, size, dark) {
    const k = C(dark), cap = capOf(size), base2 = y + 2 * cap + size * 0.16, h = base2 - y, lx = x + h * 0.66;
    const a = word("REBEL", lx, y + cap, size, k.red, k.bg), b = word("REPO", lx, base2, size, k.blue, k.bg);
    return { svg: tile(id, x, y, h * 0.86, h, dark) + branch(x - h * 0.14, y, h * 0.92) + a.svg + b.svg, w: lx + a.w - x, h };
  }
  // One line: REBEL REPO, a letter-high tile behind the R.
  function oneLine(id, x, y, size, dark) {
    const k = C(dark), cap = capOf(size), lx = x + cap;
    const a = word("REBEL", lx, y + cap, size, k.red, k.bg), b = word("REPO", lx + a.w + size * 0.26, y + cap, size, k.blue, k.bg);
    return { svg: tile(id, x, y, cap * 1.32, cap, dark) + branch(x - cap * 0.04, y, cap) + a.svg + b.svg, w: lx + a.w + size * 0.26 + b.w - x, h: cap };
  }
  // SEC logo, a divider, then a Rebel REPO lockup of height h.
  function withSec(id, h, secSize, dark, part) {
    const sec = lockup(8, 0, secSize, { id: id + "s", ...(dark ? ON_DARK : ON_LIGHT) }), py = 8 + (h - sec.cap) / 2;
    const dx = 8 + sec.w + 24;
    const R = part(id, dx + 24, 8, dark);
    return svg(dx + 24 + R.w + 8, h + 16, defs(id) + `<g transform="translate(0 ${py + sec.cap})">${sec.svg}</g>` +
      `<rect x="${dx}" y="8" width="3" height="${h}" fill="${dark ? K.white : K.navy}" opacity=".35"/>` + R.svg, "Rebel REPO by the UNLV Software Engineering Club");
  }

  writeFileSync(OUT + "rebel-repo-icon.svg", svg(100, 100, defs("ri") + tile("ri", 0, 0, 100, 100, false) + branch(0, 0, 100), "Rebel REPO"));
  for (const dark of [false, true]) {
    const end = dark ? "-white.svg" : ".svg", id = dark ? "rd" : "rl";
    // Main: stacked, with the credit line stretched to the full width under it.
    const S = stacked(id + "m", 8, 8, 70, dark), line = "BY THE SOFTWARE ENGINEERING CLUB · UNLV", ls = 21;
    const bare = text(TAG_FONT, line, 0, 0, ls).w, lw = S.w;
    const credit = `<path d="${text(TAG_FONT, line, 8, 8 + S.h + 32, ls, (lw - bare) / (line.length - 1)).d}" fill="${C(dark).sub}"/>`;
    writeFileSync(OUT + "rebel-repo" + end, svg(S.w + 16, S.h + 44, defs(id + "m") + S.svg + credit, "Rebel REPO by the UNLV Software Engineering Club"));
    const sh = stacked("x", 0, 0, 70, dark).h;
    writeFileSync(OUT + "rebel-repo-sec" + end, withSec(id + "s", sh, 75, dark, (i, x, y, d) => stacked(i, x, y, 70, d)));
    writeFileSync(OUT + "rebel-repo-wide" + end, withSec(id + "w", capOf(84), 69, dark, (i, x, y, d) => oneLine(i, x, y, 84, d)));
  }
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
