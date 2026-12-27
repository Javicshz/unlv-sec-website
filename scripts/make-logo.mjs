// make-logo.mjs: draws every version of the SEC logo as SVG, then renders
// the PNG copies (logo.png, favicon.png, og-card.png) in your local Chrome.
//
//   node scripts/make-logo.mjs
//
// Design: the "Signal" concept (wide SEC letters with three streams coming
// out of the C) redrawn in the website's language: letters with cut
// corners, and the streams drawn as folded ribbons, like the ribbons on
// the site's boxes (a band, a 45° fold, then the band again).
// Change colours in C below, shapes in LETTERS / RIBBONS, then re-run.

import { writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../public/images/", import.meta.url));
const PUB = fileURLToPath(new URL("../public/", import.meta.url));

// Brand colours (same values as src/styles/tokens.css).
const C = {
  navy: "#1c2669", ink: "#10163a", blue: "#619cde", fold: "#235296",
  silver: "#a3b4c6", silverDeep: "#4f6074", pale: "#dce9f8", white: "#ffffff",
};

// Letters on a 100-unit-tall grid, 110 wide, with cut corners.
const LETTERS = {
  S: "M22,0H110V26H26V37H88L110,59V78L88,100H0V74H84V63H22L0,41V22Z",
  E: "M14,0H110V26H26V37H100V63H26V74H110V100H14L0,86V14Z",
  C: "M22,0H110V26H36L26,36V64L36,74H110V100H22L0,78V22Z",
};
const letters = (fill) =>
  `<g fill="${fill}"><path d="${LETTERS.S}"/><path transform="translate(124 0)" d="${LETTERS.E}"/><path transform="translate(248 0)" d="${LETTERS.C}"/></g>`;

// Three folded ribbons leaving the C. Each one: a band inside the C (side
// colour), a 45° fold (fold colour), then the band outside (end colour)
// with a cut tip. dy moves the outer band up (-) or down (+) like a fan.
function ribbon({ y, dy, end, side, fold, len }) {
  const h = 11, x0 = 282, xf = 362, w = Math.abs(dy) || 10, x1 = xf + w;
  const yb = y + dy, tip = h;
  const inner = `<path d="M${x0},${y}H${xf}V${y + h}H${x0}Z" fill="${side}"/>`;
  const fl = dy === 0
    ? `<path d="M${xf},${y}H${x1}V${y + h}H${xf}Z" fill="${fold}"/>`
    : `<path d="M${xf},${y}L${x1},${yb}V${yb + h}L${xf},${y + h}Z" fill="${fold}"/>`;
  const outer = `<path d="M${x1},${yb}H${len}L${len - tip},${yb + h}H${x1}Z" fill="${end}"/>`;
  return inner + fl + outer;
}
const RIBBONS = (on = "light") => [
  { y: 31, dy: -16, len: 478, end: C.fold, side: C.navy, fold: C.ink },
  { y: 44.5, dy: 0, len: 500, end: C.blue, side: C.fold, fold: C.navy },
  { y: 58, dy: 16, len: 462, end: on === "dark" ? C.pale : C.silver, side: C.silverDeep, fold: C.ink },
].map(ribbon).join("");

const NOTE = "<!-- SEC logo: Signal concept with cut-corner letters and folded ribbons. Made by scripts/make-logo.mjs; edit there, not here. -->";
const svg = (w, h, body, label = "UNLV Software Engineering Club") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${NOTE}${body}</svg>\n`;
const text = (x, y, size, str, fill, extra = "") =>
  `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${str}</text>`;

// 1. Main logo (header): letters + ribbons.
const mark = (fill, on) => RIBBONS(on) + letters(fill);
writeFileSync(OUT + "logo.svg", svg(500, 100, mark(C.navy)));
// 2. White version for navy or photo backgrounds.
writeFileSync(OUT + "logo-white.svg", svg(500, 100, mark(C.white, "dark")));
// 3. Full lockup: UNLV above, name below.
writeFileSync(OUT + "logo-full.svg", svg(500, 160,
  `<g transform="translate(0 24)">${mark(C.navy)}</g>` +
  text(1, 15, 15, "UNLV", C.blue, 'font-weight="700" letter-spacing="7"') +
  text(1, 156, 20, "SOFTWARE ENGINEERING CLUB", C.navy, 'textLength="496" lengthAdjust="spacing"')));
// 4. Square tile (app icon, social avatars): navy tile with cut corners.
writeFileSync(OUT + "logo-square.svg", svg(240, 240,
  `<path d="M40,0H240V200L200,240H0V40Z" fill="${C.navy}"/>` +
  `<g transform="translate(20 95) scale(.4)">${mark(C.white, "dark")}</g>` +
  text(22, 180, 17, "SOFTWARE ENGINEERING", C.pale, 'font-weight="700" textLength="196" lengthAdjust="spacing"') +
  text(22, 202, 17, "CLUB · UNLV", C.blue, 'font-weight="700" letter-spacing="2"')));
// 5. Circular badge (partner tiles, stickers): ring text around the mark.
writeFileSync(OUT + "logo-circle.svg", svg(240, 240,
  `<defs><path id="top" d="M30,120 A90,90 0 0 1 210,120"/><path id="bottom" d="M22,120 A98,98 0 0 0 218,120"/></defs>` +
  `<circle cx="120" cy="120" r="118" fill="${C.navy}"/>` +
  `<circle cx="120" cy="120" r="104" fill="none" stroke="${C.blue}" stroke-width="3"/>` +
  `<circle cx="120" cy="120" r="72" fill="${C.ink}"/>` +
  `<g transform="translate(52 107) scale(.27)">${mark(C.white, "dark")}</g>` +
  `<text font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="14" fill="${C.white}" letter-spacing="1.5"><textPath href="#top" startOffset="50%" text-anchor="middle">SOFTWARE ENGINEERING</textPath></text>` +
  `<text font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="15" fill="${C.blue}" letter-spacing="6"><textPath href="#bottom" startOffset="50%" text-anchor="middle">CLUB · UNLV</textPath></text>`));
// 6. Favicon: the C and its ribbons on a small cut-corner tile.
writeFileSync(OUT + "favicon.svg", svg(64, 64,
  `<path d="M14,0H64V50L50,64H0V14Z" fill="${C.navy}"/>` +
  `<g transform="translate(-64 16) scale(.27)">${RIBBONS("dark")}<path transform="translate(248 0)" d="${LETTERS.C}" fill="${C.white}"/></g>`, "SEC"));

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
await png(1000, 320, `<img src="${uri("logo-full.svg")}" style="display:block;width:1000px">`, OUT + "logo.png");
await png(64, 64, `<img src="${uri("favicon.svg")}" style="display:block;width:64px">`, PUB + "favicon.png");
await png(1200, 630, `<div style="width:1200px;height:630px;background:#fff;position:relative;overflow:hidden;font-family:Arial,sans-serif">
  <div style="position:absolute;inset:60px;background:${C.pale};clip-path:polygon(110px 0,100% 0,100% calc(100% - 110px),calc(100% - 110px) 100%,0 100%,0 110px)"></div>
  <img src="${uri("logo-full.svg")}" style="position:absolute;left:150px;top:140px;width:700px">
  <div style="position:absolute;left:150px;top:420px;font-size:32px;font-weight:700;color:${C.navy}">Workshops · Projects · RebelHacks</div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:24px;background:${C.navy}"></div></div>`, OUT + "og-card.png", false);
await browser.close();
console.log("Logo files written to public/images/ and public/favicon.png");
