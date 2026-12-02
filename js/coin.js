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
      (function () {
        var H = window.CovenchainHashtags;
        var tag = H && H.resolveCoinHashtag ? H.resolveCoinHashtag(data) : "";
        var page = "https://covenchain.xyz/coin.html?id=" + encodeURIComponent(data.id);
        var share = H && H.shareText ? H.shareText({ name: data.name, hashtag: tag, url: page }) : tag;
        var team = H && H.teamInviteText ? H.teamInviteText({ name: data.name, hashtag: tag, url: page }) : tag;
        var tagEl = document.getElementById("coin-hashtag");
        var block = document.getElementById("coin-share-block");
        var shareEl = document.getElementById("coin-share-text");
        var teamEl = document.getElementById("coin-team-text");
        if (tag && tagEl) {
          tagEl.hidden = false;
          tagEl.textContent = tag;
        }
        if (tag && block && shareEl && teamEl) {
          block.hidden = false;
          shareEl.textContent = share;
          teamEl.textContent = team;
          function bindCopy(btnId, text) {
            var btn = document.getElementById(btnId);
            if (!btn) return;
            btn.addEventListener("click", function () {
              var done = function () { btn.textContent = "Copied"; };
              if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(done).catch(function () {});
              } else {
                done();
              }
            });
          }
          bindCopy("coin-share-copy", share);
          bindCopy("coin-team-copy", team);
          var ideEl = document.getElementById("coin-ide-text");
          if (ideEl && H && H.ideOpenPrompt) {
            var idePrompt = H.ideOpenPrompt({ name: data.name, id: data.id, hashtag: tag });
            ideEl.textContent = idePrompt;
            bindCopy("coin-ide-copy", idePrompt);
          }
        }
      })();
      const start = data.starting_amount_usd != null ? data.starting_amount_usd : data.startingAmountUsd;
      if (start != null && start !== "") {
        const n = Number(start);
        if (Number.isFinite(n)) {
          const el = document.getElementById("starting-amount");
          el.hidden = false;
          el.textContent = "Starting amount: $" + n.toFixed(2);
        }
      }
      if (data.supply && window.CCSupply) {
        const sp = document.getElementById("coin-supply");
        sp.hidden = false;
        sp.textContent = "Supply: " + window.CCSupply.format(data.supply) + " coins (set by the creator, fixed)";
      }
      // "Want to see them?" opens wherever the creator streams. The creator agreed to share the link; https only.
      if (data.liveUrl && /^https:\/\//i.test(data.liveUrl)) {
        const watch = document.getElementById("coin-watch");
        let host = "";
        try { host = new URL(data.liveUrl).hostname.replace(/^www\./, ""); } catch (e) { host = ""; }
        if (host) {
          watch.hidden = false;
          const b = document.createElement("a");
          b.className = "btn btn-gold";
          b.href = data.liveUrl;
          b.target = "_blank";
          b.rel = "noopener noreferrer nofollow";
          b.textContent = "Want to see them?";
          watch.appendChild(b);
          const note = document.createElement("span");
          note.className = "opt";
          note.textContent = data.livePlatform && data.liveKnown !== false ? " Opens " + data.livePlatform + "." : " Opens " + host + ", a site Covenchain does not run.";
          watch.appendChild(note);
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
      statusEl.textContent = "This coin didn’t load.";
      statusEl.classList.add("is-err");
    });
})();
