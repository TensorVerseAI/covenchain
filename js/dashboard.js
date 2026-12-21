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
  function coinUrl(c) {
    var block = (c.sharingKit || []).find(function (entry) { return entry.key === "invite"; });
    return block ? block.value : SITE + "/#discover";
  }
  function shareOf(c) { return c.shareText || "My founder coin is waiting for the Covenchain app launch. " + hashtagOf(c) + "\n" + coinUrl(c); }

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
    if (c.supply && window.CCSupply) card.appendChild(el("p", "coin-story", "Planned supply: " + window.CCSupply.format(c.supply) + " coins, set by you and fixed."));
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
      c.appendChild(el("p", "coin-story", "Your saved coins will appear here. If you have a purchase or a free promo listing ready, choose Build it below."));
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

  function pendingSlot(value) {
    var key = "cc_coin_checkout_" + state.email;
    try {
      if (value === null) sessionStorage.removeItem(key);
      else if (value) sessionStorage.setItem(key, value);
      return sessionStorage.getItem(key);
    } catch (error) { return null; }
  }

  function beginPromo() {
    var offer = state.firstCoinOffer;
    if (!offer) return;
    var autoApply = offer.autoApply === true;
    var promoInput;
    openSheet("Create a free coin", function (body) {
      var summary = el("div", "sec-row");
      summary.appendChild(el("span", "", "Total with " + offer.code));
      summary.appendChild(el("strong", "", "$0"));
      body.appendChild(summary);
      body.appendChild(el("p", "", "Your account can use this offer for one free prelaunch listing. No payment card is needed."));
      promoInput = field(body, "Promo code", "coin-promo-code", "text", autoApply ? offer.code : "", {
        maxlength: "64", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-describedby": "coin-promo-help"
      });
      var help = el("p", "empty", autoApply ? "The offer is ready to use." : "Enter " + offer.code + " to continue for free.");
      help.id = "coin-promo-help";
      body.appendChild(help);
      promoInput.readOnly = autoApply;
    }, async function () {
      var promoCode = promoInput.value.trim();
      if (!promoCode) {
        sheetSay("Enter a promo code to apply it.", true);
        promoInput.focus();
        return false;
      }
      var response = await A.call("/account/web/coin-promo", { promoCode: promoCode });
      if (!promoInput.isConnected) return false;
      if (!response.ok || response.data.redeemed !== true || !response.data.slotId) {
        var message = response.data.code === "promo_already_used"
          ? "This account already used CovenChain. Close this window to review My coins."
          : response.status === 401 ? "Your session expired. Sign in again to use the offer."
          : response.data.error || "Could not apply the promo code. Please try again.";
        sheetSay(message, true);
        return false;
      }
      var promoSlot = { slotId: response.data.slotId, state: "paid", promo: true };
      await load();
      if (sheet.open && promoInput.isConnected) {
        sheet.close();
        createSheet(promoSlot);
        return false;
      }
      return true;
    }, autoApply ? "Use free first coin" : "Apply promo code");
  }

  function beginCheckout(slot) {
    openSheet(state.coins.length ? "Pay for an additional listing" : "Review your listing fee", function (body) {
      var lines = [["Creation fee", "$1.00"], ["Processing", "$0.34"], ["Subtotal", "$1.34"]];
      lines.forEach(function (line) {
        var row = el("div", "sec-row"); row.appendChild(el("span", "", line[0]));
        row.appendChild(el("strong", "", line[1])); body.appendChild(row);
      });
      var priceNote = state.taxMode === "off" ? "Sales tax collection is currently off. The checkout total is $1.34."
        : "Checkout shows any applicable sales tax and the final total before you pay.";
      body.appendChild(el("p", "", priceNote + " Funding and trading for this listing are closed."));
      if (slot && slot.state === "unpaid") body.appendChild(el("p", "", "This checkout is still unpaid. Your saved listings are available in My coins."));
      if (state.firstCoinOffer) {
        var promoButton = el("button", "btn btn-ghost", "Use the free CovenChain offer");
        promoButton.type = "button";
        promoButton.addEventListener("click", function () {
          sheet.close();
          beginPromo();
        });
        body.appendChild(promoButton);
      }
    }, async function () {
      var selected = slot && slot.slotId || pendingSlot();
      var response = await A.call("/account/web/coin-checkout", selected ? { slotId: selected } : {});
      if (!response.ok) { sheetSay(response.data.error || "Checkout is temporarily unavailable. Please try again.", true); return false; }
      var id = response.data.slotId;
      if (response.data.paid) {
        pendingSlot(null);
        if (response.data.coinId) { await load(); say("This coin is already in My coins."); }
        else setTimeout(function () { createSheet({ state: "paid", slotId: id, promo: response.data.promo === true }); }, 0);
        return true;
      }
      var link = new URL(response.data.url);
      if (!(link.protocol === "https:" && link.hostname === "checkout.stripe.com" && !link.port && !link.username && !link.password)) {
        sheetSay("Checkout could not be opened. Please try again from your profile.", true); return false;
      }
      pendingSlot(id); location.assign(link.href); return true;
    }, "Continue to checkout");
  }

  async function checkCoinPayment(id) {
    try {
      var result = await A.call("/account/web/coin-payment-status", { slotId: id });
      if (!result.ok) {
        openSheet("Payment status unavailable", function (body) {
          body.appendChild(el("p", "", result.data.error || "Close this window and check your payment again from My coins."));
        }, null);
        return;
      }
      if (!result.data.paid) {
        if (result.data.checkoutState === "ready" || result.data.checkoutState === "retryable") {
          beginCheckout({ slotId: id, state: "unpaid" });
        } else {
          openSheet("Payment in progress", function (body) {
            body.appendChild(el("p", "", "We’re waiting for payment confirmation. You can check this purchase again from My coins."));
          }, null);
        }
        return;
      }
      pendingSlot(null);
      await load();
      if (result.data.coinId) say("Your coin is saved in My coins.");
      else createSheet(state.slots.find(function (s) { return s.slotId === id; }) || { slotId: id, state: "paid", promo: result.data.promo === true });
    } catch (error) { say("Could not confirm the payment yet. Check its status again from this profile.", true); }
  }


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
    if (!slot || slot.state !== "paid") { say("Refresh My coins to check the status of this listing.", true); return; }
    var f = {};
    openSheet("Create your coin", function (body) {
      body.appendChild(el("p", "", (slot.promo === true ? "Your promo covers this listing. Total $0." : "Your creation fee covers this listing.") + " Choose its name, ticker and planned supply. We’ll save it for the app and email your confirmation."));
      f.name = field(body, "Coin name", "c-name", "text", "", { maxlength: "40", required: "" });
      f.symbol = field(body, "Ticker", "c-sym", "text", "", { maxlength: "9", required: "", placeholder: "SOLAR or MOON-STAR" });
      body.appendChild(el("p", "empty", T.hint));
      f.description = field(body, "One-line description", "c-desc", "text", "", { maxlength: "400", required: "" });
      f.supply = field(body, "Planned supply", "c-supply", "text", "", { placeholder: "1,000,000", autocomplete: "off", required: "" });
      body.appendChild(el("p", "empty", "Enter the number of coins you plan for this listing. Any future trading price comes from the market."));
      var details = el("details");
      details.appendChild(el("summary", "", "Add tags, a picture, story or links (optional)"));
      body.appendChild(details); body = details;
      f.tags = field(body, "Related hashtags", "c-tags", "text", "", { maxlength: "240", placeholder: "#community #art" });
      body.appendChild(el("p", "empty", "Your signature hashtag is automatic. Add up to seven more, separated by spaces or commas."));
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
      var body = { name: f.name.value.trim(), symbol: f.symbol.value.trim().toUpperCase(), description: f.description.value.trim(), story: f.story.value.trim(), categoryId: f.category.value, supply: sup.value };
      var tags = f.tags.value.trim().split(/[\s,]+/).filter(Boolean).map(function (tag) { return tag.startsWith("#") ? tag : "#" + tag; });
      if (tags.length > 7 || tags.some(function (tag) { return !/^#[a-z0-9_]{2,32}$/i.test(tag); })) {
        sheetSay("Add up to seven hashtags, with 2–32 letters, numbers or underscores each.", true); return false;
      }
      if (tags.length) body.hashtags = tags;
      body.slotId = slot.slotId;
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
      if (!res.ok) {
        sheetSay(res.data.error || "That didn't save. Try again.", true);
        return false;
      }
      var message = "Congratulations! " + body.name + " (" + body.symbol + ") is saved in My coins for the app launch. "
        + (slot.promo === true ? "CovenChain covered your creation fee. Total $0. " : "")
        + "Your confirmation will arrive by email.";
      await load();
      if (res.ok && res.data.coin && res.data.coin.id) {
        $("kit-choice").value = res.data.coin.id;
        showKit();
      }
      var result = $("coin-result");
      result.textContent = message;
      result.hidden = false;
      setTimeout(function () { result.focus(); }, 0);
      return true;
    }, "Save my coin");
  }

  function renderSlots() {
    var box = $("slots"); box.innerHTML = "";
    var slots = state.slots.slice(), remembered = pendingSlot();
    if (remembered && !slots.some(function (s) { return s.slotId === remembered; })) {
      slots.push({slotId: remembered, state: "unpaid"});
    }
    slots.forEach(function (s) {
      var row = el("div", "slot-row");
      var paid = s.state === "paid";
      var label = s.promo === true ? "Promo applied. Your free listing is ready to build." : "Payment confirmed. Your coin is ready to build.";
      row.appendChild(el("span", "", paid ? label : "Coin creation checkout"));
      var button = el("button", paid ? "btn btn-gold" : "btn btn-ghost", paid ? "Build it" : "Review checkout");
      button.type = "button";
      button.addEventListener("click", function () {
        if (paid) createSheet(s); else checkCoinPayment(s.slotId);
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

  /* Wallet connections and delivery are handled in the installed apps. */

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
  function showKit() {
    var choice = $("kit-choice").value;
    var coin = state.coins.find(function (entry) { return entry.id === choice; });
    var blocks = coin ? coin.sharingKit : state.sharingKit;
    if (window.CCSocialLinks) window.CCSocialLinks.share(coin && hashtagOf(coin));
    var area = $("sharing-blocks");
    area.replaceChildren();
    $("kit-caption").textContent = coin ? "Use your hashtag when you post about " + coin.name + ". Paste the HTML into your website to invite readers."
      : "Paste the post into social media or add the HTML link to your website.";
    (blocks || []).forEach(function (item) {
      if (item.key === "invite") return;
      var block = M.copyBlock(item.label, item.value);
      block.className = "kit-block kit-" + item.key;
      if (item.key === "sitefile") {
        var fold = el("details", "kit-file");
        fold.appendChild(el("summary", "", "Website identification file"));
        fold.appendChild(el("p", "", "Save this text in a file named covenant.txt at the top level of your website."));
        fold.appendChild(block);
        area.appendChild(fold);
      } else area.appendChild(block);
    });
  }
  function renderKits(account) {
    state.sharingKit = account.sharingKit || [];
    var picker = $("kit-choice"), previous = picker.value;
    picker.replaceChildren();
    picker.add(new Option("My account", ""));
    state.coins.forEach(function (coin) {
      if (coin.sharingKit) picker.add(new Option(coin.name + (coin.symbol ? " · " + coin.symbol : ""), coin.id));
    });
    picker.value = Array.from(picker.options).some(function (opt) { return opt.value === previous; }) && picker.dataset.ready ? previous
      : (picker.options[1] ? picker.options[1].value : "");
    picker.dataset.ready = "1";
    showKit();
    $("creator-kit").hidden = !account.waitlistInviteUrl;
  }
  var inviteRun=0;
  function clearComparison() {
    ++inviteRun;
    var comparison=$("invite-comparison");
    if (comparison) {comparison.hidden=true; comparison.replaceChildren();}
    $("invite-counts").hidden=true;
    $("invite-activity-status").textContent="";
  }
  window.addEventListener("pagehide",clearComparison);
  window.addEventListener("pageshow",function(e){ if(e.persisted) refreshInviteStats(false); });
  if ("BroadcastChannel" in window) {
    var updates=new BroadcastChannel("cc_session");
    updates.onmessage=function(e){if(e.data==="signed-out")clearComparison();};
  }
  window.addEventListener("storage",function(e){if(e.key==="cc_session_fallback" && !e.newValue)clearComparison();});
  async function refreshInviteStats(manual) {
    var activity = $("invite-activity"), button = $("invite-activity-refresh");
    if (demo || activity.hidden || button.getAttribute("aria-disabled") === "true") return;
    var current=++inviteRun;
    var counts = $("invite-counts"), status = $("invite-activity-status");
    button.setAttribute("aria-disabled", "true");
    status.textContent = "Loading invite activity…";
    var response;
    try { response = await A.call("/account/invite/stats", {}); }
    catch (err) { response = null; }
    finally { button.removeAttribute("aria-disabled"); }
    if (current!==inviteRun || activity.hidden) return;

    var data = response && response.ok && response.data;
    var values = data ? [data.joined, data.creators, data.last30Days] : [];
    if (data && data.ok === true && values.every(function (value) { return Number.isSafeInteger(value) && value >= 0; })) {
      ["invite-joined", "invite-creators", "invite-last-30-days"].forEach(function (id, index) {
        $(id).textContent = values[index].toLocaleString();
      });
      counts.hidden = false;
      var comparison = $("invite-comparison");
      if (comparison && window.CCReferrals) {
        try {
          window.CCReferrals.draw(comparison,data);
          counts.hidden = true;
          var recent = document.createElement("p");
          recent.textContent = "Joins in the last 30 days · " + data.last30Days.toLocaleString();
          comparison.appendChild(recent);
        } catch (error) { comparison.hidden = true; comparison.replaceChildren(); }
      }
      status.textContent = data.joined === 0 ? "No one has joined through your link yet. Copy it above to invite someone."
        : manual ? "Invite activity updated." : "";
    } else if (response && (response.status === 401 || response.status === 403)) {
      counts.hidden = true;
      clearComparison();
      status.textContent = "Sign in again to see your invite activity.";
    } else {
      status.textContent = counts.hidden && $("invite-comparison")?.hidden !== false ? "Couldn’t load invite activity. Select Refresh to try again."
        : "Couldn’t refresh invite activity. These are the last loaded counts.";
    }
  }
  $("invite-activity-refresh").addEventListener("click", function () { refreshInviteStats(true); });

  $("kit-choice").addEventListener("change", showKit);

  function showInvite(url, canName) {
    if (!url) return;
    $("waitlist-invite-link").href = url;
    $("waitlist-invite-link").textContent = url;
    $("copy-waitlist-invite").setAttribute("data-copy", url);
    $("invite-name-edit").hidden = !canName;
    $("waitlist-invite").hidden = false;
  }
  $("invite-name-form").addEventListener("submit", async function (event) {
    event.preventDefault();
    var button = this.querySelector("button");
    if (button.disabled) return;
    button.disabled = true;
    var status = $("invite-name-result");
    try {
      var response = await A.call("/account/invite/name", { name: $("invite-name").value.trim() });
      if (!response.ok) throw new Error(response.data.error || "Could not save your link name.");
      await load();
      showInvite(response.data.url, response.data.canPersonalize);
      status.textContent = "Your link is ready to copy. Your earlier links still work.";
      $("copy-waitlist-invite").focus();
    } catch (error) {
      status.textContent = error.message || "Could not save your link name. Please try again.";
    } finally {
      button.disabled = false;
    }
  });

  async function load() {
    var me;
    if (demo) me = { ok: true, data: window.__ccDemoMe };
    else {
      try { me = await A.signedIn(); }
      catch (err) { say("Could not load your profile. Refresh this page to try again.", true); return; }
    }
    if (!me.ok) {
      if (me.status === 401 || me.status === 403) location.replace(new URLSearchParams(location.search).get("create") === "coin" ? "login.html?mode=code&next=coin" : location.hash === "#creator-kit" ? "login.html?mode=code&next=kit" : "login.html");
      else say("Could not load your profile. Refresh this page to try again.", true);
      return;
    }
    state.email = me.data.account.email;
    state.taxMode = me.data.rules && me.data.rules.webCoinCreation && me.data.rules.webCoinCreation.taxMode;
    function showIdentity(profile) {
      var host = $("member-profile");
      if (!host || !window.CCIdentity || !profile) return;
      host.hidden = false;
      $("who").textContent = "Signed in";
      window.CCIdentity.mount(host, profile, showIdentity);
    }
    $("who").textContent = "Signed in";
    showIdentity(me.data.account.profile);
    if (!demo) {
      async function refreshIdentity() {
        if (document.hidden || document.querySelector("dialog.cc-identity[open]")) return;
        try {
          var latest = await A.call("/account/me");
          if (latest.ok && latest.data.account.email === state.email) showIdentity(latest.data.account.profile);
          else if (latest.status === 401 || latest.status === 403 || latest.ok) location.reload();
        } catch (_) { /* Keep the current screen usable when offline. */ }
      }
      document.addEventListener("visibilitychange", refreshIdentity);
      window.addEventListener("pageshow",function(event){ if(event.persisted)refreshIdentity(); });
    }
    showInvite(me.data.account.waitlistInviteUrl, me.data.account.canNameInvite === true);
    $("invite-notice-copy").textContent = me.data.waitlistReservation && me.data.waitlistReservation.member ? "We’ll email you when an invited friend creates their first coin." : "";
    state.coins = me.data.coins || [];
    if (!demo && window.CCSocialLinks) window.CCSocialLinks.load(state.coins);
    var analytics = $("contest-admin");
    if (!demo && analytics && !analytics.dataset.checked) {
      analytics.dataset.checked = "1";
      A.call("/account/admin/analytics", {action:"status"}).then(function (r) {
        analytics.hidden = !(r.ok && r.data && r.data.role === "analytics");
      }).catch(function () { analytics.hidden = true; });
    }
    renderKits(me.data.account);
    if (!demo && me.data.account.waitlistInviteUrl && $("invite-activity").hidden) {
      $("invite-activity").hidden = false;
      refreshInviteStats(false);
    }
    state.slots = me.data.slots || [];
    var offer = me.data.firstCoinOffer;
    state.firstCoinOffer = offer && offer.totalCents === 0 && offer.code ? offer : null;
    // Existing wallet records stay on the backend; the website does not activate them.
    state.hasPassword = !!(me.data.account && me.data.account.hasPassword);
    state.canUseShortTickers = !!(me.data.account && me.data.account.membership && me.data.account.membership.canUseShortTickers === true);
    var membership = $("membership-status");
    if (membership) membership.textContent = state.canUseShortTickers
      ? "Reaper membership active · You can choose 3–8-character tickers, including ABCD-EFGH."
      : "Reaper is our top membership tier, with exclusive 3–4-character tickers. Other creators can choose 5–8 characters, including ABCD-EFGH. Membership sales are not open yet.";
    renderDeck(); renderSlots(); renderPassword();
    var q = new URLSearchParams(location.search);

    var promoCredit = state.slots.find(function (s) { return s.state === "paid" && s.promo === true; });
    var paidCredit = state.slots.find(function (s) { return s.state === "paid" && s.promo !== true; });
    var offer = state.firstCoinOffer;
    var unpaid = state.slots.filter(function (s) { return s.state === "unpaid"; });
    var remembered = pendingSlot();
    var resumeId = remembered || (unpaid.length === 1 ? unpaid[0].slotId : null);
    var resumeLabel = state.coins.length ? "Resume checkout for an additional listing" : "Resume checkout";
    var paidLabel = paidCredit ? "Use a paid listing credit" : resumeId ? resumeLabel : "Continue with paid checkout";
    var label = promoCredit ? "Finish my free coin" : offer ? "Create a free coin"
      : paidCredit ? "Finish creating my coin" : resumeId ? paidLabel : state.coins.length ? "Create another paid listing" : "Create my coin";
    function openPaidCoin() {
      if (paidCredit) return createSheet(paidCredit);
      if (resumeId) return checkCoinPayment(resumeId);
      beginCheckout();
    }
    function openCoin() {
      if (promoCredit) return createSheet(promoCredit);
      if (offer) return beginPromo();
      openPaidCoin();
    }
    var showCreateInKit = promoCredit || offer || !state.coins.length;
    $("kit-my-coins").textContent = showCreateInKit ? label : "My coins ↓";
    $("kit-my-coins").onclick = showCreateInKit ? function (event) { event.preventDefault(); openCoin(); } : null;
    $("reserve-open").textContent = label;
    $("reserve-open").onclick = openCoin;
    $("reserve-paid").textContent = paidLabel;
    $("reserve-paid").hidden = !(promoCredit || offer);
    $("reserve-paid").onclick = openPaidCoin;
    $("reserve-coin").hidden = false;
    $("coin-price").textContent = promoCredit ? "Promo applied. Finish your prelaunch listing for $0."
      : offer ? "Use " + offer.code + " for one free prelaunch listing on this account. Total $0 without a card."
      : paidCredit ? "Your payment is confirmed. Finish this coin with your existing purchase."
      : "Each prelaunch listing has a $1.00 creation fee and $0.34 processing fee, for a $1.34 subtotal before applicable sales tax.";
    var returned = q.get("paid") === "1", canceled = q.get("canceled") === "1";
    var cartReturn = !!q.get("cart") && returned, cartCancel = q.get("cart_canceled") === "1";
    if (q.get("create") === "coin" || returned || canceled || cartCancel) {
      var here = new URL(location.href);
      ["create", "paid", "canceled", "cart", "cart_canceled"].forEach(function (key) { here.searchParams.delete(key); });
      history.replaceState(null, "", here);
      if (cartReturn || cartCancel) { say(cartCancel ? "Cart checkout was canceled." : "Your cart payment is being confirmed. Your purchases will appear in My coins."); return; }
      if (returned && (remembered || (!paidCredit && resumeId))) { await checkCoinPayment(resumeId); return; }
      if (returned && paidCredit) createSheet(paidCredit);
      else if (returned) say("Your payment is being confirmed. Refresh your profile to check your purchase.");
      else if (canceled) say("Checkout was canceled. You can resume it from My coins.");
      else if (promoCredit || offer || paidCredit) openCoin();
      else {
        if (state.coins.length) {
          var result = $("coin-result");
          result.textContent = state.coins.length === 1 ? state.coins[0].name + " is saved in your account."
            : "Your " + state.coins.length + " saved listings are in your account.";
          result.hidden = false;
        }
        $("my-coins-h").focus();
      }
    }
    if (q.get("live")) { var c = state.coins.find(function (x) { return x.liveUrl; }); if (c) M.showPip(c.name, c.liveUrl); }
    if (q.get("topup") === "paid" || q.get("topup") === "canceled") say("Funding is a planned app feature. Your account retains its existing records; this website does not offer top-ups.");
  }
  $("logout").addEventListener("click", async function () { if (!demo) await A.logout(); location.replace("index.html?info=1"); });

  function boot() { load(); status(); market(); }
  if (demo && !window.__ccDemoMe) {
    var s = document.createElement("script"); s.src = "js/dashboard-demo.js"; s.onload = boot; document.body.appendChild(s);
  } else boot();
})();
