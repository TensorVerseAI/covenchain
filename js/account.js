/* Top banner: Login + Dashboard buttons on every page, App banner on the informational home page.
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
    box.appendChild(dash);
    box.appendChild(login);
    var toggle = wrap.querySelector(".nav-toggle");
    wrap.insertBefore(box, toggle || null);
  }

  function addAppBanner() {
    if (!document.body.classList.contains("home") || document.querySelector(".app-banner")) return;
    var main = document.getElementById("main");
    if (!main) return;
    var links = cfg.APP_LINKS || {};
    var bar = document.createElement("aside");
    bar.className = "app-banner";
    bar.setAttribute("aria-label", "Get the Covenchain app");
    var ios = links.ios ? '<a class="btn btn-gold" href="' + links.ios + '" rel="noopener">App Store</a>'
                        : '<a class="btn btn-gold" href="index.html#waitlist" data-store="ios">App Store: spring launch, join the waitlist</a>';
    var and = links.android ? '<a class="btn btn-ghost" href="' + links.android + '" rel="noopener">Google Play</a>'
                            : '<a class="btn btn-ghost" href="index.html#waitlist" data-store="android">Google Play: spring launch</a>';
    bar.innerHTML =
      '<div class="app-banner-inner">' +
      '<img src="img/icon-192.png" alt="" width="44" height="44">' +
      '<p><strong>Covenant in your pocket.</strong> Swipe through coins, share your #NameCOV tag, and let your phone help as a low-level verifier. We launch in the spring.</p>' +
      '<div class="app-banner-links">' + ios + and + '</div>' +
      "</div>";
    main.insertBefore(bar, main.firstChild);
  }

  function start() { addHeaderButtons(); addAppBanner(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
