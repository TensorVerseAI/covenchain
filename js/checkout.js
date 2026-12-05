(() => {
  const API = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com";
  const params = new URLSearchParams(location.search);
  const form = document.getElementById("checkout-form");
  const paid = document.getElementById("paid-panel");
  const statusEl = document.getElementById("checkout-status");
  const feePrice = document.querySelector(".fee-price");
  const codeInput = document.getElementById("code");
  if (params.get("code")) codeInput.value = params.get("code");

  if (params.get("paid") === "1") {
    form.hidden = true;
    paid.hidden = false;
  }
  if (params.get("canceled") === "1") {
    setStatus("Checkout was canceled. You can try again.", true);
  }

  function setStatus(text, err) {
    statusEl.textContent = text || "";
    statusEl.classList.toggle("is-err", !!err);
    statusEl.classList.toggle("is-ok", !err && !!text);
  }

  function chargeUsd() {
    return Math.ceil(((1 + 0.3) / (1 - 0.029)) * 100 - 1e-9) / 100;
  }

  if (feePrice) feePrice.textContent = "$" + chargeUsd().toFixed(2);

  fetch(API + "/founder/config")
    .then((r) => r.json())
    .then((cfg) => {
      if (cfg && cfg.exampleCharge && feePrice) {
        feePrice.textContent = "$" + Number(cfg.exampleCharge).toFixed(2);
      }
    })
    .catch(() => {});

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = codeInput.value.trim();
    if (code.length < 20) {
      setStatus("Enter the waitlist code from your email.", true);
      return;
    }
    const btn = document.getElementById("pay-btn");
    btn.disabled = true;
    setStatus("Opening checkout…");
    try { window.CovenchainAnalytics && CovenchainAnalytics.track("checkout_clicked"); } catch (err) {}
    try {
      const res = await fetch(API + "/founder/checkout", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ code, starting_amount_usd: 1 })
      });
      const body = await res.json();
      if (body && body.paid) {
        form.hidden = true;
        paid.hidden = false;
        setStatus("Already paid. Check your email for your coin key.");
        return;
      }
      if (!res.ok || !body.url) {
        setStatus(body.error || "Checkout didn’t start.", true);
        btn.disabled = false;
        return;
      }
      location.href = body.url;
    } catch (err) {
      setStatus("Checkout didn’t start.", true);
      btn.disabled = false;
    }
  });
})();
