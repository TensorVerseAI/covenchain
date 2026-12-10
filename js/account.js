/* Existing-account navigation on the legacy account and documentation pages.
   The signed-in hint cookie (cc_acct=1) holds no secret; the real session is the HttpOnly cookie
   the account API sets, checked by GET /account/me. */
(function () {
  var cfg = window.COVENCHAIN_CONFIG || {};
  function signedIn() { return /(?:^|;\s*)cc_acct=1/.test(document.cookie); }

  function addHeaderButtons() {
    var wrap = document.querySelector(".site-header .nav-wrap");
    if (!wrap || wrap.querySelector(".acct-actions")) return;
    var box = document.createElement("div");
    box.className = "acct-actions";
    var dash = document.createElement("a");
    dash.className = "btn btn-ghost acct-btn";
    dash.href = "dashboard.html";
    dash.textContent = "Dashboard";
    var login = document.createElement("a");
    login.className = "btn btn-gold acct-btn acct-login";
    if (signedIn()) {
      login.href = "dashboard.html";
      login.textContent = "My coins";
    } else {
      login.href = "login.html";
      login.textContent = "Login";
    }
    if (document.body.matches(".auth, .dash")) {
      var contest = document.createElement("a");
      contest.className = "acct-contest btn btn-ghost acct-btn";
      contest.href = "/contest/";
      contest.textContent = "Contest";
      box.appendChild(contest);
    }
    box.appendChild(dash);
    box.appendChild(login);
    var toggle = wrap.querySelector(".nav-toggle");
    wrap.insertBefore(box, toggle || null);
  }

  function start() { addHeaderButtons(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
