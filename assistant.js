// "ask haze": a small help chat on every page. It answers with the same common-problem answers and command
// search as the help desk in the support forum, entirely in the browser (no server, nothing is sent anywhere).
// The conversation is kept for this browser tab (sessionStorage) so it survives moving between pages.
(function () {
  const SUPPORT = () => (window.FLED && window.FLED.SUPPORT_URL) || "#";
  const KEY = "haze-chat-v1";
  const TOPICS = ["set up logs", "stop raids", "verification", "tickets", "welcome messages", "leveling",
                  "vanity roles", "antinuke", "giveaways", "is haze free?"];
  // words people use for topics that aren't command names, so typos in them can be fixed too
  const EXTRA_WORDS = ["verification", "verify", "captcha", "permission", "permissions", "responding", "prefix",
                       "ticket", "tickets", "welcome", "goodbye", "antinuke", "antiraid", "raid", "nuke", "level",
                       "leveling", "economy", "invite", "slash", "vanity", "honeypot", "giveaway", "voicemaster",
                       "embed", "suggestion", "starboard", "sticky", "setup", "status", "premium", "free", "logs"];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const md = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
  const store = {
    get() { try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { return null; } },
    set(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode: no memory */ } },
  };

  let loaded = null;
  function load(src) {
    return new Promise((ok) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
  }
  function ready() {
    if (!loaded) loaded = Promise.all([window.FLED_COMMANDS ? null : load("commands.js"), window.HAZE_FAQ ? null : load("faq.js")]);
    return loaded;
  }

  // ---------- typo fixing ----------
  let vocab = null;
  function vocabulary() {
    if (vocab) return vocab;
    vocab = new Set(EXTRA_WORDS);
    (window.FLED_COMMANDS || []).forEach((c) => {
      if (c.name.includes(" ")) return;             // top-level commands only
      vocab.add(c.name);
      (c.aliases || []).forEach((w) => vocab.add(w));
    });
    return vocab;
  }
  function distance(a, b) {  // Levenshtein, small strings only
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  // everyday words that look like command names but aren't typos ("stop" is not "shop")
  const COMMON = new Set(("stop start help make need want show work works change server servers member members channel "
    + "channels role roles message messages user users people thing things setting settings again still about after before "
    + "other every never there their where which while would could should spam spammer spammers raider raiders raids "
    + "someone something everyone admin admins owner staff mods moderator moderators person team guild guilds").split(" "));
  function fixTypos(text) {
    const v = vocabulary(), stop = new Set(window.HAZE_STOP || []);
    return text.replace(/[a-z]{5,}/gi, (word) => {
      const w = word.toLowerCase();
      if (v.has(w) || stop.has(w) || COMMON.has(w)) return word;
      if (w.endsWith("s") && (v.has(w.slice(0, -1)) || COMMON.has(w.slice(0, -1)))) return word;  // plurals are fine
      const limit = w.length >= 8 ? 2 : 1;
      let best = null, bestD = limit + 1;
      v.forEach((cand) => { if (cand.length >= 4) { const dd = distance(w, cand); if (dd < bestD) { best = cand; bestD = dd; } } });
      return best || word;
    });
  }

  // ---------- matching (same scoring as the bot) ----------
  function words(text, stop) {
    const w = new Set((text.toLowerCase().match(/[a-z]{3,}/g) || []).filter((x) => !stop.has(x)));
    [...w].forEach((x) => { if (x.endsWith("s")) w.add(x.slice(0, -1)); });
    return w;
  }
  function matchCommands(text) {
    const w = words(text, new Set(window.HAZE_STOP || []));
    if (!w.size) return [];
    const all = window.FLED_COMMANDS || [];
    const scored = [];
    all.forEach((c) => {
      const parts = c.name.split(" "), root = parts[0];
      const rootCmd = all.find((x) => x.name === root) || c;
      const rootNames = new Set([root, ...(rootCmd.aliases || [])]);
      const own = parts.length > 1 ? new Set([parts[parts.length - 1], ...(c.aliases || [])]) : new Set();
      const desc = words(c.description || "", new Set());
      let score = 0;
      w.forEach((x) => { if (rootNames.has(x)) score += 6; if (own.has(x)) score += 3; if (desc.has(x)) score += 1; });
      if (score >= 3) scored.push([score, parts.length === 1 ? 1 : 0, c]);
    });
    scored.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const seen = new Set(), out = [];
    for (const [, , c] of scored) {
      const r = c.name.split(" ")[0];
      if (seen.has(r)) continue;
      seen.add(r); out.push(c);
      if (out.length === 3) break;
    }
    return out;
  }
  function answer(asked) {
    const text = fixTypos(asked);
    const tips = (window.HAZE_FAQ || []).filter(([p]) => { try { return new RegExp(p, "i").test(text); } catch (e) { return false; } })
      .slice(0, 3).map(([, a]) => md(a));
    const cmds = matchCommands(text);
    let html = "";
    if (text.toLowerCase() !== asked.toLowerCase()) html += `<p class="hz-fix">Showing results for “${esc(text)}”</p>`;
    if (tips.length) html += tips.map((t) => `<p>${t}</p>`).join("");
    if (cmds.length) html += `<p class="hz-sub">Related commands</p>` + cmds.map((c) =>
      `<a class="hz-cmd" href="commands.html?q=${encodeURIComponent(c.name)}"><code>,${esc(c.name)}</code><span>${esc(c.description)}</span></a>`).join("");
    if (!tips.length && !cmds.length) html += `<p>I couldn't find an exact match. Try one of the topics below, or browse the <a href="commands.html">command list</a>.</p>`;
    html += `<p class="hz-foot">Still stuck? <a href="${esc(SUPPORT())}" target="_blank" rel="noopener">Ask in the support server</a></p>`;
    return html;
  }

  // ---------- UI ----------
  function build() {
    const saved = store.get() || { msgs: [], asked: [], open: false };
    const btn = document.createElement("button");
    btn.className = "hz-btn"; btn.setAttribute("aria-label", "Ask haze");
    btn.innerHTML = '<img src="img/haze-happy.png" alt="">';
    const box = document.createElement("div");
    box.className = "hz-box"; box.hidden = true;
    box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Ask haze");
    box.innerHTML = `
      <div class="hz-head"><img src="img/haze-happy.png" alt=""><div><b>ask haze</b><small>answers from haze's docs</small></div>
        <button class="hz-clear" type="button" title="Start over">↺</button><button class="hz-x" type="button" aria-label="Close">✕</button></div>
      <div class="hz-log" aria-live="polite"></div>
      <form class="hz-in"><input type="text" placeholder="How do I set up logs?" maxlength="200" aria-label="Your question">
        <button type="submit" aria-label="Send">↑</button></form>`;
    document.body.append(btn, box);
    const log = box.querySelector(".hz-log"), input = box.querySelector("input");
    const chips = document.createElement("div"); chips.className = "hz-chips";   // lives at the end of the conversation

    const save = () => store.set(saved);
    function render(who, html) {
      const m = document.createElement("div"); m.className = "hz-msg " + who; m.innerHTML = html;
      log.insertBefore(m, chips.parentNode === log ? chips : null); log.scrollTop = log.scrollHeight;
    }
    function say(who, html) { render(who, html); saved.msgs.push([who, html]); saved.msgs = saved.msgs.slice(-40); save(); }
    function showChips() {  // a few topics not asked yet
      chips.innerHTML = "";
      TOPICS.filter((t) => !saved.asked.includes(t)).slice(0, 4).forEach((q) => {
        const c = document.createElement("button"); c.type = "button"; c.textContent = q;
        c.onclick = () => ask(q); chips.appendChild(c);
      });
      chips.hidden = !chips.children.length;
      log.appendChild(chips); log.scrollTop = log.scrollHeight;
    }
    function greet() { say("bot", "<p>hi, I'm haze. Ask me how to set something up, or what a command does.</p>"); }

    if (saved.msgs.length) saved.msgs.forEach(([who, html]) => render(who, html)); else greet();
    showChips();

    async function ask(q) {
      q = q.trim(); if (!q) return;
      say("me", `<p>${esc(q)}</p>`); input.value = "";
      if (!saved.asked.includes(q)) saved.asked.push(q);
      await ready();
      say("bot", answer(q));
      showChips();
    }
    function setOpen(open) {
      box.hidden = !open; btn.classList.toggle("open", open);
      saved.open = open; save();
      if (open) { ready(); fit(); if (innerWidth > 520) setTimeout(() => input.focus(), 50); log.scrollTop = log.scrollHeight; }
    }
    btn.onclick = (e) => { e.stopPropagation(); setOpen(box.hidden); };
    box.querySelector(".hz-x").onclick = () => setOpen(false);
    box.querySelector(".hz-clear").onclick = () => { saved.msgs = []; saved.asked = []; log.innerHTML = ""; save(); greet(); showChips(); };
    // keep the panel above the on-screen keyboard on phones (the visual viewport shrinks when it opens)
    const vv = window.visualViewport;
    function fit() {
      if (!vv || innerWidth > 520) { box.style.bottom = ""; box.style.height = ""; return; }
      const covered = Math.max(0, innerHeight - vv.height - vv.offsetTop);
      box.style.bottom = (covered + 8) + "px";
      box.style.height = Math.min(560, vv.height - 16) + "px";
      log.scrollTop = log.scrollHeight;
    }
    if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
    box.querySelector("form").onsubmit = (e) => { e.preventDefault(); ask(input.value); };
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) setOpen(false); });
    document.addEventListener("click", (e) => {  // composedPath: chips get replaced mid-click, so check where the tap began
      const path = e.composedPath();
      if (!box.hidden && !path.includes(box) && !path.includes(btn)) setOpen(false);
    });
    if (saved.open) setOpen(true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
