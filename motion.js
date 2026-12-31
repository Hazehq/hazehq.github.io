/* Motion for the website: smooth scrolling (Lenis) and scroll animations (GSAP, ScrollTrigger, SplitText).
   Optional. Without these libraries, or with "reduce motion" turned on, site.js shows everything the plain way.
   Some effects are vanilla versions of React Bits components: BlurText, CountUp, SpotlightCard and Magnet. */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  const root = document.documentElement;
  root.classList.add("motion");
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  const fine = matchMedia("(pointer: fine)").matches;

  // ---------- smooth scrolling ----------
  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.1, prevent: (n) => n.closest && n.closest(".hz-box, .wheel-stage") });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.hazeLenis = lenis;
    document.addEventListener("click", (e) => {        // in-page links glide instead of jumping
      const a = e.target.closest("a[href]");
      if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      const target = url.hash === "#" ? 0 : document.querySelector(url.hash);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -20 });
      if (url.hash !== "#") history.replaceState(null, "", url.hash);
    });
  }

  // ---------- hero: words rise in one by one (move and fade only: blur drops frames on phones) ----------
  const h1 = document.querySelector(".x-hero h1");
  if (h1 && window.SplitText) {
    h1.classList.remove("enter");
    const split = SplitText.create(h1, { type: "words", wordsClass: "hw" });
    gsap.from(split.words, { opacity: 0, y: 26, duration: 1, ease: "power3.out", stagger: 0.07, delay: 0.1 });
  }
  const hero = document.querySelector(".x-hero");
  if (hero) {                                          // the art drifts at a different speed than the page
    gsap.to(".x-cloud", { y: 90, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".x-chips .x-chip", { y: (i) => -40 - (i % 3) * 30, ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  }

  // ---------- section titles: words rise out of a mask ----------
  if (window.SplitText) {
    document.querySelectorAll(".x-head h2").forEach((h2) => {
      const split = SplitText.create(h2, { type: "words", mask: "words", wordsClass: "hw" });
      gsap.from(split.words, { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.05,
        scrollTrigger: { trigger: h2, start: "top 88%", once: true } });
    });
  }

  // ---------- everything else fades up in small batches ----------
  ScrollTrigger.batch(".reveal", { start: "top 92%", once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, overwrite: true,
                                     onComplete() { els.forEach((el) => { el.classList.add("in"); gsap.set(el, { clearProps: "all" }); }); } }) });

  // ---------- numbers count up when they come into view (CountUp) ----------
  function countUp(el, to) {
    const o = { n: 0 };
    gsap.to(o, { n: to, duration: 1.6, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.n).toLocaleString(); } });
  }
  const cmds = document.getElementById("stat-cmds");
  if (cmds) ScrollTrigger.create({ trigger: cmds, start: "top 90%", once: true, onEnter: () => countUp(cmds, parseInt(cmds.textContent, 10) || 0) });
  window.hazeCountUp = countUp;

  // ---------- the dashboard mock flips its switches on in turn ----------
  const mock = document.querySelector(".x-mock");
  if (mock) {
    const sws = [...mock.querySelectorAll(".x-sw.on")];
    sws.forEach((s) => s.classList.remove("on"));
    ScrollTrigger.create({ trigger: mock, start: "top 75%", once: true,
      onEnter: () => sws.forEach((s, i) => gsap.delayedCall(0.35 + i * 0.3, () => s.classList.add("on"))) });
  }

  // ---------- cards light up where the pointer is (SpotlightCard) ----------
  if (fine) {
    document.querySelectorAll(".x-card, .x-feat").forEach((card) => {
      card.classList.add("spot");
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - r.left + "px");
        card.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
    // ---------- big buttons lean toward the pointer (Magnet) ----------
    document.querySelectorAll(".x-actions .pbtn").forEach((btn) => {
      const x = gsap.quickTo(btn, "x", { duration: 0.4, ease: "power3.out" }), y = gsap.quickTo(btn, "y", { duration: 0.4, ease: "power3.out" });
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.25); y((e.clientY - r.top - r.height / 2) * 0.3);
      });
      btn.addEventListener("pointerleave", () => { x(0); y(0); });
    });
  }
  // ---------- arriving at a section from another page (index.html#bio) ----------
  // The browser jumps there early, and measuring the page again afterwards can put it back at the top. So go there once more.
  let moved = false;                                   // unless the visitor has already started looking around
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((n) => addEventListener(n, () => { moved = true; }, { once: true, passive: true }));
  addEventListener("load", () => {
    ScrollTrigger.refresh();
    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const visit = performance.getEntriesByType("navigation")[0];
    if (!target || moved || (visit && visit.type !== "navigate")) return;   // Back and reload keep the place they had
    requestAnimationFrame(() => {
      if (window.hazeLenis) window.hazeLenis.scrollTo(target, { offset: -20, immediate: true, force: true });
      else target.scrollIntoView();
    });
  });
})();
