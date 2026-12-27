// rh-wordmark.js: the RebelHacks wordmark types itself in the way it does
// on rebelhacks.com. Every letter starts as "*", flickers through random
// characters, then lands on the real letter. Screen readers read the
// h1's aria-label, so they never hear the asterisks. Skipped when the
// visitor prefers reduced motion; without JS the word simply shows.
const word = document.querySelector("[data-rh-word]");
if (word && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const GLYPHS = "*#%&$@!?/<>{}[]=+";
  const cells = [];
  for (const part of word.querySelectorAll("span")) {
    const text = part.textContent;
    part.textContent = "";
    for (const ch of text) {
      const c = document.createElement("i");
      c.textContent = "*";
      part.append(c);
      cells.push({ c, ch });
    }
  }
  cells.forEach(({ c, ch }, i) => {
    const land = 350 + i * 90 + Math.random() * 260; // ms until the real letter
    const t = setInterval(() => { c.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; }, 55);
    setTimeout(() => { clearInterval(t); c.textContent = ch; c.classList.add("on"); }, land);
  });
}
