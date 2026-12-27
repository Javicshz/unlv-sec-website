// motion.js: fades sections up as they scroll into view.
// Anything already on screen when the page loads shows at once, and nothing
// moves for people whose device asks for reduced motion.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!calm && "IntersectionObserver" in window) {
  const items = document.querySelectorAll("main .section, main .page-head, main .cols > *, main .ev-row > *, main .post-grid > *, main .spot-grid > *");
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el, i) => {
    el.classList.add("reveal");
    // Cards in a row come in one after another.
    if (el.parentElement.matches(".cols, .ev-row, .post-grid, .spot-grid")) el.style.transitionDelay = `${[...el.parentElement.children].indexOf(el) * 80}ms`;
    seen.observe(el);
  });
  document.documentElement.classList.add("motion");
}
