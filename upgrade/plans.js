(function () {
  "use strict";
  const api = window.CCAccount;
  const el = id => document.getElementById(id);
  const sessionId = new URLSearchParams(location.search).get("session_id");
  let returningSession = /^cs_test_[A-Za-z0-9]+$/.test(sessionId || "") ? sessionId : null;
  let busy = false;
  let version = 0;

  function setBusy(value) {
    busy = value;
    document.querySelectorAll("main button").forEach(button => { button.disabled = value; });
  }

  function redirectToStripe(value, host) {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== host || url.port || url.username || url.password) {
      throw new Error("Unexpected payment destination");
    }
    location.assign(url.href);
  }

  async function openBilling(path, data, field, host) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await api.call(path, data);
      if (!res.ok || typeof res.data[field] !== "string") throw new Error();
      redirectToStripe(res.data[field], host);
    } catch {
      el("status").textContent = "Could not open billing. Check your membership before trying again.";
      el("retry").hidden = false;
      setBusy(false);
    }
  }

  function planCard(plan, membership, canCheckout) {
    const card = document.createElement("section");
    const title = document.createElement("h2");
    title.textContent = plan.name;
    card.append(title);
    const monthly = plan.monthlyPriceCents;
    const priced = Number.isSafeInteger(monthly) && monthly > 0 && plan.unitAmountCents === monthly && plan.currency === "usd" && plan.interval === "month";
    if (Number.isSafeInteger(monthly) && monthly > 0) {
      const price = document.createElement("p");
      price.className = "price";
      price.textContent = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(monthly / 100) + " per month";
      card.append(price);
    }
    const details = document.createElement("ul");
    const add = text => {
      const item = document.createElement("li");
      item.textContent = text;
      details.append(item);
    };
    if (plan.tier === "free") add("Profile, coin discovery and access to eligible listing offers.");
    if (plan.assistantTrading && plan.allowances) {
      const a = plan.allowances;
      add(a.snipesPerWeek === null ? "Unlimited weekly snipes" : a.snipesPerWeek + " snipes each week");
      add(a.voiceMinutes + " ElevenLabs voice minutes each month");
      add(a.imagineImages + " AI images and " + a.imagineVideoSeconds + " seconds of AI video each month");
      if (plan.connectedBotLimit > 0) add(plan.connectedBotLimit + (plan.connectedBotLimit === 1 ? " connected assistant" : " connected assistants") + " with permissions you choose");
      if (plan.canUseAutonomousOrders) add("Pre-filled safety limits and autonomous orders with compatible wallets");
      if (a.automations > 0) add("Build up to " + a.automations + " automations");
      if (plan.tier === "reaper") add("Highest bot-token allowance");
      if (plan.allowances && plan.allowances.xRanking === true) {
        add("X engagement counted in rankings, measured once a week");
        if (plan.tier === "reaper") add("Double the X ranking points of Assassin");
      }
    }
    if (plan.shortTickers) add("Access to available three- and four-character tickers");
    if (details.childElementCount) card.append(details);
    if (canCheckout && priced && plan.checkoutAvailable && membership.status !== "active") {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Review " + plan.name + " test subscription";
      button.addEventListener("click", () => openBilling("/account/membership/checkout", { tier: plan.tier }, "checkoutUrl", "checkout.stripe.com"));
      card.append(button);
    }
    return card;
  }

  async function load() {
    if (busy) return;
    const currentVersion = ++version;
    setBusy(true);
    el("account").hidden = el("sign-in").hidden = el("retry").hidden = true;
    el("status").textContent = "Checking your account…";
    try {
      const res = returningSession
        ? await api.call("/account/membership/refresh", { sessionId: returningSession })
        : await api.call("/account/membership");
      if (currentVersion !== version) return;
      if (res.status === 401) {
        el("status").textContent = "Use your Covenchain account to see your membership.";
        el("sign-in").hidden = false;
        return;
      }
      if (!res.ok || res.data.ok !== true || !res.data.membership || !Array.isArray(res.data.plans)) throw new Error();
      const { membership, plans, checkoutEnabled, manageAvailable } = res.data;
      const active = membership.status === "active" && plans.find(plan => plan.tier === membership.tier);
      if (active && returningSession) {
        history.replaceState(null, "", location.pathname);
        returningSession = null;
      }
      el("current").textContent = active ? active.name : "Free";
      el("status").textContent = returningSession ? "Waiting for the payment provider to confirm your test subscription." : "";
      el("retry").hidden = !returningSession;
      el("billing-note").textContent = checkoutEnabled
        ? "Beta checkout uses test funds. These are the plan allowances for launch."
        : "Membership purchases are currently closed. These are the plan allowances for launch.";
      el("manage").hidden = manageAvailable !== true;
      el("plans").replaceChildren(...plans.filter(p => p && typeof p.tier === "string" && typeof p.name === "string")
        .map(p => planCard(p, membership, checkoutEnabled === true)));
      el("account").hidden = false;
    } catch {
      el("status").textContent = "Could not load your membership. Please try again.";
      el("retry").hidden = false;
    } finally { setBusy(false); }
  }

  el("retry").addEventListener("click", load);
  el("manage").addEventListener("click", () => openBilling("/account/membership/portal", {}, "portalUrl", "billing.stripe.com"));
  window.addEventListener("pageshow", e => { if (e.persisted) { setBusy(false); void load(); } });
  void load();
})();
