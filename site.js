// Scroll reveals and the back-to-top button. Everything works without this file too.
document.documentElement.classList.add("js");
document.addEventListener("DOMContentLoaded", () => {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  const top = document.querySelector(".totop");
  if (top) addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });
});

/* Patch notes Ferris wheel */
(function () {
  const wheel = document.getElementById("wheel");
  if (!wheel) return;
  const cards = [...wheel.querySelectorAll(".update")];
  if (cards.length < 2) return;
  wheel.classList.add("wheel-on");
  const ring = wheel.querySelector(".wheel-ring");
  const prev = wheel.querySelector('[data-dir="-1"]'), next = wheel.querySelector('[data-dir="1"]');
  let active = 0;
  function layout() {
    const w = wheel.clientWidth, R = Math.max(w * 0.62, 340), step = 0.5;   // radians between cards
    cards.forEach((c, i) => {
      const d = i - active, a = d * step;
      const x = Math.sin(a) * R * (w < 700 ? 0.62 : 1.0), y = -(1 - Math.cos(a)) * R * 0.9;
      c.style.setProperty("--x", x + "px"); c.style.setProperty("--y", y + "px");
      c.style.setProperty("--s", Math.max(0.62, 1 - Math.abs(d) * 0.13));
      c.style.setProperty("--o", Math.abs(d) > 2 ? 0 : 1 - Math.abs(d) * 0.28);
      c.style.setProperty("--z", 10 - Math.abs(d));
      c.style.pointerEvents = Math.abs(d) > 2 ? "none" : "auto";
      c.classList.toggle("active", d === 0);
    });
    ring.style.transform = "rotate(" + (-active * step) + "rad)";
    prev.disabled = active === 0; next.disabled = active === cards.length - 1;
  }
  function go(n) { active = Math.max(0, Math.min(cards.length - 1, n)); layout(); }
  prev.onclick = () => go(active - 1); next.onclick = () => go(active + 1);
  cards.forEach((c, i) => c.addEventListener("click", () => go(i)));
  addEventListener("resize", layout);
  wheel.tabIndex = 0;
  wheel.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowDown") go(active + 1); if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(active - 1); });
  let lock = 0;
  wheel.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;           // vertical scrolling still scrolls the page
    e.preventDefault();
    if (Date.now() - lock < 450) return; lock = Date.now(); go(active + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });
  let sx = null;
  wheel.addEventListener("pointerdown", (e) => { sx = e.clientX; });
  wheel.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) go(active + (e.clientX < sx ? 1 : -1)); sx = null; });
  layout();
})();
