(function () {
  var A = window.CCAccount;
  var emailForm = document.getElementById("email-form");
  var codeForm = document.getElementById("code-form");
  var emailInput = document.getElementById("email");
  var codeInput = document.getElementById("code");
  var status = document.getElementById("login-status");
  var sentTo = document.getElementById("sent-to");
  function say(text, err) { status.textContent = text || ""; status.classList.toggle("is-err", !!err); status.classList.toggle("is-ok", !err && !!text); }
  function showCode(email) { emailForm.hidden = true; codeForm.hidden = false; sentTo.textContent = email; codeInput.focus(); }

  emailForm.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var email = emailInput.value.trim();
    if (!email) return;
    say("Sending your code…");
    var res = await A.call("/account/login/start", { email: email, company: document.getElementById("company").value });
    if (!res.ok) { say(res.status === 429 ? "Too many tries. Give it a few minutes." : (res.data.error || "That didn't go through. Try again."), true); return; }
    say("Code sent. Check your inbox.");
    showCode(email);
  });

  async function verify(email, code) {
    say("Signing you in…");
    var res = await A.call("/account/login/verify", { email: email, code: code });
    if (!res.ok) { say(res.data.error || "That code didn't match. Ask for a new one.", true); return; }
    var me = await A.signedIn(res.data.sessionToken);
    if (!me.ok) { say("Signed in, but this browser blocked the session. Allow cookies for covenchain.xyz and try again.", true); return; }
    say("You're in. Opening your dashboard…");
    location.replace("dashboard.html");
  }

  codeForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    verify(sentTo.textContent, codeInput.value.replace(/\D/g, ""));
  });
  document.getElementById("use-other").addEventListener("click", function () { codeForm.hidden = true; emailForm.hidden = false; say(""); });

  var q = new URLSearchParams(location.search);
  var qe = q.get("email"), qc = q.get("code");
  if (qe) emailInput.value = qe;
  if (qe && qc && /^\d{6}$/.test(qc)) {
    history.replaceState(null, "", "login.html");
    showCode(qe);
    codeInput.value = qc;
    verify(qe, qc);
  } else if (/(?:^|;\s*)cc_acct=1/.test(document.cookie)) {
    A.signedIn().then(function (me) { if (me.ok) location.replace("dashboard.html"); });
  }
})();
