(async function () {
  "use strict";
  var state = document.getElementById("beta-state");
  var login = document.getElementById("beta-login");
  var download = document.getElementById("beta-download");
  var help = document.getElementById("beta-help");
  var storageKey = "cc_beta_invitation";
  window.addEventListener("hashchange", function () {
    if (location.hash) location.reload();
  });
  var pattern = /^[a-zA-Z0-9_-]{43}$/;
  var fragment = location.hash.slice(1);
  var invite = fragment;
  try {
    if (fragment) sessionStorage.removeItem(storageKey);
    else invite = sessionStorage.getItem(storageKey) || "";
    if (pattern.test(fragment)) sessionStorage.setItem(storageKey, fragment);
    if (fragment) history.replaceState(null, "", location.pathname);
  } catch (err) {
    state.textContent = "Open your invitation in a browser that allows tab storage, then sign in.";
    return;
  }
  function unavailable(message) {
    state.textContent = message;
    download.hidden = true;
    help.hidden = false;
  }
  function signIn() {
    download.hidden = true;
    state.textContent = "Sign in with your own email. Enter the six digits in this tab to return to your download.";
    login.hidden = false;
  }
  if (!pattern.test(invite)) {
    unavailable("Open the full private invitation you received to download the app.");
    return;
  }
  async function getRelease() {
    try {
      var result = await window.CCAccount.call("/account/beta/download", { invite: invite });
      if (result.status === 401) { signIn(); return; }
      if (result.status === 403) { unavailable("This invitation is invalid or has expired, or another account claimed it. Open it with the email you first used, or ask for a new invitation."); return; }
      if (!result.ok || !result.data.url) throw new Error();
      return result.data;
    } catch (err) {
      state.textContent = "Couldn't reach Covenchain. Check your connection and try again.";
      download.textContent = "Try again";
      download.hidden = false;
    }
  }
  download.addEventListener("click", async function () {
    download.disabled = true;
    state.textContent = "Preparing your download…";
    var release = await getRelease();
    if (release) {
      state.textContent = "Your download is starting. Once installed, open Wallet and choose Swap to try the test network.";
      download.textContent = "Download again";
      window.location.assign(release.url);
    }
    download.disabled = false;
  });
  if (await getRelease()) {
    state.textContent = "Your invitation is active. Open this page on the Android device you want to test.";
    download.hidden = false;
  }
})();
