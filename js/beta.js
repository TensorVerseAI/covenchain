(async function () {
  "use strict";
  var A = window.CCAccount;
  var $ = function (name) { return document.getElementById("beta-" + name); };
  var state = $("state");
  var login = $("login");
  var download = $("download");
  var help = $("help");
  var switchEmail = $("switch");
  var emailForm = $("email-form");
  var codeForm = $("code-form");
  var emailInput = $("email");
  var codeInput = $("code");
  var storageKey = "cc_beta_invitation";
  var pattern = /^[a-zA-Z0-9_-]{43}$/;
  // The public preview page can only read a member's existing grant.
  // Private invitation links continue to be handled exclusively at /beta/.
  var previewPage = document.body.hasAttribute("data-preview");
  var fragment = previewPage ? "" : location.hash.slice(1);
  var updateOnly = previewPage || (!fragment && new URLSearchParams(location.search).get("update") === "1");
  var invite = fragment;
  if (!previewPage && location.hash) history.replaceState(null, "", location.pathname);
  try {
    if (fragment) sessionStorage.removeItem(storageKey);
    else if (!updateOnly) invite = sessionStorage.getItem(storageKey) || "";
    if (pattern.test(fragment)) sessionStorage.setItem(storageKey, fragment);
  } catch (err) {
    state.textContent = "Open your invitation in a browser that allows tab storage, then sign in.";
    return;
  }
  window.addEventListener("hashchange", function () {
    if (!previewPage && location.hash) location.reload();
  });

  function resetActions() {
    [login, download, help, switchEmail, emailForm, codeForm].filter(Boolean).forEach(function (item) {
      item.hidden = true;
    });
  }
  function unavailable(message) {
    resetActions();
    state.textContent = message;
    help.hidden = false;
  }

  function describeRelease(data) {
    var hasVersion = typeof data.version === "string" && Number.isInteger(data.build);
    var isBuild27 = data.version === "1.0.10" && data.build === 27;
    var isBuild28or29 = data.version === "1.0.11" && (data.build === 28 || data.build === 29);
    var isBuild30 = data.version === "1.0.12" && data.build === 30;
    var isBuild31 = data.version === "1.0.13" && data.build === 31;
    var isBuild32 = data.version === "1.0.14" && data.build === 32;
    var isBuild33 = data.version === "1.0.15" && data.build === 33;
    var isBuild34 = data.version === "1.0.16" && data.build === 34;
    var isBuild35 = data.version === "1.0.17" && data.build === 35;
    var isBuild37 = data.version === "1.0.19" && data.build === 37;
    var isBuild47 = data.version === "1.0.29" && data.build === 47;
    var hasListingChoices = isBuild32 || isBuild33 || isBuild34 || isBuild35 || isBuild37 || isBuild47;
    var hasNativePromo = isBuild30 || isBuild31 || hasListingChoices;
    var hasOlderSwap = isBuild27 || isBuild28or29 || isBuild30;
    var hasDirectTestWallet = isBuild31 || hasListingChoices;
    var hasTestWallet = hasOlderSwap || hasDirectTestWallet;
    $("build").textContent = hasVersion ? "Version " + data.version + " · Build " + data.build + " · APK download" : "";
    $("build").hidden = !hasVersion;
    $("existing-info").hidden = data.existingAccountOnly !== true;
    $("listing").hidden = !(isBuild30 || isBuild31);
    $("listing-current").hidden = !hasListingChoices;
    $("listing-web").hidden = !(isBuild27 || isBuild28or29);
    $("wallet").hidden = !hasTestWallet;
    var walletSummary = hasNativePromo
      ? "Creator markets and wallet swaps use Base Sepolia test funds."
      : "Wallet swaps use Base Sepolia test funds.";
    $("wallet").textContent = walletSummary + " Use test USDC for swaps and test ETH for network fees. Keep real funds out of these tests."
      + (hasNativePromo ? " Mainnet wallet payments and pool funding with real funds are unavailable. Stripe coin funding is closed." : "");
    $("swap-guide").hidden = !hasTestWallet;
    $("swap-older").hidden = !hasOlderSwap;
    $("swap-build27").hidden = !isBuild27;
    $("swap-build31").hidden = !hasDirectTestWallet;
    if (isBuild37 || isBuild47) {
      $("wallet").textContent = "Wallet → Swap test tokens uses Base Sepolia. Swap on Base and Buy USDC show current availability after sign-in.";
      $("swap-build31").textContent = "Choose Wallet → Connect test wallet, approve in your wallet, then open Swap test tokens.";
    }
  }

  function showEmail(focus) {
    resetActions();
    state.textContent = previewPage ? "Sign in with the email you used to claim your beta invitation." : "Sign in with your existing Covenchain account.";
    codeInput.value = "";
    $("sent-to").textContent = "";
    emailForm.hidden = false;
    if (focus) emailInput.focus();
  }

  if (!updateOnly && !pattern.test(invite)) {
    unavailable("Open the full private invitation you received to download the app.");
    return;
  }

  var connectionError = "Couldn't reach Covenchain. Check your connection and try again.";
  function signInError(result, fallback) {
    if (result.status === 429) return "Too many tries. Give it a few minutes.";
    return result.data.error || fallback;
  }

  function busy(form, on) {
    form.querySelectorAll("button, input").forEach(function (control) {
      control.disabled = on;
    });
  }

  switchEmail.addEventListener("click", function () { showEmail(true); });
  emailForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var email = emailInput.value.trim();
    busy(emailForm, true);
    state.textContent = "Sending your code…";
    try {
      var result = await A.call("/account/login/start", Object.assign({ email: email }, updateOnly ? { purpose: "android-beta" } : { invite: invite }));
      if (!result.ok) {
        state.textContent = signInError(result, "We couldn't send a code. Try again.");
        return;
      }
      emailForm.hidden = true;
      $("sent-to").textContent = email;
      codeForm.hidden = false;
      state.textContent = previewPage
        ? "Only accounts with a claimed invitation receive a code. It works once and lasts 15 minutes."
        : "Check your inbox for the code. It works once and lasts 15 minutes.";
      codeInput.focus();
    } catch (err) {
      state.textContent = connectionError;
    } finally {
      busy(emailForm, false);
    }
  });
  $("other").addEventListener("click", function () {
    emailInput.value = "";
    showEmail(true);
  });
  $("resend").addEventListener("click", function () {
    // Return to the email step so any rate limit applies to an intentional request.
    showEmail(true);
  });
  codeForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var email = $("sent-to").textContent;
    var code = codeInput.value;
    busy(codeForm, true);
    state.textContent = "Signing you in…";
    try {
      var result = await A.call("/account/login/verify", Object.assign({ email: email, code: code }, updateOnly ? { purpose: "android-beta" } : { invite: invite }));
      if (!result.ok) {
        state.textContent = signInError(result, "That code didn't match. Request a new one.");
        return;
      }
      // Replace a saved session if this browser uses the first-party bearer fallback.
      A.adopt(result.data.sessionToken);
      var member = await A.signedIn(result.data.sessionToken);
      if (!member.ok || member.data.account?.email !== result.data.email) {
        showEmail(true);
        state.textContent = "This browser couldn't save the new sign-in. Allow cookies and request a new code.";
        return;
      }
      emailInput.value = "";
      codeInput.value = "";
      $("sent-to").textContent = "";
      await checkAccess();
    } catch (err) {
      state.textContent = connectionError;
    } finally {
      busy(codeForm, false);
    }
  });

  function matchesPreview(data, requestDownload) {
    if (data.build !== 47 || data.version !== "1.0.29") return false;
    if (!requestDownload) return true;
    if (data.sha256 !== "d1be5af2401a2fe8736ca3d6e4f18d25ccfdc6c2d69595ea2b0df6f0c59e8a21") return false;
    var url = new URL(data.url);
    return url.protocol === "https:" && !url.port && !url.username && !url.password
      && /^covenchain-artifacts-776648109894\.s3(\.us-east-1)?\.amazonaws\.com$/.test(url.hostname)
      && url.pathname === "/beta/android/build-47/Covenchain-1.0.29-build47.apk";
  }

  var retryCheck = false;
  async function getRelease(requestDownload) {
    resetActions();
    retryCheck = false;
    try {
      var result = updateOnly
        ? await A.call("/account/beta/update", { download: requestDownload === true })
        : await A.call("/account/beta/download", { invite: invite });
      if (!previewPage) describeRelease(result.data);
      if (result.status === 401) {
        if (updateOnly || result.data.existingAccountOnly) {
          showEmail(false);
        } else {
          state.textContent = "Sign in with your own email. Enter the six digits in this tab to return to your download.";
          login.hidden = false;
        }
        return;
      }
      if (result.status === 403) {
        if (updateOnly) {
          state.textContent = previewPage ? "This account has no active beta invitation. If you received a personal invite link, open it first." : "Sign in with the account that claimed your beta invitation to download an update.";
          switchEmail.hidden = false;
        } else if (result.data.existingAccountOnly) {
          state.textContent = "This invitation is unavailable for your signed-in account. If you already claimed it, use that email.";
          switchEmail.hidden = false;
        } else {
          unavailable("This invitation is invalid or has expired, or another account claimed it. Open it with the email you first used, or ask for a new invitation.");
        }
        return;
      }
      if (!result.ok || ((!updateOnly || requestDownload) && !result.data.url)) throw new Error();
      if ((previewPage || result.data.build === 47) && !matchesPreview(result.data, requestDownload)) {
        unavailable("Beta 47 is unavailable. No other build will download from this page.");
        return;
      }
      return result.data;
    } catch (err) {
      retryCheck = previewPage && !requestDownload;
      state.textContent = connectionError;
      download.textContent = "Try again";
      download.hidden = false;
    }
  }

  async function checkAccess() {
    if (await getRelease()) {
      state.textContent = updateOnly ? "Your beta update is ready. Download it on the Android device where Covenchain is installed." : "Your invitation is active. Open this page on the Android device you want to test.";
      if (previewPage) state.textContent = "You have access. Open the downloaded APK on Android to install the preview.";
      download.textContent = previewPage ? "Download Beta 47 for Android" : "Download for Android";
      download.hidden = false;
    }
  }
  download.addEventListener("click", async function () {
    if (retryCheck) return checkAccess();
    state.textContent = "Preparing your download…";
    var release = await getRelease(true);
    if (release) {
      state.textContent = "Your download is starting. Open the APK on Android to install the app.";
      download.textContent = "Download again";
      download.hidden = false;
      window.location.assign(release.url);
    }
  });
  await checkAccess();
})();
