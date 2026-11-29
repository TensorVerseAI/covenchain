/* Covenchain — discover, guided create-a-coin, and wallet connect.
   No custody. No on-site buy. No invented market numbers. */
(function () {
  "use strict";

  var PROFILES = "https://api.dexscreener.com/token-profiles/latest/v1";
  var BOOSTS = "https://api.dexscreener.com/token-boosts/top/v1";
  var TOKEN_META = "https://api.dexscreener.com/tokens/v1/solana/";
  var TIMEOUT_MS = 8000;
  var FORBIDDEN = ["priceUsd", "fdv", "liquidity", "volume", "marketCap", "priceNative", "priceChange", "txns"];

  var EXAMPLE_COINS = [
    {
      id: "example-moonbotz",
      name: "MoonBotz",
      symbol: "",
      tagline: "Example Covenchain coin. Click through and the MoonBotz site would be its home, once that site is up.",
      iconUrl: "",
      links: [{ label: "MoonBotz site", url: "", kind: "home", pending: true }],
      source: "example",
      badge: "Example · launching soon",
      example: true
    }
  ];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function stripForbidden(obj) {
    if (!obj || typeof obj !== "object") return obj;
    FORBIDDEN.forEach(function (k) { if (k in obj) delete obj[k]; });
    return obj;
  }

  function fetchJson(url) {
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
    return fetch(url, { signal: ctrl.signal, cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).finally(function () { clearTimeout(t); });
  }

  function iconSrc(icon) {
    if (!icon) return "";
    if (/^https?:\/\//i.test(icon)) return icon;
    return "https://cdn.dexscreener.com/cms/images/" + encodeURIComponent(icon) +
      "?width=64&height=64&fit=crop&quality=95&format=auto";
  }

  function linkLabel(link) {
    if (link.label) return link.label;
    if (link.type) {
      var t = String(link.type).toLowerCase();
      if (t === "twitter") return "X";
      if (t === "telegram") return "Telegram";
      if (t === "website" || t === "site") return "Website";
      return link.type;
    }
    try {
      return new URL(link.url).hostname.replace(/^www\./, "");
    } catch (e) {
      return "Page";
    }
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); }
    catch (e) { return url || ""; }
  }

  function shortAddr(id) {
    if (!id || id.length < 10) return id || "";
    return id.slice(0, 4) + "…" + id.slice(-4);
  }

  function nameFromProfile(p) {
    var desc = (p.description || "").trim();
    var symbol = "";
    var name = "";
    if (desc) {
      symbol = (desc.split(/\s+/)[0] || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();
      name = desc.split(/[.!\n]/)[0].trim().slice(0, 48) || desc.slice(0, 48);
    }
    if (!name) name = "Solana token " + shortAddr(p.tokenAddress || "");
    return { name: name, symbol: symbol, tagline: desc || "Solana coin via DexScreener. Not on Covenchain yet." };
  }

  function mapDex(profiles, boosts) {
    var list = Array.isArray(profiles) ? profiles : [];
    var boostList = Array.isArray(boosts) ? boosts : [];
    var boostOrder = boostList
      .filter(function (b) { return b.chainId === "solana" && b.tokenAddress; })
      .map(function (b) { return b.tokenAddress; });
    var boosted = {};
    boostOrder.forEach(function (addr, i) { boosted[addr] = i; });

    var coins = list.filter(function (p) { return p.chainId === "solana" && p.tokenAddress; }).map(function (p) {
      var meta = nameFromProfile(p);
      var links = (p.links || []).filter(function (l) { return l && l.url; }).map(function (l) {
        return { label: linkLabel(l), url: l.url, kind: (l.type || "page") };
      });
      if (p.url) links.unshift({ label: "DexScreener", url: p.url, kind: "venue" });
      var coin = {
        id: p.tokenAddress,
        name: meta.name,
        symbol: meta.symbol,
        tagline: meta.tagline,
        iconUrl: iconSrc(p.icon),
        links: links,
        source: "dexscreener",
        badge: "Solana · DexScreener · not on Covenchain yet",
        example: false,
        venueUrl: p.url || "",
        boosted: Object.prototype.hasOwnProperty.call(boosted, p.tokenAddress)
      };
      return stripForbidden(coin);
    });

    coins.sort(function (a, b) {
      var am = a.boosted ? 0 : 1;
      var bm = b.boosted ? 0 : 1;
      if (am !== bm) return am - bm;
      return a.name.localeCompare(b.name);
    });
    return coins;
  }

  function enrichNames(coins) {
    var need = coins.filter(function (c) { return !c.example; }).slice(0, 18);
    if (!need.length) return Promise.resolve(coins);
    return Promise.all(need.map(function (coin) {
      return fetchJson(TOKEN_META + encodeURIComponent(coin.id)).then(function (data) {
        var row = Array.isArray(data) ? data[0] : data;
        var base = row && row.baseToken;
        if (base && (base.name || base.symbol)) {
          if (base.name) coin.name = String(base.name).slice(0, 48);
          if (base.symbol) coin.symbol = String(base.symbol).slice(0, 12);
        }
      }).catch(function () { /* keep description fallback */ });
    })).then(function () { return coins; });
  }

  /* —— Discover —— */
  var discoverState = { solana: [], status: "loading", error: false };

  function coinIconHtml(coin) {
    if (coin.iconUrl) {
      return '<img class="coin-card-icon" src="' + escapeAttr(coin.iconUrl) + '" alt="" width="48" height="48">';
    }
    var letters = (coin.symbol || coin.name || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "?";
    return '<div class="coin-card-fallback" aria-hidden="true">' + escapeHtml(letters) + "</div>";
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function escapeAttr(s) { return escapeHtml(s); }

  function renderCoinCard(coin) {
    var same = coin.symbol && coin.name && coin.symbol.toLowerCase() === coin.name.toLowerCase();
    var sym = (coin.symbol && !same) ? '<span class="coin-sym">' + escapeHtml(coin.symbol) + "</span>" : "";
    var badgeClass = coin.example ? "is-example" : "is-live";
    return (
      '<button type="button" class="coin-card" data-coin-id="' + escapeAttr(coin.id) + '">' +
        coinIconHtml(coin) +
        '<div class="coin-card-body">' +
          "<h3>" + escapeHtml(coin.name) + sym + "</h3>" +
          "<p>" + escapeHtml(coin.tagline) + "</p>" +
          '<span class="coin-badge ' + badgeClass + '">' + escapeHtml(coin.badge) + "</span>" +
        "</div>" +
      "</button>"
    );
  }

  function allCoins() {
    return EXAMPLE_COINS.concat(discoverState.solana || []);
  }

  function findCoin(id) {
    var list = allCoins();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function renderDiscover() {
    var status = $("#discoverStatus");
    var covenGrid = $("#discoverCovenGrid");
    var solGrid = $("#discoverSolGrid");
    var solWrap = $("#discoverSolGroup");
    if (covenGrid) {
      covenGrid.innerHTML = EXAMPLE_COINS.map(renderCoinCard).join("");
    }
    if (status) {
      status.className = "discover-status";
      if (discoverState.status === "loading") {
        status.textContent = "Loading live Solana coins from DexScreener…";
      } else if (discoverState.error) {
        status.classList.add("is-fallback");
        status.textContent = "Couldn’t load live Solana coins. Showing labeled example data only — no live market figures.";
      } else {
        status.classList.add("is-live");
        status.textContent = "Live Solana coins via DexScreener. These are not on Covenchain yet. No prices are shown here.";
      }
    }
    if (solGrid && solWrap) {
      if (discoverState.solana.length) {
        solWrap.hidden = false;
        solGrid.innerHTML = discoverState.solana.map(renderCoinCard).join("");
      } else if (discoverState.status !== "loading") {
        solWrap.hidden = true;
        solGrid.innerHTML = "";
      }
    }
  }

  function loadDiscover() {
    renderDiscover();
    return Promise.all([fetchJson(PROFILES), fetchJson(BOOSTS)]).then(function (pair) {
      var coins = mapDex(pair[0], pair[1]);
      return enrichNames(coins).then(function (enriched) {
        discoverState.solana = enriched;
        discoverState.status = "live";
        discoverState.error = false;
        renderDiscover();
      });
    }).catch(function () {
      discoverState.solana = [];
      discoverState.status = "fallback";
      discoverState.error = true;
      renderDiscover();
    });
  }

  /* —— Page strip —— */
  function pageStripHtml(links) {
    if (!links || !links.length) return "";
    return '<div class="page-strip" role="list">' + links.map(function (l) {
      var cls = "page-chip" + (l.kind === "home" ? " is-home" : "");
      var homeWord = l.homeKind === "facebook" ? "My Facebook first" : (l.kind === "home" ? "Primary home" : (l.pending ? "Launching soon" : linkLabel(l)));
      var href = l.url ? ' href="' + escapeAttr(l.url) + '" target="_blank" rel="noopener noreferrer"' : "";
      var tag = l.url ? "a" : "div";
      var host = l.pending ? "Not live yet" : (l.url ? hostOf(l.url) : "No link yet");
      return "<" + tag + ' class="' + cls + '" role="listitem"' + href + ">" +
        "<strong>" + escapeHtml(l.label || homeWord) + "</strong>" +
        "<span>" + escapeHtml(l.kind === "home" ? homeWord + (host ? " · " + host : "") : host) + "</span>" +
        "</" + tag + ">";
    }).join("") + "</div>";
  }

  /* —— Wallet + buy handoff —— */
  var walletState = { address: "", providerName: "" };

  function getWalletProvider() {
    if (window.solana && (window.solana.isPhantom || window.solana.connect)) {
      return { name: window.solana.isPhantom ? "Phantom" : "Solana wallet", provider: window.solana };
    }
    if (window.solflare && window.solflare.connect) {
      return { name: "Solflare", provider: window.solflare };
    }
    if (window.backpack && window.backpack.connect) {
      return { name: "Backpack", provider: window.backpack };
    }
    return null;
  }

  function renderWallet() {
    var status = $("#walletStatus");
    var connectBtn = $("#walletConnectBtn");
    var disconnectBtn = $("#walletDisconnectBtn");
    if (!status) return;
    if (walletState.address) {
      status.innerHTML = "Connected to " + escapeHtml(walletState.providerName || "your wallet") +
        " as <code>" + escapeHtml(shortAddr(walletState.address)) + "</code>. Your keys stay in your wallet. Covenchain never holds them, and this site cannot buy or sell for you.";
      if (connectBtn) connectBtn.hidden = true;
      if (disconnectBtn) disconnectBtn.hidden = false;
    } else {
      status.textContent = "No wallet is connected. When you connect, the keys stay in your wallet. Covenchain never holds them. Any purchase happens only in your own wallet, or on a venue you choose.";
      if (connectBtn) connectBtn.hidden = false;
      if (disconnectBtn) disconnectBtn.hidden = true;
    }
  }

  function connectWallet() {
    var status = $("#walletStatus");
    var found = getWalletProvider();
    if (!found) {
      if (status) {
        status.textContent = "No wallet showed up in this browser. Install or open a wallet you already use (Phantom is one that works with Solana), then come back and connect. Buying still happens in that wallet or on a venue you choose — not on this site.";
      }
      return;
    }
    Promise.resolve(found.provider.connect()).then(function (res) {
      var key = res && res.publicKey ? String(res.publicKey) : "";
      if (!key && found.provider.publicKey) key = String(found.provider.publicKey);
      walletState.address = key;
      walletState.providerName = found.name;
      renderWallet();
    }).catch(function (err) {
      if (status) {
        var msg = (err && err.code === 4001) ? "Connection was cancelled in your wallet." :
          "Couldn’t connect. You can open your wallet app yourself — this site won’t buy or hold anything for you.";
        status.textContent = msg;
      }
    });
  }

  function disconnectWallet() {
    var found = getWalletProvider();
    if (found && found.provider.disconnect) {
      try { found.provider.disconnect(); } catch (e) {}
    }
    walletState.address = "";
    walletState.providerName = "";
    renderWallet();
  }

  function openHandoff(coin) {
    var dialog = $("#buyHandoff");
    if (!dialog || !coin) return;
    $("#handoffTitle").textContent = coin.example ? (coin.name + " isn’t live to buy") : ("Buy " + coin.name + " in your own wallet");
    var body = $("#handoffBody");
    var actions = $("#handoffActions");
    if (coin.example) {
      body.innerHTML = "<p>This is a labeled example, not a live market. On-chain launch isn’t open yet, so there’s nothing to buy here. When a coin like this is live, any purchase will happen in your own wallet or on a venue you choose. Covenchain never holds your keys or your money.</p>";
      actions.innerHTML = '<button type="button" class="btn btn-ghost" data-close-handoff>Close</button>';
    } else {
      body.innerHTML = "<p>Covenchain doesn’t sell coins, and this site has no buy button. If you want to buy this Solana coin, do it in your own wallet or on a venue you choose — DexScreener is one place people already use. Covenchain never holds your keys or your money.</p>";
      var bits = '<button type="button" class="btn btn-ghost" data-close-handoff>Close</button>';
      if (coin.venueUrl) {
        bits += '<a class="btn btn-gold" href="' + escapeAttr(coin.venueUrl) + '" target="_blank" rel="noopener noreferrer">Open DexScreener</a>';
      }
      actions.innerHTML = bits;
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function openCoin(coin) {
    var dialog = $("#coinDetail");
    if (!dialog || !coin) return;
    var home = (coin.links || []).filter(function (l) { return l.kind === "home" || l.kind === "venue" || l.url; });
    // Put a pending home first for examples; venue/pages after.
    $("#coinDetailTitle").textContent = coin.name + (coin.symbol ? " · " + coin.symbol : "");
    $("#coinDetailBody").innerHTML =
      "<p>" + escapeHtml(coin.tagline) + "</p>" +
      '<p><span class="coin-badge ' + (coin.example ? "is-example" : "is-live") + '">' + escapeHtml(coin.badge) + "</span></p>" +
      pageStripHtml(coin.links) +
      (coin.example
        ? "<p>When the MoonBotz site is up, this card will take you there.</p>"
        : "<p>Hashtags and linked pages on Covenchain coins help them show up in trending. This Solana listing is from DexScreener, not from Covenchain.</p>");
    var actions = $("#coinDetailActions");
    var bits = '<button type="button" class="btn btn-ghost" data-close-detail>Close</button>';
    if (coin.example) {
      bits += '<button type="button" class="btn btn-gold" data-handoff-id="' + escapeAttr(coin.id) + '">Buy in your wallet</button>';
    } else {
      bits += '<button type="button" class="btn btn-gold" data-handoff-id="' + escapeAttr(coin.id) + '">Buy in your wallet</button>';
      if (coin.venueUrl) {
        bits += '<a class="btn btn-ghost" href="' + escapeAttr(coin.venueUrl) + '" target="_blank" rel="noopener noreferrer">Open venue</a>';
      }
    }
    actions.innerHTML = bits;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function closeDialog(el) {
    if (!el) return;
    if (typeof el.close === "function") el.close();
    else el.removeAttribute("open");
  }

  /* —— Create-a-coin wizard —— */
  var create = {
    step: 1,
    name: "",
    ticker: "",
    homeKind: "",
    homeUrl: "",
    hashtag: "",
    images: [],
    pages: []
  };
  var MAX_IMAGES = 6;

  function normalizeHash(raw) {
    var t = String(raw || "").trim().replace(/^#+/, "");
    t = t.replace(/\s+/g, "");
    return t ? "#" + t : "";
  }

  function validUrl(value) {
    var v = String(value || "").trim();
    if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try {
      var u = new URL(v);
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      return u.href;
    } catch (e) {
      return "";
    }
  }

  function looksLikeFacebook(url) {
    try { return /(^|\.)facebook\.com$/i.test(new URL(url).hostname); }
    catch (e) { return /facebook\.com/i.test(url || ""); }
  }

  function setCreateError(msg) {
    $$(".create-error").forEach(function (el) { el.textContent = msg || ""; });
  }

  function readFieldsFromDom() {
    var name = $("#coinName");
    var ticker = $("#coinTicker");
    var url = $("#homeUrl");
    var tag = $("#coinHashtag");
    if (name) create.name = name.value.trim();
    if (ticker) create.ticker = ticker.value.trim().replace(/^\$/, "").toUpperCase().slice(0, 12);
    if (url) create.homeUrl = url.value.trim();
    if (tag) create.hashtag = normalizeHash(tag.value);
  }

  function syncFieldsToDom() {
    var name = $("#coinName");
    var ticker = $("#coinTicker");
    var url = $("#homeUrl");
    var tag = $("#coinHashtag");
    if (name) name.value = create.name;
    if (ticker) ticker.value = create.ticker;
    if (url) url.value = create.homeUrl;
    if (tag) tag.value = create.hashtag;
    $$(".choice-card").forEach(function (btn) {
      btn.classList.toggle("is-on", btn.getAttribute("data-home-kind") === create.homeKind);
    });
    var urlLabel = $("#homeUrlLabel");
    if (urlLabel) {
      urlLabel.textContent = create.homeKind === "facebook" ? "Facebook page URL" : "Website URL";
    }
    var urlInput = $("#homeUrl");
    if (urlInput) {
      urlInput.placeholder = create.homeKind === "facebook"
        ? "https://www.facebook.com/yourpage"
        : "https://your-site.com";
    }
  }

  function renderThumbs() {
    var box = $("#imageThumbs");
    if (!box) return;
    if (!create.images.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = create.images.map(function (img, i) {
      return "<figure><img src=\"" + escapeAttr(img.url) + "\" alt=\"\">" +
        "<button type=\"button\" data-remove-image=\"" + i + "\" aria-label=\"Remove image\">×</button></figure>";
    }).join("");
  }

  function draftLinks() {
    var links = [];
    var homeUrl = validUrl(create.homeUrl);
    var homeLabel = create.homeKind === "facebook" ? "Facebook" : "Website";
    if (create.homeKind || homeUrl) {
      links.push({
        label: homeLabel,
        url: homeUrl,
        kind: "home",
        homeKind: create.homeKind,
        pending: !homeUrl
      });
    }
    create.pages.forEach(function (p) {
      links.push({ label: p.label || hostOf(p.url) || "Page", url: p.url, kind: "page" });
    });
    return links;
  }

  function renderPagesList() {
    var strip = $("#createPageStrip");
    var empty = $("#pagesEmpty");
    var links = draftLinks();
    if (strip) strip.innerHTML = links.length ? pageStripHtml(links) : "";
    if (empty) empty.hidden = links.length > 0;
  }

  function renderPreview() {
    var sheet = $("#coinPreview");
    if (!sheet) return;
    var img = create.images[0];
    var icon = img
      ? '<img src="' + escapeAttr(img.url) + '" alt="" width="70" height="70">'
      : '<div class="coin-card-fallback" aria-hidden="true">' +
          escapeHtml((create.ticker || create.name || "C").replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "C") +
        "</div>";
    var title = escapeHtml(create.name || "Untitled coin") +
      (create.ticker ? ' <span class="coin-sym">$' + escapeHtml(create.ticker) + "</span>" : "");
    var tag = create.hashtag ? '<p class="preview-hash">' + escapeHtml(create.hashtag) + "</p>" : "";
    var extras = "";
    if (create.images.length > 1) {
      extras = '<div class="image-thumbs">' + create.images.map(function (im) {
        return "<figure><img src=\"" + escapeAttr(im.url) + "\" alt=\"\"></figure>";
      }).join("") + "</div>";
    }
    sheet.innerHTML =
      '<div class="preview-hero">' + icon + "<div><h3>" + title + "</h3></div></div>" +
      '<div class="preview-body">' +
        tag +
        "<p>This is a preview of the coin’s page. The primary home sits first in the strip, then any other pages you added.</p>" +
        pageStripHtml(draftLinks()) +
        extras +
        '<div class="soon-banner"><strong>Launching soon</strong>' +
        "<p>On-chain launch isn’t open yet, and this preview is not a live coin. Hashtag " +
        (create.hashtag ? escapeHtml(create.hashtag) : "activity") +
        " and the linked pages will help it show up in trending once the chain is live. Join the waitlist and we’ll tell you when you can launch for real.</p></div>" +
      "</div>";
  }

  function showStep(n, setQuery) {
    create.step = n;
    $$(".create-panel").forEach(function (panel) {
      var id = parseInt(panel.getAttribute("data-step"), 10);
      panel.hidden = id !== n;
    });
    $$(".create-progress button").forEach(function (btn) {
      var id = parseInt(btn.getAttribute("data-go-step"), 10);
      var reached = id <= n;
      btn.setAttribute("aria-current", id === n ? "step" : "false");
      btn.classList.toggle("is-on", id === n);
      btn.disabled = !reached && id > n;
    });
    setCreateError("");
    syncFieldsToDom();
    renderThumbs();
    renderPagesList();
    if (n === 6) renderPreview();
    if (setQuery) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("create-step", String(n));
        history.replaceState(null, "", url.pathname + url.search + "#create-coin");
      } catch (e) {}
    }
  }

  function validateStep(n) {
    readFieldsFromDom();
    if (n === 1) {
      if (!create.name) return "Please name the coin. That’s how it shows up on its page and in discover.";
    }
    if (n === 2) {
      if (!create.homeKind) return "Pick a website or a Facebook page as the coin’s primary home.";
      var href = validUrl(create.homeUrl);
      if (!create.homeUrl || !href) return "Add the URL for that home page.";
      if (create.homeKind === "facebook" && !looksLikeFacebook(href)) {
        return "That doesn’t look like a Facebook page. Paste the Facebook URL, or switch to Website.";
      }
      create.homeUrl = href;
    }
    if (n === 3) {
      create.hashtag = normalizeHash(create.hashtag);
      if (!create.hashtag || create.hashtag.length < 2) return "Add a hashtag. Hashtags help the coin show up in trending.";
    }
    return "";
  }

  function nextStep() {
    var err = validateStep(create.step);
    if (err) { setCreateError(err); return; }
    showStep(Math.min(6, create.step + 1), true);
  }
  function prevStep() {
    readFieldsFromDom();
    showStep(Math.max(1, create.step - 1), true);
  }

  function addPage() {
    var labelEl = $("#pageLabel");
    var urlEl = $("#pageUrl");
    var label = labelEl ? labelEl.value.trim() : "";
    var href = validUrl(urlEl ? urlEl.value : "");
    if (!href) { setCreateError("Add a full URL for the extra page."); return; }
    create.pages.push({ label: label || hostOf(href), url: href });
    if (labelEl) labelEl.value = "";
    if (urlEl) urlEl.value = "";
    setCreateError("");
    renderPagesList();
  }

  function addImages(files) {
    var incoming = Array.prototype.slice.call(files || []);
    incoming.forEach(function (file) {
      if (!file || !/^image\//.test(file.type)) return;
      if (create.images.length >= MAX_IMAGES) return;
      var url = URL.createObjectURL(file);
      create.images.push({ url: url, name: file.name });
    });
    renderThumbs();
  }

  function removeImage(i) {
    var img = create.images[i];
    if (img && img.url && img.url.indexOf("blob:") === 0) {
      try { URL.revokeObjectURL(img.url); } catch (e) {}
    }
    create.images.splice(i, 1);
    renderThumbs();
  }

  function bindCreate() {
    var root = $("#create-coin");
    if (!root) return;
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-next-step], [data-prev-step], [data-go-step], [data-home-kind], [data-add-page], [data-remove-image], [data-remove-page]");
      if (!t) return;
      if (t.hasAttribute("data-next-step")) { e.preventDefault(); nextStep(); }
      else if (t.hasAttribute("data-prev-step")) { e.preventDefault(); prevStep(); }
      else if (t.hasAttribute("data-go-step")) {
        e.preventDefault();
        var n = parseInt(t.getAttribute("data-go-step"), 10);
        if (n >= 1 && n <= create.step) showStep(n, true);
      } else if (t.hasAttribute("data-home-kind")) {
        e.preventDefault();
        create.homeKind = t.getAttribute("data-home-kind");
        syncFieldsToDom();
        setCreateError("");
      } else if (t.hasAttribute("data-add-page")) {
        e.preventDefault();
        addPage();
      } else if (t.hasAttribute("data-remove-image")) {
        e.preventDefault();
        removeImage(parseInt(t.getAttribute("data-remove-image"), 10));
      }
    });
    var file = $("#coinImages");
    if (file) {
      file.addEventListener("change", function () {
        addImages(file.files);
        file.value = "";
      });
    }
    ["#coinName", "#coinTicker", "#homeUrl", "#coinHashtag"].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener("input", function () { readFieldsFromDom(); });
    });

    var start = 1;
    try {
      var q = new URL(window.location.href).searchParams.get("create-step");
      if (q) start = Math.max(1, Math.min(6, parseInt(q, 10) || 1));
    } catch (e) {}
    showStep(start, false);
  }

  function bindDiscover() {
    var desk = $("#discover");
    if (desk) {
      desk.addEventListener("click", function (e) {
        var card = e.target.closest("[data-coin-id]");
        if (!card) return;
        var coin = findCoin(card.getAttribute("data-coin-id"));
        if (coin) openCoin(coin);
      });
    }
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-close-detail]")) { e.preventDefault(); closeDialog($("#coinDetail")); }
      if (e.target.closest("[data-close-handoff]")) { e.preventDefault(); closeDialog($("#buyHandoff")); }
      var handoff = e.target.closest("[data-handoff-id]");
      if (handoff) {
        e.preventDefault();
        closeDialog($("#coinDetail"));
        openHandoff(findCoin(handoff.getAttribute("data-handoff-id")));
      }
    });
    ["coinDetail", "buyHandoff"].forEach(function (id) {
      var d = $("#" + id);
      if (d) d.addEventListener("click", function (e) { if (e.target === d) closeDialog(d); });
    });
  }

  function bindWallet() {
    var connectBtn = $("#walletConnectBtn");
    var disconnectBtn = $("#walletDisconnectBtn");
    if (connectBtn) connectBtn.addEventListener("click", connectWallet);
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectWallet);
    renderWallet();
  }

  if ($("#discover") || $("#create-coin") || $("#connect-wallet")) {
    bindDiscover();
    bindCreate();
    bindWallet();
    if ($("#discover")) loadDiscover();
  }
})();
