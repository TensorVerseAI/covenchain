/* Covenchain site config: one place for endpoints and analytics.
   GA_MEASUREMENT_ID: TODO(Johnny) paste the GA4 "G-XXXXXXXXXX" ID from the TensorverseAE@gmail.com
   property here. While it's empty, analytics never loads, even after cookie consent. */
window.COVENCHAIN_CONFIG = {
  API: "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com",
  ACCOUNT_API: "https://3pfm8rvr0i.execute-api.us-east-1.amazonaws.com",
  GA_MEASUREMENT_ID: "",
  APP_LINKS: {
    // TODO(Johnny): swap in the store links when the app store builds are live.
    ios: "",
    android: ""
  }
};
