(() => {
  const API = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com";
  const keyForm = document.getElementById("key-form");
  const coinForm = document.getElementById("coin-form");
  const keyInput = document.getElementById("coin-key");
  const keyStatus = document.getElementById("key-status");
  const coinStatus = document.getElementById("coin-status");
  const already = document.getElementById("already");
  const done = document.getElementById("done");
  const ideBox = document.getElementById("ide-open-prompt");
  function setIdePrompt(coin) {
    const H = window.CovenchainHashtags;
    if (!ideBox || !H || !H.ideOpenPrompt) return;
    ideBox.value = H.ideOpenPrompt({ name: coin && coin.name, id: coin && coin.id });
  }
  setIdePrompt(null);
  let coinKey = "";
  let imageKey = "";

  function setStatus(el, text, err) {
    el.textContent = text || "";
    el.classList.toggle("is-err", !!err);
    el.classList.toggle("is-ok", !err && !!text);
  }

  async function api(path, body) {
    const res = await fetch(API + path, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  keyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const key = keyInput.value.trim();
    setStatus(keyStatus, "Checking key…");
    const got = await api("/waitlist/validate", { key });
    if (got.status === 402 || (got.data && got.data.payUrl && !got.data.valid)) {
      setStatus(keyStatus, "Pay the founding creator fee first.", true);
      return;
    }
    if (!got.data.valid) {
      setStatus(keyStatus, "Invalid key. Use the coin key from your payment email.", true);
      return;
    }
    coinKey = key;
    if (got.data.prompt) document.getElementById("prompt").value = got.data.prompt;
    if (got.data.mcpUrl) document.getElementById("mcp-url").textContent = got.data.mcpUrl;
    if (got.data.used && got.data.viewUrl) {
      keyForm.hidden = true;
      already.hidden = false;
      const link = document.getElementById("already-link");
      link.href = got.data.viewUrl;
      return;
    }
    setStatus(keyStatus, "Key unlocked. Create your one coin.");
    coinForm.hidden = false;
  });

  document.getElementById("image").addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    setStatus(coinStatus, "Uploading picture…");
    try {
      const signed = await api("/coins/upload-url", { contentType: file.type, contentLength: file.size });
      if (!signed.ok) {
        setStatus(coinStatus, signed.data.error || "The picture didn’t upload.", true);
        return;
      }
      const form = new FormData();
      const fields = signed.data.fields || {};
      Object.keys(fields).forEach((k) => form.append(k, fields[k]));
      form.append("file", file);
      const put = await fetch(signed.data.url, { method: "POST", body: form });
      if (!put.ok) {
        setStatus(coinStatus, "The picture didn’t upload.", true);
        return;
      }
      imageKey = signed.data.key;
      setStatus(coinStatus, "Picture added.");
    } catch (err) {
      setStatus(coinStatus, "The picture didn’t upload.", true);
    }
  });

  coinForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!coinKey) {
      setStatus(coinStatus, "Unlock the builder with your coin key first.", true);
      return;
    }
    const sup = window.CCSupply ? window.CCSupply.parse(document.getElementById("supply").value) : { value: document.getElementById("supply").value.trim() };
    if (sup.error) {
      setStatus(coinStatus, sup.error, true);
      return;
    }
    const liveUrl = document.getElementById("liveUrl").value.trim();
    const liveConsent = document.getElementById("liveConsent").checked;
    if (liveUrl && !/^https?:\/\//i.test(liveUrl)) {
      setStatus(coinStatus, "Stream link must start with https://", true);
      return;
    }
    if (liveUrl && !liveConsent) {
      setStatus(coinStatus, "Tick the box to confirm you agree to share your stream.", true);
      return;
    }
    const posts = document.getElementById("posts").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const body = {
      key: coinKey,
      name: document.getElementById("name").value.trim(),
      symbol: document.getElementById("symbol").value.trim(),
      description: document.getElementById("description").value.trim(),
      story: document.getElementById("story").value.trim(),
      categoryId: document.getElementById("categoryId").value,
      siteUrl: document.getElementById("siteUrl").value.trim() || undefined,
      videoUrl: document.getElementById("videoUrl").value.trim() || undefined,
      live: document.getElementById("live").checked,
      posts: posts.length ? posts : undefined,
      imageKey: imageKey || undefined,
      supply: sup.value,
      liveUrl: liveUrl || undefined,
      liveConsent: liveUrl ? true : undefined,
      links: {}
    };
    const x = document.getElementById("link-x").value.trim();
    if (x) body.links.x = x;
    if (body.siteUrl) body.links.website = body.siteUrl;
    setStatus(coinStatus, "Creating your coin…");
    const got = await api("/waitlist/coins", body);
    if (got.status === 402) {
      setStatus(coinStatus, "Pay the founding creator fee first.", true);
      return;
    }
    if (!got.ok) {
      setStatus(coinStatus, got.data.error || "The coin didn’t get created.", true);
      return;
    }
    coinForm.hidden = true;
    done.hidden = false;
    const coin = got.data.coin || {};
    const page = got.data.coinPage || ("coin.html?id=" + encodeURIComponent(coin.id || ""));
    document.getElementById("done-link").href = page;
    document.getElementById("badge-box").innerHTML = got.data.badgeHtml || "";
    document.getElementById("covenant").value = got.data.covenantTxt || "";
    document.getElementById("meta-tag").value = got.data.metaTag || "";
    if (got.data.prompt) document.getElementById("prompt").value = got.data.prompt;
    if (ideBox) {
      if (got.data.idePrompt) ideBox.value = got.data.idePrompt;
      else setIdePrompt(coin);
    }
    setStatus(coinStatus, "Your coin is set.");
  });
})();
