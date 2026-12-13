(function () {
  "use strict";

  // Remove the one-use code before loading the signed-in account client or styling.
  const query = new URLSearchParams(window.location.search);
  if (window.location.search || window.location.hash) {
    history.replaceState(null, "", window.location.pathname);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const status = document.getElementById("social-return-status");
    if (!query.size) return;
    const state = query.get("state");
    const code = query.get("code");
    try {
      if (!state || query.getAll("state").length !== 1 ||
          sessionStorage.getItem("cc_social_oauth_state") !== state) {
        status.textContent = "This connection request could not be verified. Open Connected socials and try again.";
        return;
      }
      sessionStorage.removeItem("cc_social_oauth_state");
      if (query.has("error") || !code || query.getAll("code").length !== 1) {
        status.textContent = "Permission was not granted. Return to Connected socials to try again.";
        return;
      }
      status.textContent = "Checking the connection…";
      const result = await window.CCAccount.call("/account/social/finish", { code, state });
      if (result.ok && result.data.ok === true) {
        window.location.replace("dashboard.html#connected-socials");
        return;
      }
      status.textContent = result.status === 401
        ? "Your session expired. Sign in and start the connection again."
        : "Could not finish this connection. Open Connected socials to try again.";
    } catch {
      status.textContent = "Could not finish this connection. Open Connected socials to try again.";
    }
  });
})();
