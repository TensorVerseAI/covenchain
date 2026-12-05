(function () {
  var cfg = window.COVENCHAIN_CONFIG || {};
  var A = window.CCAccount, M = window.CCMedia, H = window.CovenchainHashtags, T = window.CCTicker;
  var API = cfg.API;
  var SITE = "https://covenchain.xyz";
  var demo = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]demo=1/.test(location.search);
  var state = { coins: [], slots: [], index: 0 };
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function say(text, err) { var s = $("dash-status"); s.textContent = text || ""; s.classList.toggle("is-err", !!err); s.classList.toggle("is-ok", !err && !!text); }

  /* ---------- theme ---------- */
  function setTheme(light) {
    document.body.classList.toggle("theme-light", light);
    document.documentElement.classList.toggle("pre-light", light);
    $("theme-toggle").textContent = light ? "Dark mode" : "Light mode";
    $("theme-toggle").setAttribute("aria-pressed", light ? "true" : "false");
    try { localStorage.setItem("cc_theme", light ? "light" : "dark"); } catch (e) {}
  }
  var startLight = false;
  try { startLight = localStorage.getItem("cc_theme") === "light"; } catch (e) {}
  if (/[?&]theme=light/.test(location.search)) startLight = true;
  setTheme(startLight);
  $("theme-toggle").addEventListener("click", function () { setTheme(!document.body.classList.contains("theme-light")); });

  /* ---------- sheet (dialog) ---------- */
  var sheet = $("sheet"), onSave = null;
  function openSheet(title, build, save, okLabel) {
    $("sheet-title").textContent = title;
    var body = $("sheet-body"); body.innerHTML = "";
    build(body);
    $("sheet-status").textContent = "";
    $("sheet-ok").textContent = okLabel || "Save";
    $("sheet-ok").hidden = !save;
    onSave = save;
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", "");
  }
  function sheetSay(t, err) { var s = $("sheet-status"); s.textContent = t || ""; s.classList.toggle("is-err", !!err); }
  $("sheet-form").addEventListener("submit", async function (ev) {
    if (ev.submitter && ev.submitter.value !== "ok") return;
    if (!onSave) return;
    ev.preventDefault();
    var submit = $("sheet-ok");
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      if (await onSave()) sheet.close();
    } catch (err) {
      sheetSay("Could not reach Covenchain. Check your connection and try again.", true);
    } finally {
      submit.disabled = false;
    }
  });
  function field(parent, label, id, type, value, attrs) {
    var f = el("div", "field");
    var l = el("label", "", label); l.htmlFor = id;
    var i = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
    if (type !== "textarea") i.type = type || "text";
    i.id = id; i.value = value || "";
    Object.keys(attrs || {}).forEach(function (k) { i.setAttribute(k, attrs[k]); });
    f.appendChild(l); f.appendChild(i); parent.appendChild(f);
    return i;
  }

  /* ---------- coin deck with swipe/drag ---------- */
  function hashtagOf(c) { return c.hashtag || (H && H.coinHashtag ? H.coinHashtag(c.name || "") : ""); }
  function coinUrl(c) { return SITE + "/#discover"; }
  function shareOf(c) { return "My founder coin is waiting for the Covenchain app launch. " + hashtagOf(c) + "\n" + coinUrl(c); }

  function coinCard(c) {
    var card = el("article", "coin-card");
    var head = el("div", "coin-head");
    if (c.iconUrl && /^https:\/\//.test(c.iconUrl)) { var img = el("img"); img.src = c.iconUrl; img.alt = ""; img.width = 64; img.height = 64; img.draggable = false; head.appendChild(img); }
    else { var badge = el("span", "coin-ph", c.symbol || "?"); badge.style.fontSize = (c.symbol || "").length > 4 ? "10px" : "16px"; badge.setAttribute("aria-label", "Ticker " + (c.symbol || "not set")); head.appendChild(badge); }
    var t = el("div");
    t.appendChild(el("h3", "", c.name || "Coin"));
    t.appendChild(el("span", "sym", "$" + (c.symbol || "") + " · Founder details saved for the app launch"));
    head.appendChild(t);
    card.appendChild(head);
    var tag = hashtagOf(c);
    if (tag) card.appendChild(el("span", "tag-pill", tag));
    if (c.supply && window.CCSupply) card.appendChild(el("p", "coin-story", "Supply: " + window.CCSupply.format(c.supply) + " coins, set by you and fixed."));
    if (c.story || c.tagline) card.appendChild(el("p", "coin-story", c.story || c.tagline));
    var yt = c.videoUrl && M.youtubeEmbed(c.videoUrl);
    if (yt) card.appendChild(M.iframe(yt, (c.name || "Coin") + " video"));
    var posts = (c.posts || []).slice(-2);
    posts.forEach(function (p) { card.appendChild(el("p", "coin-story", "“" + (p.text || p) + "”")); });
    var actions = el("div", "coin-actions");
    function act(label, fn, gold) { var b = el("button", "btn " + (gold ? "btn-gold" : "btn-ghost"), label); b.type = "button"; b.addEventListener("click", function () { fn(c); }); actions.appendChild(b); }
    act("Post", postSheet, true);
    act("Chat", chatSheet);
    act("YouTube video", videoSheet);
    act(c.liveUrl ? "Watch live" : "Go live", function (coin) { if (coin.liveUrl) M.showPip(coin.name, coin.liveUrl); else liveSheet(coin); });
    if (c.liveUrl) act("Change live link", liveSheet);
    card.appendChild(actions);
    card.appendChild(M.copyBlock("Share text", shareOf(c)));
    return card;
  }

  function renderDeck() {
    var track = $("deck-track"), dots = $("deck-dots");
    track.innerHTML = ""; dots.innerHTML = "";
    if (!state.coins.length) {
      var empty = el("div", "deck-card");
      var c = el("article", "coin-card");
      c.appendChild(el("h3", "", "Your first coin starts here."));
      c.appendChild(el("p", "coin-story", "Your created coins will appear here. If you already paid, use Build it beside your confirmed purchase below. To start a purchase, choose Make a new coin."));
      empty.appendChild(c); track.appendChild(empty);
    }
    state.coins.forEach(function (c, i) {
      var slide = el("div", "deck-card");
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-label", (i + 1) + " of " + state.coins.length + ": " + (c.name || "coin"));
      slide.appendChild(coinCard(c));
      track.appendChild(slide);
      var d = el("button"); d.type = "button"; d.setAttribute("aria-label", "Show " + (c.name || "coin"));
      d.addEventListener("click", function () { go(i); });
      dots.appendChild(d);
    });
    $("st-mine").textContent = String(state.coins.length);
    go(Math.min(state.index, Math.max(0, state.coins.length - 1)));
  }
  function go(i) {
    var n = Math.max(1, state.coins.length);
    state.index = (i + n) % n;
    $("deck-track").style.transform = "translateX(" + (-100 * state.index) + "%)";
    Array.prototype.forEach.call($("deck-dots").children, function (d, k) { d.setAttribute("aria-current", k === state.index ? "true" : "false"); });
  }
  $("prev").addEventListener("click", function () { go(state.index - 1); });
  $("next").addEventListener("click", function () { go(state.index + 1); });
  $("deck").addEventListener("keydown", function (ev) {
    if (ev.key === "ArrowLeft") { go(state.index - 1); ev.preventDefault(); }
    if (ev.key === "ArrowRight") { go(state.index + 1); ev.preventDefault(); }
  });
  (function swipe() {
    var deck = $("deck"), track = $("deck-track"), startX = 0, startY = 0, dx = 0, active = false, horiz = null;
    deck.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest("button, a, iframe, .copy-block, input, textarea")) return;
      active = true; horiz = null; startX = ev.clientX; startY = ev.clientY; dx = 0;
    });
    deck.addEventListener("pointermove", function (ev) {
      if (!active) return;
      dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      if (horiz === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        horiz = Math.abs(dx) > Math.abs(dy);
        if (horiz) { deck.classList.add("is-dragging"); try { deck.setPointerCapture(ev.pointerId); } catch (e) {} }
      }
      if (!horiz) return;
      var w = deck.clientWidth || 1;
      track.style.transform = "translateX(calc(" + (-100 * state.index) + "% + " + dx + "px))";
      if (Math.abs(dx) > w) dx = Math.sign(dx) * w;
    });
    function end() {
      if (!active) return;
      active = false; deck.classList.remove("is-dragging");
      if (horiz && Math.abs(dx) > Math.min(80, deck.clientWidth * 0.18)) go(state.index + (dx < 0 ? 1 : -1));
      else go(state.index);
    }
    deck.addEventListener("pointerup", end);
    deck.addEventListener("pointercancel", end);
    deck.addEventListener("pointerleave", function () { if (active && horiz) end(); });
  })();

  /* ---------- per-coin actions ---------- */
  async function update(c, patch) {
    if (demo) { Object.assign(c, patch, patch.liveUrl ? { live: true } : {}); if (patch.posts) c.posts = patch.posts.map(function (t) { return { text: t.text || t }; }); renderDeck(); return { ok: true }; }
    var res = await A.call("/account/coins/" + encodeURIComponent(c.id) + "/update", patch);
    if (res.ok && res.data.coin) {
      ["liveUrl", "livePlatform", "liveKnown", "liveConsentAt"].forEach(function (k) { if (!(k in res.data.coin)) delete c[k]; });
      Object.assign(c, res.data.coin); renderDeck();
    }
    return res;
  }

  function postSheet(c) {
    var box;
    openSheet("Post an update for " + c.name, function (body) {
      body.appendChild(el("p", "", "Your post is saved with your founder details for the app launch. You can separately share an update on X from your own account."));
      box = field(body, "Your post", "post-text", "textarea", "", { maxlength: "2000", rows: "4" });
      var x = el("a", "btn btn-ghost", "Share on X");
      x.target = "_blank"; x.rel = "noopener";
      function sync() { x.href = "https://x.com/intent/post?text=" + encodeURIComponent((box.value.trim() ? box.value.trim() + "\n" : "") + shareOf(c)); }
      box.addEventListener("input", sync); sync();
      body.appendChild(x);
    }, async function () {
      var text = box.value.trim();
      if (!text) { sheetSay("Write something first.", true); return false; }
      var posts = (c.posts || []).map(function (p) { return p.text || p; }).concat([text]).slice(-8);
      var res = await update(c, { posts: posts });
      if (!res.ok) { sheetSay(res.data && res.data.error || "That didn't save.", true); return false; }
      say("Posted to " + c.name + ".");
      return true;
    }, "Post it");
  }

  function chatSheet(c) {
    openSheet("Chat with the " + c.name + " community", function (body) {
      body.appendChild(el("p", "", "Your community talks where they already are. Covenchain points everyone there and keeps the conversation with you."));
      var links = (c.links || []).filter(function (l) { return /^(x|telegram|facebook|youtube)$/.test(l.platform); });
      if (c.liveUrl) { var info = M.liveInfo(c.liveUrl); if (info) links.unshift({ label: "Live chat on " + info.platform, url: info.url }); }
      links.forEach(function (l) { var a = el("a", "btn btn-ghost", l.label === "X" ? "Open chat on X" : (/^Live/.test(l.label) ? l.label : "Open " + l.label)); a.href = l.url; a.target = "_blank"; a.rel = "noopener"; a.style.margin = "0 0.4rem 0.4rem 0"; body.appendChild(a); });
      if (!links.length) body.appendChild(el("p", "empty", "Add a Telegram, X or live link to your coin and it shows up here."));
      var invite = H && H.teamInviteText ? H.teamInviteText({ name: c.name, url: coinUrl(c) }) : "Join the " + c.name + " team on Covenchain. Use " + hashtagOf(c) + " whenever you post. " + coinUrl(c);
      body.appendChild(M.copyBlock("Team invite", invite));
    }, null);
  }

  function videoSheet(c) {
    var input, preview;
    openSheet("YouTube video for " + c.name, function (body) {
      body.appendChild(el("p", "", "Upload your video to YouTube, then paste the link here. We embed it on your coin; YouTube hosts it."));
      input = field(body, "YouTube link", "yt-url", "url", c.videoUrl || "", { placeholder: "https://www.youtube.com/watch?v=…" });
      preview = el("div"); body.appendChild(preview);
      function show() { preview.innerHTML = ""; var src = M.youtubeEmbed(input.value); if (src) preview.appendChild(M.iframe(src, "Video preview")); }
      input.addEventListener("input", show); show();
    }, async function () {
      var v = input.value.trim();
      if (v && !M.youtubeEmbed(v)) { sheetSay("Paste a YouTube link (youtube.com/watch, youtu.be, shorts or live).", true); return false; }
      var res = await update(c, { videoUrl: v });
      if (!res.ok) { sheetSay(res.data && res.data.error || "That didn't save.", true); return false; }
      say(v ? "Video added to " + c.name + "." : "Video removed.");
      return true;
    });
  }

  function liveSheet(c) {
    var input, consent;
    openSheet("Go live with " + c.name, function (body) {
      body.appendChild(el("p", "", "Paste the link to wherever you stream: TikTok, YouTube, Twitch, Kick, X, Instagram, Facebook, Rumble, or any other https page. When someone taps “Want to see them?” on your coin, we send them to this link."));
      input = field(body, "Stream link", "live-url", "url", c.liveUrl || "", { placeholder: "https://www.tiktok.com/@you/live" });
      var lab = el("label", "check");
      consent = el("input"); consent.type = "checkbox"; consent.id = "live-consent"; consent.checked = !!c.liveConsentAt;
      lab.appendChild(consent);
      lab.appendChild(document.createTextNode(" I agree to share this link publicly on my coin."));
      body.appendChild(lab);
      body.appendChild(el("p", "empty", "Leave the link empty and save to turn it off."));
    }, async function () {
      var v = input.value.trim();
      if (v && !/^https?:\/\//i.test(v)) { sheetSay("The link has to start with https://", true); return false; }
      if (v && !M.liveInfo(v.replace(/^http:/i, "https:"))) { sheetSay("That doesn't look like a public web address.", true); return false; }
      if (v && !consent.checked) { sheetSay("Tick the box to confirm you agree to share this link.", true); return false; }
      var res = await update(c, { liveUrl: v, liveConsent: v ? true : undefined });
      if (!res.ok) { sheetSay(res.data && res.data.error || "That didn't save.", true); return false; }
      if (v && res.data && res.data.coin) { c.liveUrl = res.data.coin.liveUrl; c.livePlatform = res.data.coin.livePlatform; }
      if (v) M.showPip(c.name, c.liveUrl || v);
      say(v ? c.name + " is live." : "Live link cleared.");
      return true;
    });
  }

  /* ---------- new coin and paid slots ---------- */
  /* Stripe top-ups are closed. Funding opens on opening day with your wallet. */

  async function openCheckout(path, payload) {
    if (demo) { sheetSay("Demo: checkout opens here."); return false; }
    sheetSay("Opening Stripe Checkout…");
    var res = await A.call(path, payload);
    if (!res.ok || !res.data.checkoutUrl) {
      sheetSay(res.data.error || "Checkout could not start. Check your purchases before trying again.", true);
      if (res.data.slotId) await load();
      return false;
    }
    var url = new URL(res.data.checkoutUrl);
    if (url.origin !== "https://checkout.stripe.com" || url.username || url.password) {
      sheetSay("Checkout returned an unexpected destination. Contact Covenchain support.", true);
      return false;
    }
    try { window.CovenchainAnalytics && CovenchainAnalytics.track("checkout_clicked"); } catch (err) {}
    location.assign(url.href);
    return false;
  }

  $("several-coins").addEventListener("click", function () {
    var rows = [];
    openSheet("Make several coins", function (body) {
      body.appendChild(el("p", "", "Enter the details for up to 10 coins and pay together. Once payment is confirmed, the coins are created and listed here. Every coin is a $1 starting coin + fees. The 1.5% fee sits inside your $1, never on top. Funding opens on opening day with your wallet."));
      body.appendChild(el("p", "empty", T.hint));
      var list = el("div", "cart-list");
      body.appendChild(list);
      function addCoin() {
        if (rows.length >= 10) { sheetSay("Up to 10 coins in one checkout.", true); return; }
        var n = rows.length + 1;
        var box = el("div", "cart-slot");
        box.appendChild(el("p", "", "Coin " + n));
        rows.push({
          name: field(box, "Coin name", "mc-name-" + n, "text", "", { maxlength: "40", required: "" }),
          symbol: field(box, "Ticker", "mc-sym-" + n, "text", "", { maxlength: "9", required: "", placeholder: "SOLAR or MOON-STAR" }),
          description: field(box, "One-line description", "mc-desc-" + n, "text", "", { maxlength: "400", required: "" }),
          supply: field(box, "Supply", "mc-sup-" + n, "text", "", { placeholder: "1,000,000 (500K and 10T work too)", required: "" })
        });
        list.appendChild(box);
      }
      addCoin();
      addCoin();
      var more = el("button", "btn btn-ghost", "Add another coin");
      more.type = "button";
      more.addEventListener("click", function (ev) { ev.preventDefault(); addCoin(); });
      body.appendChild(more);
    }, async function () {
      var coins = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var sup = window.CCSupply ? window.CCSupply.parse(r.supply.value) : { value: r.supply.value.trim() };
        if (sup.error) { sheetSay("Coin " + (i + 1) + ": " + sup.error, true); return false; }
        var name = r.name.value.trim(), symbol = r.symbol.value.trim().toUpperCase(), desc = r.description.value.trim();
        if (!name || !symbol || !desc || !sup.value) { sheetSay("Coin " + (i + 1) + " needs a name, symbol, description and supply.", true); return false; }
        var tickerError = T.problem(symbol, state.canUseShortTickers);
        if (tickerError) { sheetSay("Coin " + (i + 1) + ": " + tickerError, true); return false; }
        coins.push({ name: name, symbol: symbol, description: desc, supply: sup.value, startingAmount: 1 });
      }
      if (!coins.length) { sheetSay("Add at least one coin.", true); return false; }
      return openCheckout("/account/cart/checkout", { coins: coins });
    }, "Go to checkout");
  });

  function singleCheckout(slot) {
    openSheet(slot ? "Finish checkout" : "Make a new coin", function (body) {
      body.appendChild(el("p", "", "Pay the $1 starting coin plus processing fees through Stripe. After payment is confirmed, return to your dashboard and choose Build it. Funding opens on opening day with your wallet."));
      body.appendChild(el("p", "empty", T.hint + " Membership sales are not open yet."));
    }, function () {
      return openCheckout("/account/coins/new", slot ? { slotId: slot.slotId } : { startingAmount: 1 });
    }, "Go to checkout");
  }
  $("new-coin").addEventListener("click", function () { singleCheckout(); });

  /* Upload the picture directly to the signed storage destination. */
  async function uploadPicture(file) {
    var signed = await fetch(API + "/coins/upload-url", { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ contentType: file.type, contentLength: file.size }) });
    var meta = await signed.json().catch(function () { return {}; });
    if (!signed.ok) return { error: meta.error || "The picture didn't upload." };
    var form = new FormData();
    Object.keys(meta.fields || {}).forEach(function (k) { form.append(k, meta.fields[k]); });
    form.append("file", file);
    var put = await fetch(meta.url, { method: "POST", body: form });
    if (!put.ok) return { error: "The picture didn't upload." };
    return { key: meta.key };
  }

  function createSheet(slot) {
    var f = {};
    openSheet("Build your new coin", function (body) {
      body.appendChild(el("p", "", "Paid and ready. Name it, tell its story, choose how many coins exist, and it joins your account. Your #NameCOV hashtag comes with it."));
      f.name = field(body, "Coin name", "c-name", "text", "", { maxlength: "40", required: "" });
      f.symbol = field(body, "Ticker", "c-sym", "text", "", { maxlength: "9", required: "", placeholder: "SOLAR or MOON-STAR" });
      body.appendChild(el("p", "empty", T.hint));
      f.description = field(body, "One-line description", "c-desc", "text", "", { maxlength: "400", required: "" });
      f.story = field(body, "Story", "c-story", "textarea", "", { maxlength: "2000", rows: "3" });
      var categoryLabel = el("label", "", "Category");
      f.category = el("select");
      ["new", "trending", "social", "funny", "personal", "attached"].forEach(function (value) {
        var option = el("option", "", value.charAt(0).toUpperCase() + value.slice(1));
        option.value = value;
        f.category.appendChild(option);
      });
      categoryLabel.appendChild(f.category);
      body.appendChild(categoryLabel);
      f.website = field(body, "Website (optional)", "c-site", "url", "");
      f.social = field(body, "X link (optional)", "c-social", "url", "");
      f.posts = field(body, "Posts (optional, one per line)", "c-posts", "textarea", "", { rows: "3" });
      f.supply = field(body, "Supply: how many coins (set once, never changes)", "c-supply", "text", "", { placeholder: "1,000,000 (500K and 10T work too)", autocomplete: "off", required: "" });
      body.appendChild(el("p", "empty", "Everyone who pays into your coin gets their share of this supply, based on the dollars they put in."));
      f.picture = field(body, "Coin picture", "c-pic", "file", "", { accept: "image/png,image/jpeg,image/webp,image/gif" });
      f.videoUrl = field(body, "YouTube link (optional)", "c-yt", "url", "", {});
      f.liveUrl = field(body, "Stream link (optional)", "c-live", "url", "", { placeholder: "https://www.twitch.tv/you" });
      var lab = el("label", "check");
      f.consent = el("input"); f.consent.type = "checkbox"; f.consent.id = "c-live-consent";
      lab.appendChild(f.consent);
      lab.appendChild(document.createTextNode(" I agree to share my stream link. Viewers who tap “Want to see them?” are sent there."));
      body.appendChild(lab);
    }, async function () {
      var sup = window.CCSupply ? window.CCSupply.parse(f.supply.value) : { value: f.supply.value.trim() };
      if (sup.error) { sheetSay(sup.error, true); return false; }
      var body = { slotId: slot.slotId, name: f.name.value.trim(), symbol: f.symbol.value.trim().toUpperCase(), description: f.description.value.trim(), story: f.story.value.trim(), categoryId: f.category.value, supply: sup.value };
      var tickerError = T.problem(body.symbol, state.canUseShortTickers);
      if (tickerError) { sheetSay(tickerError, true); return false; }
      var website = f.website.value.trim(), social = f.social.value.trim();
      if (website || social) {
        body.links = {};
        if (website) { body.siteUrl = website; body.links.website = website; }
        if (social) body.links.x = social;
      }
      var posts = f.posts.value.split("\n").map(function (line) { return line.trim(); }).filter(Boolean);
      if (posts.length) body.posts = posts;
      if (f.videoUrl.value.trim()) {
        if (!M.youtubeEmbed(f.videoUrl.value)) { sheetSay("Paste a YouTube link for the video.", true); return false; }
        body.videoUrl = f.videoUrl.value.trim();
      }
      var live = f.liveUrl.value.trim();
      if (live) {
        if (!/^https?:\/\//i.test(live)) { sheetSay("The stream link has to start with https://", true); return false; }
        if (!f.consent.checked) { sheetSay("Tick the box to confirm you agree to share your stream.", true); return false; }
        body.liveUrl = live; body.liveConsent = true;
      }
      var file = f.picture.files && f.picture.files[0];
      if (file && !demo) {
        sheetSay("Uploading your picture…");
        var up = await uploadPicture(file);
        if (up.error) { sheetSay(up.error, true); return false; }
        body.imageKey = up.key;
      }
      var res = await A.call("/account/coins/create", body);
      if (!res.ok) { sheetSay(res.data.error || "That didn't save.", true); return false; }
      say("Congratulations! " + body.name + " is saved to your profile and will be listed when the Covenchain app launches.");
      load();
      return true;
    }, "Create coin");
  }

  function renderSlots() {
    var box = $("slots"); box.innerHTML = "";
    state.slots.forEach(function (s) {
      var row = el("div", "slot-row");
      var paid = s.state === "paid";
      row.appendChild(el("span", "", paid ? "Payment confirmed. Your coin is ready to build." : "Awaiting payment"));
      var button = el("button", paid ? "btn btn-gold" : "btn btn-ghost", paid ? "Build it" : "Finish checkout");
      button.type = "button";
      button.addEventListener("click", function () {
        if (paid) createSheet(s);
        else singleCheckout(s);
      });
      row.appendChild(button);
      box.appendChild(row);
    });
  }

  /* ---------- password (set or change) ---------- */
  function renderPassword() {
    var has = !!state.hasPassword;
    $("pw-state").textContent = has ? "Password sign-in is on for this account." : "No password yet. You sign in with the emailed code.";
    var b = $("pw-open"); b.hidden = false; b.textContent = has ? "Change password" : "Set a password";
  }
  $("pw-open").addEventListener("click", function () {
    var cur, next, again, has = !!state.hasPassword;
    openSheet(has ? "Change your password" : "Set a password", function (body) {
      body.appendChild(el("p", "", has
        ? "Enter your current password and a new one. Other devices are signed out when it changes."
        : "Add a password so you can sign in with your email and password as well as the emailed code."));
      if (has) cur = field(body, "Current password", "pw-cur", "password", "", { autocomplete: "current-password", maxlength: "128" });
      next = field(body, "New password", "pw-new", "password", "", { autocomplete: "new-password", minlength: "10", maxlength: "128" });
      again = field(body, "New password again", "pw-new2", "password", "", { autocomplete: "new-password", minlength: "10", maxlength: "128" });
      body.appendChild(el("p", "hint", "At least 10 characters. A few unrelated words work well. We store only a salted scrypt hash."));
    }, async function () {
      if (next.value.length < 10) { sheetSay("Use at least 10 characters.", true); return false; }
      if (next.value !== again.value) { sheetSay("The two new passwords don't match.", true); return false; }
      if (demo) { sheetSay("Demo: your password would save here."); return false; }
      var body = { password: next.value };
      if (has) body.currentPassword = cur.value;
      var res = await A.call("/account/password/set", body);
      next.value = ""; again.value = ""; if (cur) cur.value = "";
      if (!res.ok) { sheetSay((res.data && res.data.error) || "That didn't save.", true); return false; }
      A.adopt(res.data.sessionToken);
      say(has ? "Password changed. Your other devices are signed out." : "Password saved. You can sign in with it from now on.");
      load();
      return true;
    }, has ? "Change password" : "Save password");
  });

  /* ---------- wallets ---------- */
  function short(a) { return a ? a.slice(0, 6) + "…" + a.slice(-4) : ""; }
  function renderWallets() {
    var box = $("wallets"); box.innerHTML = "";
    (state.wallets || []).forEach(function (w) {
      var row = el("div", "slot-row");
      var label = el("span", "", short(w.address)); label.title = w.address;
      row.appendChild(label);
      var b = el("button", "btn btn-ghost", "Remove"); b.type = "button";
      b.addEventListener("click", async function () {
        if (demo) { state.wallets = state.wallets.filter(function (x) { return x !== w; }); renderWallets(); return; }
        var res = await window.CCWallet.remove(w.address);
        if (res.ok) { say("Wallet removed."); load(); } else say(res.data.error || "That didn't go through.", true);
      });
      row.appendChild(b); box.appendChild(row);
    });
    if (!(state.wallets || []).length) box.appendChild(el("p", "empty", "No wallet linked yet."));
  }
  function deliveryNote(d) {
    if (!d) return "";
    if (d.status === "delivered" && d.delivered && d.delivered.length) return " Your coins are on their way to it.";
    if (d.note) return " " + d.note;
    return "";
  }
  var delivered = {};
  function onWalletConnect(address) {
    if (demo || !address) return;
    var key = String(address).toLowerCase();
    var linked = (state.wallets || []).some(function (w) { return String(w.address).toLowerCase() === key; });
    if (!linked || delivered[key]) return;
    delivered[key] = true;
    window.CCWallet.deliver(address).then(function (res) {
      if (res.ok && res.data.delivery && res.data.delivery.status === "delivered") say("Coins owed to " + short(address) + " are on their way.");
    });
  }
  async function linkWith(fn) {
    if (demo) { say("Demo: your wallet asks you to sign one free message."); return; }
    say("Check your wallet and sign the message…");
    try {
      var w = await fn();
      say("Wallet " + short(w.address) + " is linked to your account." + deliveryNote(w.delivery));
      load();
    }
    catch (e) { say((e && e.message) || "The wallet didn't sign.", true); }
  }
  $("wallet-browser").addEventListener("click", function () { linkWith(function () { return window.CCWallet.linkInjected(); }); });
  if (window.CCWallet && window.CCWallet.hasWalletConnect()) $("wallet-wc").hidden = false;
  $("wallet-wc").addEventListener("click", function () { linkWith(function () { return window.CCWallet.linkWalletConnect(); }); });

  /* ---------- status + market ---------- */
  async function getJSON(url) { try { var r = await fetch(url, { headers: { accept: "application/json" } }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
  async function status() {
    var health = demo ? { ok: true } : await getJSON(API + "/health");
    var ledger = $("st-ledger");
    ledger.innerHTML = "";
    var dot = el("span", "dot" + (health && health.ok ? "" : " is-down"));
    ledger.appendChild(dot);
    ledger.appendChild(document.createTextNode(health && health.ok ? "Online" : "Checking"));
    var head = demo ? { height: 0 } : await getJSON(API + "/batches/head");
    $("st-height").textContent = head && head.height != null ? String(head.height + 1) : "Soon";
  }
  async function market() {
    var data = demo ? { coins: window.__ccDemoMarket || [] } : await getJSON(API + "/coins?limit=50");
    var list = $("market"); list.innerHTML = "";
    var items = (data && data.coins) || [];
    $("st-coins").textContent = String(items.length);
    if (!items.length) { list.appendChild(el("p", "empty", "Coins show up here as creators make them.")); return; }
    items.forEach(function (c) {
      var a = el("a", "market-item"); a.href = SITE + "/coin.html?id=" + encodeURIComponent(c.id);
      if (c.iconUrl && /^https:\/\//.test(c.iconUrl)) { var i = el("img"); i.src = c.iconUrl; i.alt = ""; i.width = 36; i.height = 36; a.appendChild(i); } else a.appendChild(el("span", "coin-ph"));
      var t = el("span"); t.appendChild(document.createTextNode((c.name || "Coin") + " ")); t.appendChild(el("small", "", "$" + (c.symbol || "") + " · " + (hashtagOf(c) || "")));
      a.appendChild(t); list.appendChild(a);
    });
  }

  /* ---------- load ---------- */
  async function load() {
    var me;
    if (demo) me = { ok: true, data: window.__ccDemoMe };
    else {
      try { me = await A.signedIn(); }
      catch (err) { say("Could not load your profile. Refresh this page to try again.", true); return; }
    }
    if (!me.ok) {
      if (me.status === 401 || me.status === 403) location.replace("login.html");
      else say("Could not load your profile. Refresh this page to try again.", true);
      return;
    }
    $("who").textContent = "Signed in as " + me.data.account.email;
    state.coins = me.data.coins || [];
    state.slots = me.data.slots || [];
    state.wallets = me.data.wallets || [];
    state.hasPassword = !!(me.data.account && me.data.account.hasPassword);
    state.canUseShortTickers = !!(me.data.account && me.data.account.membership && me.data.account.membership.canUseShortTickers === true);
    var membership = $("membership-status");
    if (membership) membership.textContent = state.canUseShortTickers
      ? "Reaper membership active · You can choose 3–8-character tickers, including ABCD-EFGH."
      : "Reaper is our top membership tier, with exclusive 3–4-character tickers. Other creators can choose 5–8 characters, including ABCD-EFGH. Membership sales are not open yet.";
    renderDeck(); renderSlots(); renderWallets(); renderPassword();
    if (window.CCWallet && !state.watching) { state.watching = true; window.CCWallet.watch(onWalletConnect); }
    var q = new URLSearchParams(location.search);
    if (q.get("live")) { var c = state.coins.find(function (x) { return x.liveUrl; }); if (c) M.showPip(c.name, c.liveUrl); }
    if (q.get("paid") === "1") say("Your account shows confirmed purchases and created coins. If checkout just finished, refresh in a moment.");
    else if (q.get("canceled") === "1" || q.get("cart_canceled") === "1") say("You returned from checkout. Your account shows the current payment status.");
    else if (q.get("topup") === "paid" || q.get("topup") === "canceled") say("Top-ups open on opening day with your wallet.");
  }
  $("logout").addEventListener("click", async function () { if (!demo) await A.logout(); location.replace("index.html?info=1"); });

  function boot() { load(); status(); market(); }
  if (demo && !window.__ccDemoMe) {
    var s = document.createElement("script"); s.src = "js/dashboard-demo.js"; s.onload = boot; document.body.appendChild(s);
  } else boot();
})();
