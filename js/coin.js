(() => {
  const API = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com";
  const params = new URLSearchParams(location.search);
  const id = params.get("id") || "";
  const statusEl = document.getElementById("coin-status");
  const body = document.getElementById("coin-body");
  // Coin records are creator content, including records written by older clients.
  function publicUrl(value) {
    if (typeof value !== "string" || /[\u0000-\u0020\u007f]/.test(value)) return null;
    try {
      const url = new URL(value);
      return (url.protocol === "https:" || url.protocol === "http:") &&
        url.hostname && !url.username && !url.password ? url : null;
    } catch (e) { return null; }
  }
  const socialHosts = {
    x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com"],
    facebook: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch"],
    youtube: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
    telegram: ["t.me", "telegram.me", "www.telegram.me"]
  };
  const socialLabels = { x: "X", facebook: "Facebook", youtube: "YouTube", telegram: "Telegram" };
  function linkLabel(link, url) {
    const platform = String(link.platform || link.label || "").toLowerCase();
    if (socialHosts[platform] && socialHosts[platform].includes(url.hostname)) return socialLabels[platform];
    return platform === "website" ? "Website" : "External site";
  }
  function externalLink(url, label) {
    const a = document.createElement("a");
    a.href = url.href;
    a.textContent = label + " · " + url.host;
    a.target = "_blank";
    a.rel = "noopener noreferrer nofollow ugc";
    return a;
  }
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
      // Show the destination itself; a creator-supplied platform name is not proof of its host.
      const liveUrl = publicUrl(data.liveUrl);
      if (liveUrl && liveUrl.protocol === "https:") {
        const watch = document.getElementById("coin-watch");
        watch.hidden = false;
        const b = externalLink(liveUrl, "Want to see them?");
        b.className = "btn btn-gold";
        watch.appendChild(b);
        const note = document.createElement("span");
        note.className = "opt";
        note.textContent = " Opens the creator’s link on " + liveUrl.host + ", a site Covenchain does not run.";
        watch.appendChild(note);
      }
      document.getElementById("coin-story").textContent = data.story || "";
      const iconUrl = publicUrl(data.iconUrl);
      if (iconUrl) {
        const icon = document.getElementById("coin-icon");
        icon.src = iconUrl.href;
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
      const videoUrl = publicUrl(data.videoUrl);
      if (videoUrl) {
        const live = document.getElementById("coin-live");
        live.hidden = false;
        const a = externalLink(videoUrl, data.live ? "Watch live video" : "Watch video");
        live.appendChild(a);
      }
      const links = document.getElementById("coin-links");
      (Array.isArray(data.links) ? data.links : []).forEach((link) => {
        const url = link && publicUrl(link.url);
        if (!url) return;
        const li = document.createElement("li");
        const a = externalLink(url, linkLabel(link, url));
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
