/* Covenchain site config: one place for endpoints and analytics.
   GA_MEASUREMENT_ID: TODO(Johnny) paste the GA4 "G-XXXXXXXXXX" ID from the TensorverseAE@gmail.com
   property here. While it's empty, analytics never loads, even after cookie consent. */
window.COVENCHAIN_CONFIG = {
  API: "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com",
  ACCOUNT_API: "https://3pfm8rvr0i.execute-api.us-east-1.amazonaws.com",
  GA_MEASUREMENT_ID: "",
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
