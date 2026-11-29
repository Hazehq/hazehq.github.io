// Starfield, scroll reveals and the back-to-top button. Everything works without this file too.
document.documentElement.classList.add("js");
(function stars() {
  const c = document.getElementById("stars");
  if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = c.getContext("2d");
  let pts = [];
  function size() {
    c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio;
    pts = Array.from({ length: Math.round(innerWidth * innerHeight / 9000) }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height, r: (Math.random() * 1.1 + .3) * devicePixelRatio,
      a: Math.random() * .5 + .1, s: Math.random() * .015 + .003, p: Math.random() * 6.28 }));
  }
  function draw(t) {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of pts) {
      ctx.globalAlpha = s.a * (.6 + .4 * Math.sin(t * s.s * .1 + s.p));
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  size(); addEventListener("resize", size); requestAnimationFrame(draw);
})();
document.addEventListener("DOMContentLoaded", () => {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  const top = document.querySelector(".totop");
  if (top) addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });
});
