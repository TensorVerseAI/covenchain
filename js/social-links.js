(function () {
  "use strict";

  const providers = {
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
    if (consent.origin !== providers[provider.id].origin || consent.username || consent.password ||
        consent.searchParams.getAll("state").length !== 1 ||
        consent.searchParams.get("state") !== result.data.state) {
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
      const items = availableProviders.map(renderProvider);
      if (Array.isArray(result.data.privateReview)) {
        for (const id of ["tiktok","snapkit"]) {
          if (result.data.privateReview.includes(id)) items.push(reviewControl(id));
        }
      }
      cards.replaceChildren(...items);
      renderShare();
      panel.hidden = !items.length;
      for (const intro of panel.querySelectorAll("[data-regular-connection]")) {
        intro.hidden = !availableProviders.length;
      }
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

  async function load(coins) {
    eligibleCoins = coins.filter(coin => coin && coin.sharingKit && typeof coin.id === "string");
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
