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
      if (state.startsWith("review_")) {
        const result = await window.CCAccount.call("/account/social/review-finish", {code,state});
        const data = result.data;
        if (!result.ok || !data || typeof data.displayName!=="string" || !data.displayName.trim()) {
          status.textContent = "The private check could not finish. Return to Connected socials and start again.";
          return;
        }
        let text;
        if (data.provider==="snapkit") {
          text="Snapchat Login Kit returned your display name, "+data.displayName+". This check did not access Stories or views.";
        } else if(data.provider==="tiktok" && ["videos","view_count","like_count","comment_count","share_count"]
          .every(field=>Number.isSafeInteger(data[field])&&data[field]>=0) && data.videos<=20) {
          text="TikTok · "+data.displayName+" · "+(data.videos?
            "Recent public videos checked — "+data.videos+". Across this sample, "+data.view_count.toLocaleString()+
            " views, "+data.like_count.toLocaleString()+" likes, "+data.comment_count.toLocaleString()+
            " comments and "+data.share_count.toLocaleString()+" shares.":
            "No public videos were returned. There are no engagement counts to show.");
        } else throw Error();
        status.textContent=text+" This was a one-time test. Rankings and profile settings are unchanged.";
        window.addEventListener("pagehide",()=>{status.textContent="Test complete. Start again from your dashboard.";},{once:true});
        return;
      }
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
