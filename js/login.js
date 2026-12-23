/* Sign in: email + password, or an emailed one-time code. Sign up and reset use emailed codes too.
   The session is the same either way: a 30-day HttpOnly cookie, with the bearer-token fallback if a browser refuses it. */
(function () {
  var A = window.CCAccount;
  var $ = function (id) { return document.getElementById(id); };
  var status = $("login-status");
  var VIEWS = ["password", "code", "signup", "reset"];
  var MODE_KEY = "cc_login_mode";

  function say(text, err) { status.textContent = text || ""; status.classList.toggle("is-err", !!err); status.classList.toggle("is-ok", !err && !!text); }
  function mode(m) { try { if (m) localStorage.setItem(MODE_KEY, m); else return localStorage.getItem(MODE_KEY); } catch (e) {} return null; }

  function show(view, opts) {
    VIEWS.forEach(function (v) { $("view-" + v).hidden = v !== view; });
    var tabbed = view === "password" || view === "code";
    $("auth-tabs").hidden = !tabbed;
    $("auth-lead").hidden = !tabbed;
    $("tab-password").setAttribute("aria-selected", view === "password");
    $("tab-code").setAttribute("aria-selected", view === "code");
    $("tab-password").tabIndex = view === "password" ? 0 : -1;
    $("tab-code").tabIndex = view === "code" ? 0 : -1;
    if (tabbed) mode(view);
    say("");
    if (!(opts && opts.keepFocus)) {
      var first = $("view-" + view).querySelector("form:not([hidden]) input:not([tabindex='-1'])");
      if (first && !first.value) first.focus();
    }
  }
  document.querySelectorAll("#auth-tabs [data-view]").forEach(function (b) {
    b.addEventListener("click", function () { show(b.getAttribute("data-view")); });
    b.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { var other = b.id === "tab-password" ? "code" : "password"; show(other); $("tab-" + other).focus(); }
    });
  });
  document.querySelectorAll("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () {
      var to = b.getAttribute("data-go");
      var typed = ($("pw-email").value || $("email").value || $("su-email").value || $("fg-email").value || "").trim();
      if (to === "forgot") {
        show("reset", { keepFocus: true });
        $("forgot-form").hidden = false; $("reset-form").hidden = true;
        if (typed) $("fg-email").value = typed;
        $("fg-email").focus();
      } else if (to === "signup") {
        show("signup", { keepFocus: true });
        $("signup-form").hidden = false; $("signup-code-form").hidden = true;
        if (typed) $("su-email").value = typed;
        (typed ? $("su-password") : $("su-email")).focus();
      } else show(to);
    });
  });
  document.querySelectorAll(".pw-toggle").forEach(function (b) {
    b.addEventListener("click", function () {
      var input = $(b.getAttribute("data-for")); var on = input.type === "password";
      input.type = on ? "text" : "password"; b.textContent = on ? "Hide" : "Show"; b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
  function mirror(from, to) { $(from).addEventListener("input", function () { if (!$(to).value || $(to).dataset.auto) { $(to).value = $(from).value; $(to).dataset.auto = "1"; } }); $(to).addEventListener("input", function () { delete $(to).dataset.auto; }); }
  mirror("pw-email", "email"); mirror("email", "pw-email");

  function busy(form, on) { form.querySelectorAll("button[type=submit]").forEach(function (b) { b.disabled = on; }); }

  /* Any successful sign-in ends here. */
  async function finish(res) {
    var me = await A.signedIn(res.data.sessionToken);
    if (!me.ok) { say("Signed in, but this browser blocked the session. Allow cookies for covenchain.xyz and try again.", true); return; }
    say("You're signed in.");
    location.replace(afterSignIn);
  }
  function failText(res, fallback) {
    if (res.status === 429 && !(res.data && res.data.locked)) return "Too many tries. Give it a few minutes.";
    return (res.data && res.data.error) || fallback;
  }

  /* ---- password sign-in ---- */
  $("pw-form").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var email = $("pw-email").value.trim(), password = $("pw-password").value;
    if (!email || !password) { say("Enter your email and password.", true); return; }
    busy(ev.target, true); say("Signing you in…");
    try {
      var res = await A.call("/account/password/login", { email: email, password: password });
      if (!res.ok) { say(failText(res, "That email and password didn't match."), true); return; }
      $("pw-password").value = "";
      await finish(res);
    } finally { busy(ev.target, false); }
  });

  /* ---- emailed one-time code sign-in ---- */
  var emailForm = $("email-form"), codeForm = $("code-form"), emailInput = $("email"), codeInput = $("code"), sentTo = $("sent-to");
  function showCode(email) { emailForm.hidden = true; codeForm.hidden = false; sentTo.textContent = email; codeInput.focus(); }
  $("use-existing-code")?.addEventListener("click", function (ev) {
    ev.preventDefault();
    if (!emailInput.value.trim() || !emailInput.validity.valid) {
      say("Enter the email address where you received your code.", true); emailInput.focus(); return;
    }
    say(""); showCode(emailInput.value.trim());
  });
  emailForm.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var email = emailInput.value.trim();
    if (!emailInput.value || !emailInput.validity.valid) { say("Enter a valid email address.", true); emailInput.focus(); return; }
    if ($("company").value) {
      $("company").value = "";
      say("Press Send code again to confirm your email.", true);
      return;
    }
    busy(emailForm, true);
    say("Sending your code…");
    try {
      var res = await A.call("/account/login/start", { email: email, next: ["coin", "contest", "base-swap", "base-fund", "membership", "identity", "assistants"].includes(q.get("next")) ? q.get("next") : undefined });
      if (res.status === 429) {
        say("This hour’s email-code limit has been reached. Use a code already in your inbox or request a new one after the hour changes.", true); return;
      }
      if (!res.ok) { say(failText(res, "That didn't go through. Try again."), true); return; }
      say(res.data && res.data.emailPolicy === "existing_only"
        ? "Use a permanent email to sign up. Already a member? Enter your code here."
        : "Check your inbox for your six-digit code.");
      showCode(email);
    } catch (e) { say("Couldn't reach Covenchain. Check your connection and try again.", true); }
    finally { busy(emailForm, false); }
  });
  async function verify(email, code) {
    if (!/^\d{6}$/.test(code)) { say("Enter the six digits from your email.", true); return; }
    busy(codeForm, true); say("Signing you in…");
    try {
      var res = await A.call("/account/login/verify", { email: email, code: code });
      if (!res.ok) { say(failText(res, "That code didn't match. Ask for a new one."), true); return; }
      await finish(res);
    } catch (e) { say("Couldn't reach Covenchain. Check your connection and try again.", true); }
    finally { busy(codeForm, false); }
  }
  codeForm.addEventListener("submit", function (ev) { ev.preventDefault(); verify(sentTo.textContent, codeInput.value.replace(/\D/g, "")); });
  $("use-other").addEventListener("click", function () { codeForm.hidden = true; emailForm.hidden = false; say(""); });

  /* ---- sign up with a password (email confirmed by a code) ---- */
  var signupForm = $("signup-form"), signupCodeForm = $("signup-code-form");
  signupForm.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var email = $("su-email").value.trim(), password = $("su-password").value;
    if (!email) { say("Enter your email.", true); return; }
    if (password.length < 10) { say("Use at least 10 characters for your password.", true); return; }
    busy(ev.target, true); say("Sending your confirmation code…");
    try {
      var res = await A.call("/account/password/signup", { email: email, password: password, company: $("su-company").value });
      if (!res.ok) { say(failText(res, "That didn't go through. Try again."), true); return; }
      $("su-password").value = "";
      $("su-sent-to").textContent = email; signupForm.hidden = true; signupCodeForm.hidden = false; $("su-code").focus();
      say("Code sent. Check your inbox.");
    } finally { busy(ev.target, false); }
  });
  signupCodeForm.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    busy(ev.target, true); say("Confirming…");
    try {
      var res = await A.call("/account/password/signup/confirm", { email: $("su-sent-to").textContent, code: $("su-code").value.replace(/\D/g, "") });
      if (!res.ok) { say(failText(res, "That code didn't match. Start over to get a new one."), true); return; }
      await finish(res);
    } finally { busy(ev.target, false); }
  });
  $("su-other").addEventListener("click", function () { signupCodeForm.hidden = true; signupForm.hidden = false; say(""); });

  /* ---- forgot / reset ---- */
  var forgotForm = $("forgot-form"), resetForm = $("reset-form");
  forgotForm.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var email = $("fg-email").value.trim();
    if (!email) { say("Enter your email.", true); return; }
    busy(ev.target, true); say("Sending your reset code…");
    try {
      var res = await A.call("/account/password/forgot", { email: email, company: $("fg-company").value });
      if (!res.ok) { say(failText(res, "That didn't go through. Try again."), true); return; }
      $("rs-sent-to").textContent = email; forgotForm.hidden = true; resetForm.hidden = false; $("rs-code").focus();
      say(res.data && res.data.emailPolicy === "existing_only"
        ? "Only existing members can receive a code here. Use a permanent email for a new account."
        : "If that email can sign in, a code is on its way.");
    } finally { busy(ev.target, false); }
  });
  resetForm.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var password = $("rs-password").value;
    if (password.length < 10) { say("Use at least 10 characters for your new password.", true); return; }
    busy(ev.target, true); say("Saving your password…");
    try {
      var res = await A.call("/account/password/reset", { email: $("rs-sent-to").textContent, code: $("rs-code").value.replace(/\D/g, ""), password: password });
      if (!res.ok) { say(failText(res, "That didn't work. Ask for a new code."), true); return; }
      $("rs-password").value = "";
      await finish(res);
    } finally { busy(ev.target, false); }
  });
  $("rs-other").addEventListener("click", function () { resetForm.hidden = true; forgotForm.hidden = false; say(""); });

  /* ---- arriving from an email link, or already signed in ---- */
  var q = new URLSearchParams(location.search);
  var returnPages = new Map([["contest","contest/"], ["beta","beta/"], ["coin","dashboard.html?create=coin"], ["kit","dashboard.html#creator-kit"], ["base-swap","base-swap/"], ["base-fund","base-swap/?action=fund"], ["membership","upgrade/"], ["assistants","assistants/"], ["identity","identity/"]]);
  returnPages.set("analytics", "analytics-admin.html");
  var afterSignIn = returnPages.get(q.get("next")) || "dashboard.html";
  var qe = q.get("email"), qc = q.get("code"), qm = q.get("mode");
  try {
    if (!qe && qm === "code") qe = sessionStorage.getItem("cc_joined_email");
    sessionStorage.removeItem("cc_joined_email");
  } catch (e) {}
  var codeOk = qc && /^\d{6}$/.test(qc);
  if (qe) { ["pw-email", "email"].forEach(function (id) { $(id).value = qe; }); }
  if (qe && codeOk && qm === "signup") {
    history.replaceState(null, "", "login.html");
    show("signup", { keepFocus: true });
    $("su-email").value = qe; $("su-sent-to").textContent = qe; signupForm.hidden = true; signupCodeForm.hidden = false;
    $("su-code").value = qc; say("Email confirmed by link. Press Confirm and sign in to finish.");
  } else if (qe && codeOk && qm === "reset") {
    history.replaceState(null, "", "login.html");
    show("reset", { keepFocus: true });
    $("fg-email").value = qe; $("rs-sent-to").textContent = qe; forgotForm.hidden = true; resetForm.hidden = false;
    $("rs-code").value = qc; $("rs-password").focus(); say("Choose a new password to finish.");
  } else if (qe && codeOk) {
    history.replaceState(null, "", "login.html");
    show("code", { keepFocus: true });
    showCode(qe);
    codeInput.value = qc;
    verify(qe, qc);
  } else {
    show(qm === "code" || mode() !== "password" ? "code" : "password", { keepFocus: !!qe });
    if (q.get("next") === "coin" || /(?:^|;\s*)cc_acct=1/.test(document.cookie)) {
      A.signedIn().then(function (me) { if (me.ok) location.replace(afterSignIn); }).catch(function () {});
    }
  }
})();
