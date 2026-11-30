// "ask haze": a small help chat on every page. It answers with the same common-problem answers and command
// search as the help desk in the support forum, entirely in the browser (no server, nothing is sent anywhere).
(function () {
  const SUPPORT = () => (window.FLED && window.FLED.SUPPORT_URL) || "#";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // tiny markdown: **bold**, `code`, [text](url)
  const md = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");

  let loaded = null;
  function load(src) {
    return new Promise((ok) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
  }
  function ready() {  // command list and answers load the first time the chat opens
    if (!loaded) loaded = Promise.all([
      window.FLED_COMMANDS ? null : load("commands.js"),
      window.HAZE_FAQ ? null : load("faq.js"),
    ]);
    return loaded;
  }

  function words(text, stop) {
    const w = new Set((text.toLowerCase().match(/[a-z]{3,}/g) || []).filter((x) => !stop.has(x)));
    [...w].forEach((x) => { if (x.endsWith("s")) w.add(x.slice(0, -1)); });
    return w;
  }
  // same scoring as the bot: a word matching a command's name counts far more than one in its description
  function matchCommands(text) {
    const stop = new Set(window.HAZE_STOP || []);
    const w = words(text, stop);
    if (!w.size) return [];
    const all = window.FLED_COMMANDS || [];
    const roots = {};
    all.forEach((c) => { const r = c.name.split(" ")[0]; (roots[r] = roots[r] || []).push(c); });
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
  function answer(text) {
    const tips = (window.HAZE_FAQ || []).filter(([p]) => { try { return new RegExp(p, "i").test(text); } catch (e) { return false; } })
      .slice(0, 3).map(([, a]) => md(a));
    const cmds = matchCommands(text);
    let html = "";
    if (tips.length) html += tips.map((t) => `<p>${t}</p>`).join("");
    if (cmds.length) html += `<p class="hz-sub">Related commands</p>` + cmds.map((c) =>
      `<a class="hz-cmd" href="commands.html?q=${encodeURIComponent(c.name)}"><code>,${esc(c.name)}</code><span>${esc(c.description)}</span></a>`).join("");
    if (!html) html = `<p>I couldn't find an exact match. The <a href="commands.html">command list</a> covers everything haze can do.</p>`;
    html += `<p class="hz-foot">Still stuck? <a href="${esc(SUPPORT())}" target="_blank" rel="noopener">Ask in the support server</a></p>`;
    return html;
  }

  function build() {
    const btn = document.createElement("button");
    btn.className = "hz-btn"; btn.setAttribute("aria-label", "Ask haze");
    btn.innerHTML = '<img src="img/haze-happy.png" alt="">';
    const box = document.createElement("div");
    box.className = "hz-box"; box.hidden = true;
    box.innerHTML = `
      <div class="hz-head"><img src="img/haze-happy.png" alt=""><div><b>ask haze</b><small>answers come from the command list</small></div>
        <button class="hz-x" aria-label="Close">✕</button></div>
      <div class="hz-log" aria-live="polite"></div>
      <div class="hz-chips"></div>
      <form class="hz-in"><input type="text" placeholder="How do I set up logs?" maxlength="200" aria-label="Your question">
        <button type="submit" aria-label="Send">↑</button></form>`;
    document.body.append(btn, box);
    const log = box.querySelector(".hz-log"), input = box.querySelector("input"), chips = box.querySelector(".hz-chips");
    const say = (who, html) => {
      const m = document.createElement("div"); m.className = "hz-msg " + who; m.innerHTML = html;
      log.appendChild(m); log.scrollTop = log.scrollHeight;
    };
    say("bot", "<p>hi, I'm haze. Ask me how to set something up, or what a command does.</p>");
    ["set up logs", "stop raids", "verification", "tickets"].forEach((q) => {
      const c = document.createElement("button"); c.type = "button"; c.textContent = q;
      c.onclick = () => ask(q); chips.appendChild(c);
    });
    async function ask(q) {
      q = q.trim(); if (!q) return;
      say("me", `<p>${esc(q)}</p>`); input.value = ""; chips.hidden = true;
      await ready();
      say("bot", answer(q));
    }
    btn.onclick = () => { box.hidden = !box.hidden; btn.classList.toggle("open", !box.hidden); if (!box.hidden) { ready(); input.focus(); } };
    box.querySelector(".hz-x").onclick = () => { box.hidden = true; btn.classList.remove("open"); };
    box.querySelector("form").onsubmit = (e) => { e.preventDefault(); ask(input.value); };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
