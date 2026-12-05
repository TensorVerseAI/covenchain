/* Covenchain site config: one place for endpoints and app links.
   Analytics is first-party only (see js/consent.js). It runs after cookie consent,
   posts to API /analytics/event, and never loads a third-party tag. */
window.COVENCHAIN_CONFIG = {
  API: "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com",
  ACCOUNT_API: "https://3pfm8rvr0i.execute-api.us-east-1.amazonaws.com",
  // Public download links stay empty until an actual release is approved.
  APP_LINKS: {
    // TODO(Johnny): swap in the store links when the app store builds are live.
    windows: "",
    ios: "",
    android: ""
  }
};
