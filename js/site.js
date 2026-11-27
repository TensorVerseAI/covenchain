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
