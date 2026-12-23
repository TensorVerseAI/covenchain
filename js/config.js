/* Covenchain site config: one place for endpoints and app links.
   Analytics is first-party only (see js/consent.js). It runs after cookie consent,
   posts to API /analytics/event, and never loads a third-party tag. */
window.COVENCHAIN_CONFIG = {
  API: "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com",
  ACCOUNT_API: "https://3pfm8rvr0i.execute-api.us-east-1.amazonaws.com",
  // The mobile apps are available. Windows still uses the waitlist.
  APP_LINKS: {
    windows: "",
    ios: "https://apps.apple.com/app/covenchain/id6840259328",
    android: "https://play.google.com/store/apps/details?id=com.tensorverse.covenchain"
  }
};
