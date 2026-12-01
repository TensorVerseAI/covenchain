(() => {
  const API = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com";
  const params = new URLSearchParams(location.search);
  const id = params.get("id") || "";
  const statusEl = document.getElementById("coin-status");
  const body = document.getElementById("coin-body");
  if (!id) {
    statusEl.textContent = "Missing coin id.";
    statusEl.classList.add("is-err");
    return;
  }
  fetch(API + "/coins/" + encodeURIComponent(id), { headers: { accept: "application/json" } })
    .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
    .then(({ ok, data }) => {
      if (!ok || !data || !data.id) {
        statusEl.textContent = data && data.error ? data.error : "Coin not found.";
        statusEl.classList.add("is-err");
        return;
      }
      document.title = (data.name || "Coin") + " — Covenchain";
      document.getElementById("coin-name").textContent = data.name || "Coin";
      document.getElementById("coin-tagline").textContent = data.tagline || data.description || "";
      document.getElementById("coin-ticker").textContent = data.symbol ? "$" + data.symbol : "";
      const start = data.starting_amount_usd != null ? data.starting_amount_usd : data.startingAmountUsd;
      if (start != null && start !== "") {
        const n = Number(start);
        if (Number.isFinite(n)) {
          const el = document.getElementById("starting-amount");
          el.hidden = false;
          el.textContent = "Starting amount: $" + n.toFixed(2);
        }
      }
      document.getElementById("coin-story").textContent = data.story || "";
      if (data.iconUrl) {
        const icon = document.getElementById("coin-icon");
        icon.src = data.iconUrl;
        icon.alt = data.name || "";
        icon.hidden = false;
      }
      const posts = Array.isArray(data.posts) ? data.posts : [];
      const postBox = document.getElementById("coin-posts");
      posts.forEach((post) => {
        const p = document.createElement("p");
        p.textContent = typeof post === "string" ? post : post.text || "";
        if (p.textContent) postBox.appendChild(p);
      });
      if (data.videoUrl) {
        const live = document.getElementById("coin-live");
        live.hidden = false;
        const a = document.createElement("a");
        a.href = data.videoUrl;
        a.textContent = data.live ? "Watch live video" : "Watch video";
        a.rel = "noopener";
        live.appendChild(a);
      }
      const links = document.getElementById("coin-links");
      (data.links || []).forEach((link) => {
        if (!link || !link.url) return;
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = link.url;
        a.rel = "noopener";
        a.textContent = link.label || link.platform || link.url;
        li.appendChild(a);
        links.appendChild(li);
      });
      statusEl.textContent = data.status === "prelaunch" ? "Founder coin — listed in the public app feed when the app launches." : "";
      body.hidden = false;
    })
    .catch(() => {
      statusEl.textContent = "Could not load this coin.";
      statusEl.classList.add("is-err");
    });
})();
