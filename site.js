// Scroll reveals and the back-to-top button. Everything works without this file too.
document.documentElement.classList.add("js");
document.addEventListener("DOMContentLoaded", () => {
  const motion = document.documentElement.classList.contains("motion");   // motion.js animates the reveals itself
  const io = motion ? null : new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -8% 0px" });
  if (io) document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  const top = document.querySelector(".totop");
  if (top) addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });
});

/* Patch notes Ferris wheel: drag up or down (finger or mouse); it follows freely, then glides and settles on a card */
(function () {
  const wheel = document.getElementById("wheel");
  if (!wheel) return;
  if (matchMedia("(max-width: 700px)").matches) return;   // on a phone the notes are a plain list you scroll, at full size
  const stage = wheel.querySelector(".wheel-stage"), ring = wheel.querySelector(".wheel-ring");
  const cards = [...wheel.querySelectorAll(".update")];
  if (cards.length < 2) return;
  wheel.classList.add("wheel-on");
  stage.prepend(ring);
  const STEP = 0.62;                                   // radians between cards
  const last = cards.length - 1;
  let pos = 0, R = 500, anim = null;

  function radius() { const w = stage.clientWidth; R = w < 700 ? 460 : 520; }
  let fits = cards.map(() => 1);                       // shrink a card only if it is taller than the screen allows
  function measure() {
    fits = cards.map((c) => Math.min(1, (stage.clientHeight * 0.84) / c.offsetHeight));
  }
  function render() {
    const cx = stage.clientWidth / 2, cy = stage.clientHeight / 2;
    cards.forEach((c, i) => {
      const d = i - pos, a = d * STEP, ad = Math.abs(d);
      c.style.setProperty("--x", (-(1 - Math.cos(a)) * R) + "px");
      c.style.setProperty("--y", (Math.sin(a) * R) + "px");
      c.style.setProperty("--s", Math.max(0.6, 1 - ad * 0.14) * fits[i]);
      c.style.setProperty("--o", Math.max(0, 1 - ad * 0.35));
      c.style.setProperty("--z", Math.round(100 - ad * 10));
      c.style.visibility = ad > 2.6 ? "hidden" : "visible";
      c.classList.toggle("active", ad < 0.5);
    });
    Object.assign(ring.style, { width: 2 * R + "px", height: 2 * R + "px", left: (cx - 2 * R) + "px", top: (cy - R) + "px",
                                transform: "rotate(" + (-pos * STEP) + "rad)" });
  }
  function clamp(p) {                                  // a little rubber band past the ends
    if (p < 0) return p * 0.35;
    if (p > last) return last + (p - last) * 0.35;
    return p;
  }
  function settle(target) {
    cancelAnimationFrame(anim);
    target = Math.max(0, Math.min(last, Math.round(target)));
    const from = pos, t0 = performance.now(), dur = 520 + Math.min(500, Math.abs(target - from) * 220);
    (function tick(now) {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);   // smooth ease-out
      pos = from + (target - from) * e; render();
      if (t < 1) anim = requestAnimationFrame(tick);
    })(t0);
  }

  // dragging
  let startY = 0, startPos = 0, moved = 0, samples = [];
  stage.addEventListener("pointerdown", (e) => {
    cancelAnimationFrame(anim);
    stage.setPointerCapture(e.pointerId); stage.classList.add("dragging");
    startY = e.clientY; startPos = pos; moved = 0; samples = [[e.timeStamp, pos]];
  });
  stage.addEventListener("pointermove", (e) => {
    if (!stage.classList.contains("dragging")) return;
    const dy = e.clientY - startY; moved = Math.max(moved, Math.abs(dy));
    pos = clamp(startPos - dy / (R * STEP * 0.95));
    samples.push([e.timeStamp, pos]); if (samples.length > 6) samples.shift();
    render();
  });
  function release(e) {
    if (!stage.classList.contains("dragging")) return;
    stage.classList.remove("dragging");
    if (moved < 6) {                                   // a tap: bring the tapped card to the front
      const hit = e.target.closest && e.target.closest(".update");
      return settle(hit ? cards.indexOf(hit) : pos);
    }
    const [t0, p0] = samples[0], [t1, p1] = samples[samples.length - 1];
    const v = (p1 - p0) / Math.max(16, t1 - t0);     // cards per ms
    settle(pos + v * 260);                             // glide in the direction of the flick
  }
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  // trackpad / mouse wheel spins it too, until you reach either end, then the page scrolls again
  let wheelIdle = null;
  stage.addEventListener("wheel", (e) => {
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if ((d < 0 && pos <= 0) || (d > 0 && pos >= last)) return;
    e.preventDefault(); cancelAnimationFrame(anim);
    pos = clamp(pos + d / 400); render();
    clearTimeout(wheelIdle); wheelIdle = setTimeout(() => settle(pos), 140);
  }, { passive: false });

  wheel.tabIndex = 0;
  wheel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); settle(Math.round(pos) + 1); }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); settle(Math.round(pos) - 1); }
  });
  addEventListener("resize", () => { radius(); measure(); render(); });
  radius(); measure(); render();
})();
