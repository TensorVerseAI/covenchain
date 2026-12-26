(function () {
  "use strict";

  const providers = {
    facebook: {
      label: "Facebook Pages", origin: "https://www.facebook.com",
      detail: "Use a Facebook Page you manage. We check Page posts."
    },
    instagram: {
      label: "Instagram", origin: "https://www.instagram.com",
      detail: "Use an Instagram professional account. We check captions and show available likes and comments."
    },
    tiktok: { label: "TikTok", origin: "https://www.tiktok.com", detail: "We check video captions." },
    youtube: {
      label: "YouTube", origin: "https://accounts.google.com",
      detail: "We check titles and descriptions. Only you can see the engagement numbers for your latest match."
    },
    x: {
      label: "X", origin: "https://x.com",
      detail: "Available with an active Assassin or Reaper membership. We read your public posts and their public engagement counts, measured once a week."
    }
  };
  const panel = document.getElementById("connected-socials");
  const cards = document.getElementById("social-providers");
  const notice = document.getElementById("social-notice");
  const sharing = document.getElementById("social-sharing");
  const number = new Intl.NumberFormat();
  let eligibleCoins = [];
  let availableProviders = [];
  let selectedHashtag = "";
  let currentLoad = 0;

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function button(text, style = "ghost") {
    const node = element("button", text, "btn btn-" + style);
    node.type = "button";
    return node;
  }

  function dateText(date) {
    const d = new Date(date);
    if (!date || !Number.isFinite(d.getTime())) return "";
    return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }

  async function connect(provider) {
    const result = await window.CCAccount.call("/account/social/start", {
      provider: provider.id, coinId: eligibleCoins[0].id, consent: true
    });
    if (!result.ok || typeof result.data.state !== "string" || !result.data.state ||
        typeof result.data.url !== "string") throw new Error("OAuth start unavailable");
    const consent = new URL(result.data.url);
    const isTikTokBridge = provider.id === "tiktok" && result.data.bridge === "quantcap" &&
      (consent.origin + consent.pathname === "https://n1cgalshbf.execute-api.us-east-1.amazonaws.com/api/tiktok/start" ||
       consent.origin + consent.pathname === "https://quantcapapp.com/social-return.html") &&
      consent.searchParams.getAll("partner_link").length === 1 &&
      Boolean(consent.searchParams.get("partner_link"));
    if (consent.username || consent.password || (!isTikTokBridge && (
        consent.origin !== providers[provider.id].origin ||
        consent.searchParams.getAll("state").length !== 1 ||
        consent.searchParams.get("state") !== result.data.state))) {
      throw new Error("Unexpected OAuth destination");
    }
    sessionStorage.setItem("cc_social_oauth_state", result.data.state);
    window.location.assign(consent.href);
  }

  const ENGAGEMENT_ONLY_TITLE = "Social Media Connections — Engagement Measurement Only (Read-Only):";
  const ENGAGEMENT_ONLY_TEXT = "Connecting TikTok or any other social media account to Covenchain is strictly read-only and used solely to " +
    "measure public engagement (such as views, likes, shares, and reach). We do not post on your behalf, modify your account, or use your " +
    "social media connection for any purpose other than engagement measurement.";

  function engagementOnlyNotice() {
    const box = element("p", "", "social-engagement-only");
    box.setAttribute("role", "note");
    box.style.cssText = "border:2px solid var(--gold, #d4af37);border-radius:10px;padding:.6rem .75rem;margin:0 0 .6rem;";
    box.append(element("strong", ENGAGEMENT_ONLY_TITLE), document.createTextNode(" " + ENGAGEMENT_ONLY_TEXT));
    return box;
  }

  function connectionForm(provider, label) {
    const form = element("form");
    form.append(engagementOnlyNotice());
    const consent = element("label", "", "social-consent");
    const checkbox = element("input");
    checkbox.type = "checkbox";
    checkbox.required = true;
    consent.append(checkbox, element("span", "Allow Covenchain to read matching " + label + " posts and available engagement."));

    const submit = button("Connect " + label, "gold");
    submit.type = "submit";
    form.append(consent, submit);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!checkbox.checked || !eligibleCoins.length) return;
      submit.disabled = true;
      notice.textContent = "Opening " + label + "…";
      try {
        await connect(provider);
      } catch {
        notice.textContent = "Could not start your " + label + " connection. Try again.";
        submit.disabled = false;
      }
    });
    return form;
  }

  function renderProvider(provider) {
    const { label, detail } = providers[provider.id];
    const card = element("section", "", "social-provider");
    const heading = element("h3", label);
    heading.id = "social-name-" + provider.id;
    card.setAttribute("aria-labelledby", heading.id);
    card.append(heading);
    if (detail && !provider.connected) card.append(element("p", detail));
    card.append(element("p", provider.ranking === true && provider.id !== "youtube"
      ? "Eligible activity can count toward coin rankings." : "Activity from this account stays out of coin rankings."));

    if (provider.connected) {
      card.append(element("p", provider.needsLogin
        ? "Permission expired. Disconnect, then connect again to check new activity." : "Connected"));

      const hasCount = key => Number.isSafeInteger(provider[key]) && provider[key] >= 0;
      if (hasCount("matched")) card.append(element("p", number.format(provider.matched)
        + (provider.matched === 1 ? " matching post" : " matching posts"), "social-counts"));
      const counts = [["views", "view", "views"], ["likes", "like", "likes"], ["comments", "comment", "comments"]]
        .filter(([key]) => hasCount(key) && (provider.id !== "instagram" || key !== "views"))
        .map(([key, singular, plural]) => number.format(provider[key]) + " " + (provider[key] === 1 ? singular : plural));
      if (counts.length) card.append(element("p", (provider.id === "youtube" ? "Latest match · " : "Matching posts · ")
        + counts.join(" · "), "social-counts"));
      const time = dateText(provider.checkedAt);
      if (time) card.append(element("p", "Last checked " + time));

      const actions = element("div", "", "social-actions");
      const check = button("Check " + label + " activity");
      const disconnect = button("Disconnect " + label);
      check.disabled = provider.needsLogin === true;
      check.addEventListener("click", () => update(provider.id, label, "check", check, disconnect));
      disconnect.addEventListener("click", () => update(provider.id, label, "disconnect", check, disconnect));
      actions.append(check, disconnect);
      card.append(actions);
      if (provider.id === "youtube" && provider.sharingLive) {
        const end = button("Stop sharing my live");
        end.addEventListener("click", () => update(provider.id, label, "end", end, disconnect));
        card.append(end);
      } else if (provider.id === "youtube" && !provider.needsLogin) {
        const live = button("Check and share my live");
        const explanation = element("p", "Already live? Add the three live tags from your sharing kit. Tap below to share the public stream with members.");
        explanation.id = "social-live-explanation";
        live.setAttribute("aria-describedby", explanation.id);
        live.addEventListener("click", () => shareLive(live));
        card.append(explanation, live);
      }
    } else {
      card.append(element("p", "Read-only. Covenchain saves access to the account and matched activity. You can disconnect here at any time."));
    }

    if (!provider.connected) {
      if (eligibleCoins.length) card.append(connectionForm(provider, label));
      else card.append(element("p", "Save a coin first to connect " + label + "."));
    }
    return card;
  }

  async function update(provider, label, action, check, disconnect) {
    const priorCheck = check.disabled;
    check.disabled = true;
    disconnect.disabled = true;
    notice.textContent = action === "check" ? "Checking " + label + " activity…" : "Disconnecting " + label + "…";
    try {
      const result = await window.CCAccount.call("/account/social/" + action, { provider });
      if (action === "check" && result.status === 429) {
        notice.textContent = "Checked recently. Please wait 15 minutes between checks.";
        return;
      }
      if (!result.ok || result.data.ok !== true) throw new Error("Update unavailable");
      notice.textContent = action === "check" ? label + " activity checked." :
        action === "end" ? "Live sharing stopped." : label + " disconnected." +
        (result.data.revoked === false ? " Also remove Covenchain in your " + label + " app permissions." : "");
      if (!await refresh()) {
        notice.textContent += " Refresh the dashboard to see the updated status.";
      }
    } catch {
      notice.textContent = action === "end" ? "Could not stop sharing. Refresh and try again." :
        action === "check" ? "Could not check " + label + " activity. Try again."
        : "Could not disconnect " + label + ". Try again.";
    } finally {
      check.disabled = priorCheck;
      disconnect.disabled = false;
    }
  }

  function reviewControl(provider) {
    const snap = provider === "snapkit";
    const section = element("section", "", "social-provider");
    section.append(element("h3", snap ? "Snapchat · Staging" : "TikTok · Sandbox"));
    section.append(engagementOnlyNotice());
    section.append(element("p", snap
      ? "Check your Snapchat display name once with Login Kit. This cannot read Stories or measure views."
      : "See your TikTok display name and a summary of up to 20 recent public videos. This includes views, likes, comments and shares."));
    section.append(element("p", "Private test only. Nothing is posted, saved to your profile or counted in rankings."));
    const label = element("label", "", "social-consent");
    const check = element("input");
    check.type="checkbox";
    check.autocomplete="off";
    label.append(check,document.createTextNode("Allow this one-time check"));
    const start = button(snap ? "Continue with Snapchat" : "Continue with TikTok","gold");
    start.disabled=true;
    check.onchange=()=>{start.disabled=!check.checked;};
    start.onclick=async()=>{
      if(!check.checked || start.disabled)return;
      check.disabled=start.disabled=true;
      try{
        const result=await window.CCAccount.call("/account/social/review-start",{provider,consent:true});
        if(!result.ok || !section.isConnected || typeof result.data.state!=="string" ||
            !/^review_[A-Za-z0-9_-]{43}$/.test(result.data.state))throw Error();
        const u=new URL(result.data.url);
        if(u.origin+u.pathname!==(snap?"https://accounts.snapchat.com/accounts/oauth2/auth":"https://www.tiktok.com/v2/auth/authorize/") ||
           u.username||u.password||u.hash||u.searchParams.getAll("state").length!==1||
           u.searchParams.get("state")!==result.data.state||
           u.searchParams.get("redirect_uri")!=="https://covenchain.xyz/social-return.html")throw Error();
        sessionStorage.setItem("cc_social_oauth_state",result.data.state);
        window.location.assign(u.href);
      }catch{
        check.disabled=start.disabled=false;
        notice.textContent="Could not open the test. Check your session and provider setup before retrying.";
      }
    };
    section.append(label,start);
    return section;
  }

  async function refresh() {
    const request = ++currentLoad;
    try {
      const result = await window.CCAccount.call("/account/social/status");
      if (request !== currentLoad) return false;
      if (!result.ok || !Array.isArray(result.data.providers)) return false;
      availableProviders = result.data.providers.filter(p => p && Object.hasOwn(providers, p.id));
      statusLoaded = true;
      const items = availableProviders.map(renderProvider);
      if (Array.isArray(result.data.privateReview)) {
        for (const id of ["tiktok","snapkit"]) {
          if (result.data.privateReview.includes(id)) items.push(reviewControl(id));
        }
      }
      cards.replaceChildren(...items);
      renderShare();
      renderAuto();
      panel.hidden = false;
      for (const intro of panel.querySelectorAll("[data-regular-connection]")) intro.hidden = true;
      cards.hidden = true; cards.style.display = "none";
      return items.length > 0;
    } catch {
      return false;
    }
  }

  async function shareLive(button) {
    button.disabled = true;
    notice.textContent = "Checking for your tagged public YouTube stream…";
    try {
      const result = await window.CCAccount.call("/account/social/live", { provider: "youtube", consent: true });
      if (!result.ok || result.data.ok !== true || typeof result.data.live !== "boolean") {
        throw new Error("Live check unavailable");
      }
      notice.textContent = result.data.live
        ? "Your YouTube stream is shared with members."
        : "No matching public stream is live right now. Make sure its title or description includes all three live tags.";
      await refresh();
    } catch {
      notice.textContent = "Could not check your YouTube stream. Try again.";
    } finally {
      button.disabled = false;
    }
  }


  // ---- Automatic Engagement (5 connectors) and Manual Share (6 copy-block platforms) ----
  // Default view stays clean: compact colorful buttons under each heading. Details open in a popup.
  const AUTO_PLATFORMS = ["facebook", "instagram", "youtube", "tiktok", "x"];
  const MANUAL_PLATFORMS = [["snapchat", "Snapchat"], ["twitch", "Twitch"], ["linkedin", "LinkedIn"],
    ["discord", "Discord"], ["pinterest", "Pinterest"], ["reddit", "Reddit"]];
  const ACCENTS = {
    facebook: "#4d8dff", instagram: "#e0457b", youtube: "#ff4d4d", tiktok: "#25f4ee", x: "#f4f7fb",
    snapchat: "#fffc00", twitch: "#a970ff", linkedin: "#4d9bea", discord: "#7b85f5", pinterest: "#ff4d5e", reddit: "#ff6a33"
  };
  const APPROVAL_NOTICE = "Waiting on platform approval — this button activates automatically once review clears.";
  const AFFILIATE_NOTE = "Your short link already carries your affiliate credit.";
  const READ_ONLY_NOTE = "Read-only engagement measurement. Covenchain never posts on your behalf or changes your account.";
  const X_WEEKLY_NOTE = "X engagement measurement is weekly for active Assassin and Reaper members.";
  let statusLoaded = false;
  let autoSection = null;
  let manualSection = null;
  let pip = null;
  const kitCache = new Map();

  function ensureSections() {
    if (autoSection || !cards || !cards.parentNode) return;
    autoSection = element("section", "", "social-auto-engagement");
    autoSection.id = "automatic-engagement";
    manualSection = element("section", "", "social-manual-share");
    manualSection.id = "manual-share";
    cards.parentNode.insertBefore(autoSection, cards);
    cards.parentNode.appendChild(manualSection);
    // Detailed connection cards live inside the popup, not on the default view.
    cards.hidden = true; cards.style.display = "none";
    for (const intro of panel.querySelectorAll("[data-regular-connection]")) intro.hidden = true;
    const legal = document.getElementById("social-engagement-only");
    if (legal) legal.hidden = true;
  }

  function chip(id, label, onTap) {
    const accent = ACCENTS[id] || "#00f9fd";
    const node = button("", "ghost");
    node.className = "btn social-chip";
    node.dataset.provider = id;
    node.setAttribute("aria-label", label);
    node.style.cssText = "display:inline-flex;align-items:center;gap:.5rem;min-height:44px;border-radius:22px;padding:.45rem .95rem;" +
      "border:1.5px solid " + accent + ";background:" + accent + "22;color:var(--cream, #f4f7fb);font-weight:700;";
    const dot = element("span");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = "width:10px;height:10px;border-radius:50%;background:" + accent + ";display:inline-block;";
    node.append(dot, element("span", label));
    node.addEventListener("click", onTap);
    return node;
  }

  function chipGrid() {
    const grid = element("div", "", "social-chip-grid");
    grid.style.cssText = "display:flex;flex-wrap:wrap;gap:.6rem;margin:.4rem 0 .2rem;";
    return grid;
  }

  function closePip() {
    if (!pip) return;
    // Put a borrowed connection card back so it can open again later.
    const borrowed = pip.querySelector(".social-provider");
    if (borrowed && cards) cards.append(borrowed);
    pip.remove();
    pip = null;
  }

  function openPip(id, title) {
    closePip();
    const accent = ACCENTS[id] || "#00f9fd";
    pip = element("div", "", "social-pip-backdrop");
    pip.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:20px;z-index:1000;";
    const box = element("div", "", "social-pip");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", title);
    box.style.cssText = "width:min(440px,100%);max-height:88vh;overflow:auto;border:1.5px solid " + accent + ";border-radius:20px;" +
      "background:var(--ink-3, #0a0c12);color:var(--cream, #f4f7fb);padding:18px;display:grid;gap:.7rem;";
    const head = element("div");
    head.style.cssText = "display:flex;align-items:center;gap:.5rem;";
    const dot = element("span");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = "width:10px;height:10px;border-radius:50%;background:" + accent + ";display:inline-block;";
    const heading = element("h3", title);
    heading.style.cssText = "flex:1;margin:0;";
    const close = button("✕", "ghost");
    close.setAttribute("aria-label", "Close");
    close.addEventListener("click", closePip);
    head.append(dot, heading, close);
    box.append(head);
    pip.append(box);
    pip.addEventListener("click", event => { if (event.target === pip) closePip(); });
    document.addEventListener("keydown", function esc(event) {
      if (event.key === "Escape") { closePip(); document.removeEventListener("keydown", esc); }
    });
    document.body.append(pip);
    return box;
  }

  function openAuto(id) {
    const label = providers[id].label;
    const box = openPip(id, label);
    box.append(element("p", READ_ONLY_NOTE));
    if (id === "x") box.append(element("p", X_WEEKLY_NOTE));
    const provider = availableProviders.find(item => item.id === id);
    const card = provider ? document.getElementById("social-name-" + id) : null;
    if (card && card.parentNode) {
      box.append(element("p", provider.connected ? "Connected" : "Ready to connect"));
      const detail = card.parentNode;
      detail.hidden = false;
      // Keep the popup brief: drop repeated headings, details and the long notice already summarized above.
      for (const node of detail.querySelectorAll("h3, .social-engagement-only")) node.hidden = true;
      const paragraphs = [...detail.querySelectorAll(":scope > p")];
      for (const node of paragraphs) node.hidden = true;
      box.append(detail);
      const observer = new MutationObserver(() => {
        // A refresh redraws the cards; close the popup rather than show a detached card.
        if (!detail.isConnected) { observer.disconnect(); closePip(); }
      });
      observer.observe(cards, { childList: true });
      return;
    }
    const connect = button("Connect", "ghost");
    connect.setAttribute("aria-label", "Connect " + label);
    connect.style.cssText = "min-height:46px;border-radius:23px;border:1.5px solid var(--cyan, #00f9fd);color:var(--cyan, #00f9fd);font-weight:700;";
    const note = element("p", "");
    note.setAttribute("role", "status");
    note.hidden = true;
    connect.addEventListener("click", () => {
      note.textContent = statusLoaded ? APPROVAL_NOTICE : "Checking connection status…";
      note.hidden = false;
    });
    box.append(connect, note);
  }

  function renderAuto() {
    ensureSections();
    if (!autoSection) return;
    autoSection.replaceChildren(element("h3", "Automatic Engagement"));
    const grid = chipGrid();
    for (const id of AUTO_PLATFORMS) grid.append(chip(id, providers[id].label, () => openAuto(id)));
    autoSection.append(grid);
  }

  async function shareKit(provider) {
    if (kitCache.has(provider)) return kitCache.get(provider);
    const coin = eligibleCoins[0];
    if (!coin) throw new Error("Save a coin first");
    const result = await window.CCAccount.call("/account/social/share-kit", { provider: provider, coinId: coin.id });
    if (!result.ok || typeof result.data.copy !== "string" || typeof result.data.url !== "string") throw new Error("Share kit unavailable");
    kitCache.set(provider, result.data);
    return result.data;
  }

  function copyBlockText(kit) {
    const copy = kit.copy;
    if (copy.includes("@covenchain") && copy.includes(kit.hashtag) && copy.includes(kit.url)) return copy;
    const tags = Array.isArray(kit.hashtags) && kit.hashtags.length ? kit.hashtags.join(" ") : kit.hashtag;
    return "Check out my coin on Covenchain.\n@covenchain " + kit.hashtag + "\n" + tags + "\n" + kit.url;
  }

  async function openManual(id, label) {
    const box = openPip(id, label);
    const status = element("p", "Getting your Copy Block…");
    status.setAttribute("role", "status");
    box.append(status);
    try {
      const kit = await shareKit(id);
      if (!box.isConnected) return;
      const text = copyBlockText(kit);
      const pre = element("pre", text, "copy-block");
      pre.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:.7rem;border:1px solid var(--line, #2a2f3a);border-radius:12px;font:inherit;";
      const copy = button("Copy Block", "gold");
      copy.setAttribute("aria-label", "Copy Block for " + label);
      copy.addEventListener("click", async () => {
        try {
          if (!navigator.clipboard) throw new Error("Clipboard unavailable");
          await navigator.clipboard.writeText(text);
          status.textContent = "Copy Block copied. " + AFFILIATE_NOTE;
        } catch (_) {
          status.textContent = "Select the text to copy it. " + AFFILIATE_NOTE;
        }
      });
      status.textContent = AFFILIATE_NOTE;
      box.append(pre, copy);
    } catch (_) {
      status.textContent = eligibleCoins.length
        ? "Could not get your Copy Block. Refresh and try again." : "Save a coin first to get your Copy Block.";
    }
  }

  function renderManual() {
    ensureSections();
    if (!manualSection) return;
    manualSection.replaceChildren(element("h3", "Manual Share (Links & Hashtags)"));
    const grid = chipGrid();
    for (const [id, label] of MANUAL_PLATFORMS) grid.append(chip(id, label, () => openManual(id, label)));
    manualSection.append(grid);
  }

  async function load(coins) {
    eligibleCoins = coins.filter(coin => coin && coin.sharingKit && typeof coin.id === "string");
    kitCache.clear();
    renderAuto();
    renderManual();
    panel.hidden = false;
    if (location.hash === "#connected-socials") panel.open = true;
    await refresh();
    if (panel.open && !panel.hidden && location.hash === "#connected-socials") {
      panel.scrollIntoView({ block: "start" });
    }
  }

  function isMention(value) {
    return typeof value === "string" && /^@[a-zA-Z0-9_.]{1,100}$/.test(value);
  }

  function renderShare() {
    const mentions = new Map();
    for (const provider of availableProviders) {
      if (!isMention(provider.mention)) continue;
      const labels = mentions.get(provider.mention) || [];
      labels.push(providers[provider.id].label);
      mentions.set(provider.mention, labels);
    }
    sharing.replaceChildren();
    sharing.hidden = !selectedHashtag || !mentions.size;
    if (sharing.hidden) return;
    for (const [mention, labels] of mentions) {
      const label = "Post tags for " + labels.join(", ");
      const block = window.CCMedia.copyBlock(label, mention + " " + selectedHashtag);
      block.className = "kit-block kit-social-tags";
      sharing.append(block);
    }
    const youtube = availableProviders.find(provider => provider.id === "youtube" && isMention(provider.mention));
    if (youtube) {
      const live = window.CCMedia.copyBlock("Live tags for YouTube", youtube.mention + " " + selectedHashtag + " #COVLive");
      live.className = "kit-block kit-social-tags";
      sharing.append(live);
    }
  }

  function share(hashtag) {
    selectedHashtag = typeof hashtag === "string" && /^#[a-zA-Z0-9_]{1,100}$/.test(hashtag) ? hashtag : "";
    renderShare();
  }

  window.CCSocialLinks = { load, share };
})();
