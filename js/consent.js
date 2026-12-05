/* Cookie consent and first-party analytics. Nothing optional runs before a choice.
   Accept records visits on our own API. Reject sends nothing. */
(function () {
  var KEY = "cc_consent";
  var cfg = window.COVENCHAIN_CONFIG || {};
  var API = String(cfg.API || "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com").replace(/\/$/, "");
  var box = null;
  var choosing = false;

  function gpcOrDnt() {
    try {
      if (navigator.globalPrivacyControl === true) return true;
    } catch (e) {}
    try {
      if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return true;
    } catch (e2) {}
    return false;
  }

  function read() {
    try {
      var v = localStorage.getItem(KEY);
      if (v) return v;
    } catch (e) {}
    var m = document.cookie.match(/(?:^|;\s*)cc_consent=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }

  function write(value) {
    try { localStorage.setItem(KEY, value); } catch (e) {}
    document.cookie = KEY + "=" + encodeURIComponent(value) + "; Path=/; Max-Age=" + 60 * 60 * 24 * 180 + "; SameSite=Lax; Secure";
  }

  function analyticsAllowed() {
    if (gpcOrDnt()) return false;
    return read() === "accept";
  }

  function utm() {
    var out = {};
    try {
      var q = new URLSearchParams(location.search);
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
        var v = (q.get(k) || "").trim();
        if (v) out[k] = v.slice(0, 64);
      });
    } catch (e) {}
    return out;
  }

  function track(name, extra) {
    if (!analyticsAllowed()) return;
    var referrer = "";
    try {
      var source = new URL(document.referrer);
      if (source.protocol === "https:" || source.protocol === "http:") referrer = source.origin;
    } catch (e) {}
    var payload = {
      event: name,
      path: (location.pathname || "/") + "",
      referrer: referrer,
      utm: utm()
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) { payload[k] = extra[k]; });
    }
    var url = API + "/analytics/event";
    var body = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([body], { type: "application/json" });
        if (navigator.sendBeacon(url, blob)) return;
      }
    } catch (e) {}
    try {
      fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: body,
        mode: "cors",
        cache: "no-store",
        keepalive: true
      }).catch(function () {});
    } catch (err) {}
  }

  function closeBox() {
    if (box && box.parentNode) box.parentNode.removeChild(box);
    box = null;
    choosing = false;
    var prev = document.querySelector("[data-cc-prev-focus]");
    if (prev) {
      prev.removeAttribute("data-cc-prev-focus");
      try { prev.focus(); } catch (e) {}
    }
  }

  function apply(choice) {
    if (gpcOrDnt() && choice === "accept") choice = "reject";
    write(choice);
    closeBox();
    if (choice === "accept") track("page_view");
  }

  function row(html) {
    return '<div class="cc-consent-row">' + html + "</div>";
  }

  function toggle(id, on, locked) {
    return (
      '<button type="button" class="cc-switch' + (on ? " is-on" : "") + (locked ? " is-locked" : "") +
      '" role="switch" aria-checked="' + (on ? "true" : "false") + '" id="' + id + '"' +
      (locked ? ' aria-disabled="true" disabled' : "") + '><span class="cc-switch-knob"></span></button>'
    );
  }

  function render(mode) {
    choosing = mode === "choose";
    if (!box && document.activeElement && document.activeElement !== document.body) {
      document.activeElement.setAttribute("data-cc-prev-focus", "1");
    }
    if (!box) {
      box = document.createElement("div");
      box.className = "cc-consent";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "false");
      box.setAttribute("aria-labelledby", "cc-consent-title");
      box.addEventListener("click", onClick);
      document.body.appendChild(box);
    }
    var blocked = gpcOrDnt();
    var current = read();
    var analyticsOn = !blocked && current === "accept";

    var copy;
    if (blocked) {
      copy = "Your browser asked us not to measure visits, so analytics stays off. Essential cookies still keep the site working and remember this choice.";
    } else if (choosing) {
      copy = "Essential cookies stay on so the site works. Analytics, if you allow it, counts visits and key actions on our own systems — no other companies.";
    } else {
      copy = "Essential cookies keep you signed in and remember this choice. With your OK, we also count visits on our own systems — no other companies. " +
        '<a href="privacy.html#cookies">Privacy</a>';
    }

    var actions;
    if (blocked) {
      actions =
        '<button type="button" class="btn btn-gold" data-consent="reject">OK</button>';
    } else if (choosing) {
      actions =
        '<button type="button" class="btn btn-ghost" data-consent="back">Back</button>' +
        '<button type="button" class="btn btn-gold" data-consent="save">Save choices</button>';
    } else {
      actions =
        '<button type="button" class="btn btn-ghost" data-consent="reject">Reject</button>' +
        '<button type="button" class="btn btn-ghost" data-consent="choose">Choose</button>' +
        '<button type="button" class="btn btn-gold" data-consent="accept">Accept</button>';
    }

    var panel = "";
    if (choosing && !blocked) {
      panel =
        '<div class="cc-consent-panel">' +
        row(
          '<div><p class="cc-opt-name">Essential</p><p class="cc-opt-help">Sign-in, security, and remembering your cookie choice.</p></div>' +
          toggle("cc-switch-essential", true, true)
        ) +
        row(
          '<div><p class="cc-opt-name">Analytics</p><p class="cc-opt-help">Page views, which stories land, and waitlist or checkout actions. Stored by us, with no raw IP address.</p></div>' +
          toggle("cc-switch-analytics", analyticsOn, false)
        ) +
        "</div>";
    }

    box.innerHTML =
      '<div class="cc-consent-card">' +
      '<p class="cc-consent-kicker">Cookies</p>' +
      '<h2 class="cc-consent-title" id="cc-consent-title">A few cookies, your call.</h2>' +
      '<p class="cc-consent-copy">' + copy + "</p>" +
      panel +
      '<div class="cc-consent-actions">' + actions + "</div>" +
      "</div>";

    /* Don't steal focus on first paint — a focus ring on Reject made the
       default banner look uneven. Focus only when the visitor opened it. */
    if (box.getAttribute("data-focus") === "1") {
      var first = box.querySelector("button:not([disabled])");
      if (first) first.focus();
    }
  }

  function onClick(ev) {
    var t = ev.target;
    if (!t) return;
    if (t.id === "cc-switch-analytics" || (t.closest && t.closest("#cc-switch-analytics"))) {
      ev.preventDefault();
      var sw = document.getElementById("cc-switch-analytics");
      if (!sw || sw.disabled) return;
      var on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", on ? "true" : "false");
      sw.classList.toggle("is-on", on);
      return;
    }
    var choice = t.getAttribute && t.getAttribute("data-consent");
    if (!choice) return;
    if (choice === "choose") {
      box.setAttribute("data-focus", "1");
      render("choose");
      return;
    }
    if (choice === "back") {
      box.setAttribute("data-focus", "1");
      render("banner");
      return;
    }
    if (choice === "save") {
      var sw = document.getElementById("cc-switch-analytics");
      var on = sw && sw.getAttribute("aria-checked") === "true";
      apply(on ? "accept" : "reject");
      return;
    }
    apply(choice);
  }

  function onKey(ev) {
    if (!box) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      if (choosing) render("banner");
    }
  }

  function openSettings(ev) {
    if (ev) ev.preventDefault();
    render("choose");
    if (box) box.setAttribute("data-focus", "1");
    var first = box && box.querySelector("button:not([disabled])");
    if (first) first.focus();
  }

  function start() {
    document.addEventListener("click", function (ev) {
      var link = ev.target && ev.target.closest && ev.target.closest(".js-cookie-settings");
      if (link) openSettings(ev);
    });
    document.addEventListener("keydown", onKey);
    if (gpcOrDnt()) {
      if (read() !== "reject") write("reject");
      /* Still offer a short notice once per session if they have not dismissed. */
      if (!read() || sessionStorage.getItem("cc_gpc_seen") !== "1") {
        try { sessionStorage.setItem("cc_gpc_seen", "1"); } catch (e) {}
        render("banner");
      }
      return;
    }
    var choice = read();
    if (choice === "accept") track("page_view");
    else if (!choice) render("banner");
  }

  window.CovenchainConsent = {
    get: read,
    allowed: analyticsAllowed,
    open: function () { render("choose"); },
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      document.cookie = KEY + "=; Path=/; Max-Age=0; SameSite=Lax; Secure";
      render("banner");
    }
  };
  window.CovenchainAnalytics = { track: track };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
