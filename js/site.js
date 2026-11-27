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
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
        nav.classList.remove("is-open");
      });
    });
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
