// Fill these in and every invite / support link on the site updates.
// CLIENT_ID: Fled's ID. Run ,botinfo in Discord, it's at the bottom ("ID ...").
// SUPPORT_URL: an invite link to your support server (leave empty if you don't have one yet).
// DASHBOARD_URL: the web dashboard's address (Railway domain). The Dashboard link stays hidden while it's empty.
window.FLED = {
  CLIENT_ID: "1576481652903907328",
  SUPPORT_URL: "https://discord.gg/EVAf7aFeNb",
  DASHBOARD_URL: "https://worker-production-3f09730f.up.railway.app",
};

(function () {
  const { CLIENT_ID, SUPPORT_URL, DASHBOARD_URL } = window.FLED;
  const invite = CLIENT_ID
    ? `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}&permissions=8&scope=bot+applications.commands`
    : null;
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-invite]").forEach((a) => {
      if (invite) a.href = invite;
      else { a.removeAttribute("href"); a.classList.add("disabled"); a.title = "Invite link coming soon"; }
    });
    document.querySelectorAll("[data-support]").forEach((a) => {
      if (SUPPORT_URL) a.href = SUPPORT_URL;
      else (a.closest("[data-support-wrap]") || a).remove();
    });
    document.querySelectorAll("[data-dashboard]").forEach((a) => {
      if (DASHBOARD_URL) { a.href = DASHBOARD_URL; a.hidden = false; } else a.remove();
    });
    document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  });
})();
