/* Account API client. The session lives in an HttpOnly cookie the account API sets.
   If a browser refuses that cookie, the session token from sign-in is used as a bearer token instead. */
(function () {
  var cfg = window.COVENCHAIN_CONFIG || {};
  var BASE = cfg.ACCOUNT_API;
  var FALLBACK = "cc_session_fallback";
  function hint(on) {
    document.cookie = "cc_acct=" + (on ? "1" : "") + "; Path=/; Max-Age=" + (on ? 60 * 60 * 24 * 30 : 0) + "; SameSite=Lax; Secure";
  }
  function fallback() { try { return localStorage.getItem(FALLBACK) || ""; } catch (e) { return ""; } }
  async function call(path, body, method) {
    var headers = { accept: "application/json" };
    if (body !== undefined) headers["content-type"] = "application/json";
    var fb = fallback();
    if (fb) headers.authorization = "Bearer " + fb;
    var res = await fetch(BASE + path, {
      method: method || (body !== undefined ? "POST" : "GET"),
      credentials: "include",
      headers: headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    var data = await res.json().catch(function () { return {}; });
    if (res.status === 401) hint(false);
    return { ok: res.ok, status: res.status, data: data };
  }
  async function signedIn(token) {
    var me = await call("/account/me");
    if (me.ok) { hint(true); return me; }
    if (token) {
      try { localStorage.setItem(FALLBACK, token); } catch (e) {}
      me = await call("/account/me");
      if (me.ok) { hint(true); return me; }
    }
    return me;
  }
  async function logout() {
    await call("/account/logout", {});
    try { localStorage.removeItem(FALLBACK); } catch (e) {}
    hint(false);
    // A cookie-based session may have no fallback token to trigger a storage event.
    if ("BroadcastChannel" in window) {
      try {
        var channel = new BroadcastChannel("cc_session");
        channel.postMessage("signed-out");
        channel.close();
      } catch (e) { /* The contest also rechecks access when a tab is shown. */ }
    }
  }
  // After a password change the old session ends: keep the new token if this browser relies on the fallback.
  function adopt(token) { if (token && fallback()) { try { localStorage.setItem(FALLBACK, token); } catch (e) {} } }
  window.CCAccount = { call: call, signedIn: signedIn, logout: logout, hint: hint, adopt: adopt };
})();
