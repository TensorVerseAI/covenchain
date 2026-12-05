/* Covenchain site config: one place for endpoints and app links.
   Analytics is first-party only (see js/consent.js). It runs after cookie consent,
   posts to API /analytics/event, and never loads a third-party tag. */
window.COVENCHAIN_CONFIG = {
  API: "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com",
  ACCOUNT_API: "https://3pfm8rvr0i.execute-api.us-east-1.amazonaws.com",
  // WalletConnect (Reown) free plan: plain wallet connections only. Leave Reown Auth/SIWX, email and
  // social embedded wallets, swaps and onramps OFF in the Reown dashboard. Ownership is proven with a
  // personal_sign message that our own account API checks.
  // TODO(Johnny): paste the public Reown project ID (cloud.reown.com, allowed domain covenchain.xyz).
  // Empty = WalletConnect button hidden; browser wallets (MetaMask, Phantom) still work.
  REOWN_PROJECT_ID: "",
  // Public RPC for WalletConnect read calls, so Reown's RPC quota stays near zero.
  WALLET_RPC_URL: "https://ethereum-rpc.publicnode.com",
  APP_LINKS: {
    // TODO(Johnny): swap in the store links when the app store builds are live.
    ios: "",
    android: ""
  }
};
