/* We never host video or streams. YouTube links embed through youtube-nocookie; live links show a small
   picture-in-picture player where the platform allows embedding, else a link card, plus a copy block that
   sends viewers to the creator's own live and chat. */
(function () {
  var YT_ID = /^[A-Za-z0-9_-]{11}$/;
  var YT_HOSTS = { "youtube.com": 1, "www.youtube.com": 1, "m.youtube.com": 1, "youtu.be": 1 };
  var LIVE = {
    "tiktok.com": "TikTok", "www.tiktok.com": "TikTok", "m.tiktok.com": "TikTok",
    "youtube.com": "YouTube Live", "www.youtube.com": "YouTube Live", "m.youtube.com": "YouTube Live", "youtu.be": "YouTube Live",
    "twitch.tv": "Twitch", "www.twitch.tv": "Twitch", "m.twitch.tv": "Twitch",
    "kick.com": "Kick", "www.kick.com": "Kick",
    "x.com": "X", "twitter.com": "X",
    "instagram.com": "Instagram", "www.instagram.com": "Instagram",
    "facebook.com": "Facebook", "www.facebook.com": "Facebook", "fb.watch": "Facebook",
    "rumble.com": "Rumble"
  };
  function parse(url) { try { return new URL(String(url || "").trim()); } catch (e) { return null; } }

  function youtubeId(url) {
    var u = parse(url);
    if (!u || u.protocol !== "https:" || !YT_HOSTS[u.hostname.toLowerCase()]) return "";
    var id = "";
    if (u.hostname.toLowerCase() === "youtu.be") id = u.pathname.split("/")[1] || "";
    else if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
    else {
      var bits = u.pathname.split("/").filter(Boolean);
      if (bits.length >= 2 && /^(shorts|live|embed)$/.test(bits[0])) id = bits[1];
    }
    return YT_ID.test(id) ? id : "";
  }
  function youtubeEmbed(url) {
    var id = youtubeId(url);
    return id ? "https://www.youtube-nocookie.com/embed/" + id + "?rel=0" : "";
  }

  function liveInfo(url) {
    var u = parse(url);
    if (!u || u.protocol !== "https:") return null;
    var host = u.hostname.toLowerCase();
    var platform = LIVE[host];
    if (!platform) {
      // Any other https site is fine when the creator chose to share it (the server checked it). No embed, link only.
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || /^\d+(\.\d+){3}$/.test(host) || u.username || u.password) return null;
      return { url: u.href, platform: "Other site", embed: "", handle: "", known: false, host: host };
    }
    var embed = "";
    var parent = location.hostname || "covenchain.xyz";
    var bits = u.pathname.split("/").filter(Boolean);
    if (platform === "YouTube Live") {
      var id = youtubeId(url);
      if (id) embed = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&mute=1";
    } else if (platform === "Twitch" && bits[0] && /^[A-Za-z0-9_]{3,25}$/.test(bits[0])) {
      embed = "https://player.twitch.tv/?channel=" + encodeURIComponent(bits[0]) + "&parent=" + encodeURIComponent(parent) + "&muted=true";
    } else if (platform === "Kick" && bits[0] && /^[A-Za-z0-9_-]{2,30}$/.test(bits[0])) {
      embed = "https://player.kick.com/" + encodeURIComponent(bits[0]) + "?muted=true";
    }
    var handle = bits[0] && bits[0].charAt(0) === "@" ? bits[0] : (bits[0] || "");
    return { url: u.href, platform: platform, embed: embed, handle: handle, known: true, host: host };
  }

  function liveCopy(name, info) {
    var who = name ? name + "'s creator" : "the creator";
    return "We're live on " + info.platform + "! Join the chat and follow " + who + " there: " + info.url;
  }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  function copyBlock(label, text) {
    var wrap = el("div");
    var head = el("div", "copy-head");
    head.appendChild(el("span", "", label));
    var btn = el("button", "", "Copy");
    btn.type = "button";
    btn.setAttribute("aria-label", "Copy " + label.toLowerCase());
    btn.setAttribute("aria-live", "polite");
    btn.addEventListener("click", async function () {
      try {
        if (!navigator.clipboard) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(text);
        btn.textContent = "Copied";
      } catch (err) {
        var range = document.createRange();
        range.selectNodeContents(wrap.querySelector(".copy-block"));
        var selection = window.getSelection();
        selection.removeAllRanges(); selection.addRange(range);
        btn.textContent = document.execCommand("copy") ? "Copied" : "Text selected";
      }
      setTimeout(function () { btn.textContent = "Copy"; }, 1900);
    });
    head.appendChild(btn);
    wrap.appendChild(head);
    wrap.appendChild(el("div", "copy-block", text));
    return wrap;
  }

  function iframe(src, title) {
    var box = el("div", "embed-frame");
    var f = document.createElement("iframe");
    f.src = src;
    f.title = title;
    f.loading = "lazy";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.setAttribute("allowfullscreen", "");
    box.appendChild(f);
    return box;
  }

  function showPip(name, url) {
    var info = liveInfo(url);
    if (!info) return null;
    var old = document.querySelector(".pip");
    if (old) old.remove();
    var pip = el("aside", "pip");
    pip.setAttribute("aria-label", (name || "Creator") + " live on " + info.platform);
    var bar = el("div", "pip-bar");
    var label = el("span");
    label.appendChild(el("span", "live-badge", "LIVE"));
    label.appendChild(document.createTextNode((name || "Creator") + " on " + info.platform));
    var close = el("button", "", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close live player");
    close.addEventListener("click", function () { pip.remove(); });
    bar.appendChild(label);
    bar.appendChild(close);
    pip.appendChild(bar);
    if (info.embed) pip.appendChild(iframe(info.embed, (name || "Creator") + " live"));
    else {
      var card = el("div", "pip-card");
      card.appendChild(el("p", "", info.platform + " lives stay on " + info.platform + ". Tap in to watch and chat."));
      var go = el("a", "btn btn-gold", "Watch live on " + info.platform);
      go.href = info.url; go.target = "_blank"; go.rel = "noopener";
      card.appendChild(go);
      pip.appendChild(card);
    }
    pip.appendChild(copyBlock("Join the chat", liveCopy(name, info)));
    var open = el("a", "btn btn-ghost", "Join their chat on " + info.platform);
    open.href = info.url; open.target = "_blank"; open.rel = "noopener";
    open.style.margin = "0 0.6rem 0.7rem"; open.style.display = "flex";
    pip.appendChild(open);
    document.body.appendChild(pip);
    return pip;
  }

  window.CCMedia = { youtubeId: youtubeId, youtubeEmbed: youtubeEmbed, liveInfo: liveInfo, liveCopy: liveCopy, showPip: showPip, copyBlock: copyBlock, iframe: iframe };
})();
