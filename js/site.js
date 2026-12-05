(function () {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      nav.classList.toggle("is-open", !open);
    });
    function closeMenu() {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
      nav.classList.remove("is-open");
      var dropBtn = nav.querySelector(".nav-drop-toggle");
      var dropList = nav.querySelector(".nav-drop-list");
      if (dropBtn) dropBtn.setAttribute("aria-expanded", "false");
      if (dropList) dropList.hidden = true;
    }
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
    var dropBtn = nav.querySelector(".nav-drop-toggle");
    var dropList = nav.querySelector(".nav-drop-list");
    if (dropBtn && dropList) {
      dropBtn.addEventListener("click", function (e) {
        e.preventDefault();
        var open = dropBtn.getAttribute("aria-expanded") === "true";
        dropBtn.setAttribute("aria-expanded", String(!open));
        dropList.hidden = open;
      });
    }
  }

  const tabs = document.querySelectorAll(".layer-btn");
  const panels = document.querySelectorAll(".layer-panel");
  if (!tabs.length) return;

  function showLayer(id, setHash) {
    tabs.forEach(function (tab) {
      const on = tab.getAttribute("data-layer") === id;
      tab.setAttribute("aria-selected", String(on));
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.id !== "layer-" + id;
    });
    if (setHash) {
      history.replaceState(null, "", "#" + id);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      showLayer(tab.getAttribute("data-layer"), true);
    });
  });

  function applyHash() {
    const initial = (location.hash || "#simple").replace("#", "");
    const known = { simple: 1, medium: 1, deep: 1 };
    showLayer(known[initial] ? initial : "simple", false);
  }
  window.addEventListener("hashchange", applyHash);
  applyHash();
})();

/* Buttery layer: scroll progress, header state, staggered reveals. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var bar = document.querySelector(".progress");
  var header = document.querySelector(".site-header");
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? h.scrollTop / max : 0;
    if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (header) header.classList.toggle("is-scrolled", h.scrollTop > 8);
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  var items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-in"); });
    return;
  }
  // stagger siblings that share a parent
  var groups = new Map();
  items.forEach(function (el) {
    var list = groups.get(el.parentNode) || [];
    el.style.setProperty("--d", Math.min(list.length * 0.08, 0.4) + "s");
    list.push(el);
    groups.set(el.parentNode, list);
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  items.forEach(function (el) { io.observe(el); });
})();


/* Early-access waitlist. Posts to the Covenchain ledger waitlist API. */
(function () {
  var form = document.querySelector("#waitlistForm");
  if (!form) return;
  var status = document.querySelector("#waitlistStatus");
  var endpoint = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com/waitlist";
  var soon = "Sorry, that didn’t go through. Please try again in a moment.";

  function say(msg, kind) {
    if (!status) return;
    status.textContent = msg;
    status.className = "waitlist-status" + (kind ? " " + kind : "");
  }


  var joined = document.querySelector("#waitlistJoined");
  function showJoined() {
    if (!joined) return;
    joined.hidden = false;
    try { joined.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (err) {}
  }
  if (/(?:^|[?&])joined=1(?:&|$)/.test(location.search)) {
    showJoined();
  }

  var started = false;
  function markStarted() {
    if (started) return;
    started = true;
    try { window.CovenchainAnalytics && CovenchainAnalytics.track("waitlist_signup_started"); } catch (err) {}
  }
  form.addEventListener("focusin", markStarted);
  form.addEventListener("input", markStarted);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    if ((data.get("company") || "").toString().trim()) {
      say("Thanks. You’re on the list.");
      form.reset();
      return;
    }
    var email = (data.get("email") || "").toString().trim();
    var name = (data.get("name") || "").toString().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      say("Please enter a valid email.", "is-err");
      return;
    }
    var btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    say("Sending…");
    fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email: email, name: name }),
      mode: "cors",
      cache: "no-store",
    }).then(function (res) {
      if (!res.ok) throw new Error("not-live");
      return res.json().catch(function () { return { ok: true }; });
    }).then(function (body) {
      if (!body || body.ok !== true) throw new Error("not-live");
      say("Thanks. You’re on the list. Check your email to make your coin.");
      try { window.CovenchainAnalytics && CovenchainAnalytics.track("waitlist_signup_submitted"); } catch (err) {}
      form.reset();
      showJoined();
    }).catch(function () {
      say(soon, "is-soon");
    }).then(function () {
      if (btn) btn.disabled = false;
    });
  });
})();


/* One-tap copy blocks for npx covenchain and ready-to-paste prompts. */
(function () {
  function textFrom(btn) {
    var t = btn.getAttribute("data-copy");
    if (t) return t;
    var block = btn.closest(".copy-block");
    var code = block && block.querySelector("code");
    return code ? code.textContent : "";
  }
  function write(text) {
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand("copy")) resolve();
        else reject(new Error("copy"));
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(ta);
    });
  }
  document.querySelectorAll(".btn-copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = textFrom(btn);
      if (!text) return;
      write(text).then(function () {
        var old = btn.getAttribute("data-label") || btn.textContent || "Copy";
        btn.setAttribute("data-label", old);
        btn.textContent = "Copied";
        btn.classList.add("is-copied");
        window.setTimeout(function () {
          btn.textContent = old;
          btn.classList.remove("is-copied");
        }, 1600);
      }).catch(function () {
        btn.textContent = "Copy failed";
        window.setTimeout(function () {
          btn.textContent = btn.getAttribute("data-label") || "Copy";
        }, 1600);
      });
    });
  });
})();


/* Resend a lost coin key. Same public reply whether or not the address has a paid unused coin. Never shows the key. */
(function () {
  var form = document.querySelector("#resendKeyForm");
  if (!form) return;
  var status = document.querySelector("#resendKeyStatus");
  var endpoint = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com/waitlist/resend-key";
  var neutral = "If this address has a paid coin that hasn’t been created yet, a new key is on its way. Check your inbox and your spam folder.";
  var soon = "Sorry, that didn’t go through. Please try again in a moment.";

  function say(msg, kind) {
    if (!status) return;
    status.textContent = msg;
    status.className = "waitlist-status" + (kind ? " " + kind : "");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    if ((data.get("company") || "").toString().trim()) {
      say(neutral);
      form.reset();
      return;
    }
    var email = (data.get("email") || "").toString().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      say("Please enter a valid email.", "is-err");
      return;
    }
    var btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    say("Sending…");
    fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email: email }),
      mode: "cors",
      cache: "no-store",
    }).then(function (res) {
      if (res.status === 429) throw new Error("limited");
      if (!res.ok) throw new Error("not-live");
      return res.json().catch(function () { return { ok: true }; });
    }).then(function (body) {
      if (!body || body.ok !== true) throw new Error("not-live");
      say((body.message && typeof body.message === "string") ? body.message : neutral);
      try { window.CovenchainAnalytics && CovenchainAnalytics.track("resend_key"); } catch (err) {}
      form.reset();
    }).catch(function (err) {
      say(err && err.message === "limited" ? "Please wait and try again later." : soon, "is-soon");
    }).then(function () {
      if (btn) btn.disabled = false;
    });
  });
})();


/* FAQ opens: hash, "Read the FAQ" links, and tapping a question heading. */
(function () {
  var sent = {};
  function trackFaq(from) {
    var key = from || "faq";
    if (sent[key]) return;
    sent[key] = true;
    try { window.CovenchainAnalytics && CovenchainAnalytics.track("faq_open"); } catch (err) {}
  }
  function fromHash() {
    if ((location.hash || "").replace(/^#/, "") === "faq") trackFaq("hash");
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var link = t.closest('a[href*="#faq"]');
    if (link) {
      trackFaq("link");
      return;
    }
    var heading = t.closest("#faq h3");
    if (heading) trackFaq("heading:" + (heading.textContent || "").slice(0, 80));
  });
  window.addEventListener("hashchange", fromHash);
  fromHash();
  var section = document.querySelector("#faq");
  if (section && "IntersectionObserver" in window) {
    var seen = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (seen || !entry.isIntersecting || entry.intersectionRatio < 0.35) return;
        seen = true;
        trackFaq("view");
        io.disconnect();
      });
    }, { threshold: 0.35 });
    io.observe(section);
  }
})();
