/* Cookie consent: basic first-party cookies only. Analytics (GA4) loads only after "Accept". */
(function () {
  var KEY = "cc_consent";
  var cfg = window.COVENCHAIN_CONFIG || {};

  function read() {
    try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; }
  }
  function write(value) {
    try { localStorage.setItem(KEY, value); } catch (e) {}
    document.cookie = KEY + "=" + value + "; Path=/; Max-Age=" + 60 * 60 * 24 * 180 + "; SameSite=Lax; Secure";
  }

  function loadAnalytics() {
    var id = String(cfg.GA_MEASUREMENT_ID || "").trim();
    if (!/^G-[A-Z0-9]{4,16}$/.test(id) || window.__ccGaLoaded) return;
    window.__ccGaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", id, { anonymize_ip: true });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  function banner() {
    var box = document.createElement("div");
    box.className = "cc-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-live", "polite");
    box.setAttribute("aria-label", "Cookie choices");
    box.innerHTML =
      '<p><strong>Cookies, kept simple.</strong> Covenchain uses its own first-party cookies to keep you signed in and remember your choices. ' +
      'With your OK, we also count visits with Google Analytics so we know which stories land. ' +
      '<a href="terms.html">How we use them</a> · <a href="privacy.html">Privacy</a></p>' +
      '<div class="cc-consent-actions">' +
      '<button type="button" class="btn btn-ghost" data-consent="essential">Only essential</button>' +
      '<button type="button" class="btn btn-gold" data-consent="all">Accept</button>' +
      "</div>";
    box.addEventListener("click", function (ev) {
      var choice = ev.target && ev.target.getAttribute("data-consent");
      if (!choice) return;
      write(choice);
      box.remove();
      if (choice === "all") loadAnalytics();
    });
    document.body.appendChild(box);
  }

  window.CovenchainConsent = {
    get: read,
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} document.cookie = KEY + "=; Path=/; Max-Age=0"; banner(); }
  };

  function start() {
    var choice = read();
    if (choice === "all") loadAnalytics();
    else if (!choice) banner();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
