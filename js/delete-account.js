(() => {
  "use strict";
  const element = id => document.getElementById(id);
  const start = element("start"), confirm = element("confirm"), status = element("status");
  let email = "";
  async function send(form, action, data, success) {
    if (form.dataset.busy) return;
    form.dataset.busy = "1";
    const buttons = Array.from(form.querySelectorAll("button"));
    buttons.forEach(b => { b.disabled = true; });
    status.textContent = "Please wait…";
    try {
      const response = await fetch(window.COVENCHAIN_CONFIG.ACCOUNT_API + "/account/safety/delete-" + action, {
        method: "POST", credentials: "omit", headers: {"Content-Type":"application/json"}, body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw Error(result.error || "Please try again.");
      success(result);
    } catch (error) { status.textContent = error.message || "Could not reach Covenchain. Please try again."; }
    finally { delete form.dataset.busy; buttons.forEach(b => { b.disabled = false; }); }
  }
  start.addEventListener("submit", event => {
    event.preventDefault();
    email = element("email").value.trim().toLowerCase();
    send(start, "start", {email}, () => {
      start.hidden = true; confirm.hidden = false;
      element("destination").textContent = "Check " + email + " for the code. It expires in 15 minutes.";
      status.textContent = ""; element("code").focus();
    });
  });
  confirm.addEventListener("submit", event => {
    event.preventDefault();
    if (!element("consent").checked) return;
    send(confirm, "confirm", {email, code: element("code").value.trim(), confirm: true}, result => {
      confirm.reset(); confirm.hidden = true;
      try { localStorage.removeItem("cc_session_fallback"); } catch (_) {}
      document.cookie = "cc_acct=; Path=/; Max-Age=0; SameSite=Lax; Secure";
      status.textContent = (result.pending ? "Your verified deletion request is processing." : "Your Covenchain account has been deleted.") + " Reference " + result.reference + ".";
    });
  });
  element("restart").addEventListener("click", () => {
    confirm.reset(); confirm.hidden = true; start.hidden = false; status.textContent = ""; element("email").focus();
  });
})();
