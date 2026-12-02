/* Covenchain — guided create-a-coin walkthrough and wallet connect.
   The public site does not list coins. No sample coins. No invented market numbers. No custody. No on-site buy. */
(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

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

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function escapeAttr(s) { return escapeHtml(s); }

  /* —— Page strip —— */
  function pageStripHtml(links) {
    if (!links || !links.length) return "";
    return '<div class="page-strip" role="list">' + links.map(function (l) {
      var cls = "page-chip" + (l.kind === "home" ? " is-home" : "");
      var homeWord = l.homeKind === "facebook" ? "My Facebook first" : (l.kind === "home" ? "Primary home" : (l.pending ? "Link coming" : linkLabel(l)));
      var href = l.url ? ' href="' + escapeAttr(l.url) + '" target="_blank" rel="noopener noreferrer"' : "";
      var tag = l.url ? "a" : "div";
      var host = l.pending ? "Link coming" : (l.url ? hostOf(l.url) : "No link yet");
      return "<" + tag + ' class="' + cls + '" role="listitem"' + href + ">" +
        "<strong>" + escapeHtml(l.label || homeWord) + "</strong>" +
        "<span>" + escapeHtml(l.kind === "home" ? homeWord + (host ? " · " + host : "") : host) + "</span>" +
        "</" + tag + ">";
    }).join("") + "</div>";
  }

  /* —— Wallet + buy handoff —— */
  var walletState = { address: "", providerName: "" };

  function getWalletProvider() {
    var phantom = window.phantom;
    if (phantom) {
      var phantomProvider = phantom.ethereum || phantom;
      if (phantomProvider && phantomProvider.connect) {
        return { name: "Phantom", provider: phantomProvider };
      }
    }
    var eth = window.ethereum;
    if (eth && eth.isMetaMask) {
      return {
        name: "MetaMask",
        provider: {
          connect: function () {
            return eth.request({ method: "eth_requestAccounts" }).then(function (accounts) {
              return { publicKey: accounts && accounts[0] ? String(accounts[0]) : "" };
            });
          }
        }
      };
    }
    return null;
  }

  function renderWallet() {
    var status = $("#walletStatus");
    var connectBtn = $("#walletConnectBtn");
    var disconnectBtn = $("#walletDisconnectBtn");
    if (!status) return;
    if (walletState.address) {
      status.innerHTML = "Connected to " + escapeHtml(walletState.providerName || "your connector") +
        " as <code>" + escapeHtml(shortAddr(walletState.address)) + "</code>. Your keys stay with you. Covenchain does not offer a wallet, and this site cannot buy or sell for you.";
      if (connectBtn) connectBtn.hidden = true;
      if (disconnectBtn) disconnectBtn.hidden = false;
    } else {
      status.textContent = "Connect through Covenchain. Your keys stay with you. Covenchain does not offer a wallet and does not hold your keys. You can create a $1 starting coin + fees on this site. Funding and trading open on opening day with your wallet.";
      if (connectBtn) connectBtn.hidden = false;
      if (disconnectBtn) disconnectBtn.hidden = true;
    }
  }

  function connectWallet() {
    var status = $("#walletStatus");
    var found = getWalletProvider();
    if (!found) {
      if (status) {
        status.textContent = "No connector showed up in this browser. Connect through Covenchain when you’re ready. Covenchain does not offer a wallet. You can create a $1 starting coin + fees on this site. Funding and trading open on opening day with your wallet.";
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
          "Couldn’t connect. Connect through Covenchain when you’re ready. This site won’t buy or hold anything for you.";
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

  function signatureHashtag(name) {
    if (window.CovenchainHashtags && window.CovenchainHashtags.coinHashtag) {
      return window.CovenchainHashtags.coinHashtag(name);
    }
    var slug = String(name || "").split(/[^A-Za-z0-9]+/).filter(Boolean).map(function (part) {
      if (part === part.toUpperCase() || part === part.toLowerCase()) {
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join("").replace(/COV$/i, "");
    return slug ? "#" + slug + "COV" : "";
  }

  function shareBits(name, tag) {
    var H = window.CovenchainHashtags;
    var url = "https://covenchain.xyz";
    if (H && H.shareText) {
      return {
        share: H.shareText({ name: name, hashtag: tag, url: url }),
        team: H.teamInviteText({ name: name, hashtag: tag, url: url })
      };
    }
    var line = (tag || "") + "\n#covenchain #covenant #crypto #web3 #blockchain #quantum\n" + url;
    return { share: line.trim(), team: line.trim() };
  }

  function idePromptText() {
    var H = window.CovenchainHashtags;
    if (H && H.ideOpenPrompt) return H.ideOpenPrompt({ name: create.name, hashtag: create.hashtag });
    return "Open https://covenchain.xyz in my browser.\nThen open https://covenchain.xyz/build.html in a second tab. Keep these tabs open for the whole session, so my bots and systems find Covenchain ready in my browser.";
  }

  function syncIdePrompt() {
    var el = $("#createIdePrompt");
    if (el) el.textContent = idePromptText();
  }

  function bindIdeCopy() {
    var btn = $("#createIdeCopy");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var text = idePromptText();
      var done = function () { btn.textContent = "Copied"; };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var el = $("#createIdePrompt");
        try {
          var r = document.createRange();
          r.selectNodeContents(el);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          document.execCommand("copy");
          sel.removeAllRanges();
          done();
        } catch (e) {}
      }
    });
  }

  function syncSignatureHashtag() {
    var tag = signatureHashtag(create.name);
    create.hashtag = tag;
    var field = $("#coinHashtag");
    if (field) field.value = tag;
    var bits = shareBits(create.name, tag);
    var shareEl = $("#hashtagShareText");
    var teamEl = $("#hashtagTeamText");
    if (shareEl) shareEl.textContent = tag ? bits.share : "";
    if (teamEl) teamEl.textContent = tag ? bits.team : "";
    syncIdePrompt();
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
    syncSignatureHashtag();
  }

  function syncFieldsToDom() {
    var name = $("#coinName");
    var ticker = $("#coinTicker");
    var url = $("#homeUrl");
    var tag = $("#coinHashtag");
    if (name) name.value = create.name;
    if (ticker) ticker.value = create.ticker;
    if (url) url.value = create.homeUrl;
    syncSignatureHashtag();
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
    var bits = shareBits(create.name, create.hashtag);
    var shareBox = create.hashtag
      ? '<p class="hashtag-label">Share text</p><pre class="hashtag-box">' + escapeHtml(bits.share) + "</pre>" +
        '<p class="hashtag-label">Team invite</p><pre class="hashtag-box">' + escapeHtml(bits.team) + "</pre>"
      : "";
    var extras = "";
    if (create.images.length > 1) {
      extras = '<div class="image-thumbs">' + create.images.map(function (im) {
        return "<figure><img src=\"" + escapeAttr(im.url) + "\" alt=\"\"></figure>";
      }).join("") + "</div>";
    }
    sheet.innerHTML =
      '<div class="preview-hero">' + icon + "<div><h3>" + title + "</h3></div></div>" +
      '<div class="preview-body">' +
        tag + shareBox +
        "<p>This is a preview of the coin’s page. The primary home sits first in the strip, then any other pages you added.</p>" +
        pageStripHtml(draftLinks()) +
        extras +
        '<div class="soon-banner"><strong>Walkthrough preview</strong>' +
        "<p>This is a walkthrough of your coin page, previewed before you mint. Signature hashtag " +
        (create.hashtag ? escapeHtml(create.hashtag) : "activity") +
        " travels with the share text and the team invite, and the linked pages help it show up in trending. To mint your founder coin, join the waitlist and pay the founding creator fee.</p></div>" +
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
      syncSignatureHashtag();
      if (!create.hashtag) return "Use a name with letters or numbers so we can build the signature hashtag.";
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
    bindIdeCopy();
    syncIdePrompt();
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

  function bindWallet() {
    var connectBtn = $("#walletConnectBtn");
    var disconnectBtn = $("#walletDisconnectBtn");
    if (connectBtn) connectBtn.addEventListener("click", connectWallet);
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectWallet);
    renderWallet();
  }

  if ($("#create-coin") || $("#connect-wallet")) {
    bindCreate();
    bindWallet();
  }
})();
