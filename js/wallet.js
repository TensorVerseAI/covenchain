/* Link a wallet to a Covenchain account: connect, sign one free message (personal_sign), and our own
   account API checks the signature. No Reown Auth/SIWX, no embedded wallets, no swaps, no onramps.
   Browser wallets (MetaMask, Phantom) need nothing extra. WalletConnect loads only when a Reown
   project ID is set, with read calls pointed at a public RPC. */
(function () {
  var cfg = window.COVENCHAIN_CONFIG || {};
  var A = window.CCAccount;
  var WC_URL = "https://esm.sh/@walletconnect/ethereum-provider@2.26.1";

  function injected(prefer) {
    var ph = window.phantom && window.phantom.ethereum;
    var eth = window.ethereum;
    if (prefer === "phantom") return ph || null;
    if (eth && eth.providers && eth.providers.length) {
      var mm = eth.providers.find(function (p) { return p.isMetaMask && !p.isPhantom; });
      if (mm) return mm;
    }
    return eth || ph || null;
  }

  async function walletConnect() {
    var id = String(cfg.REOWN_PROJECT_ID || "").trim();
    if (!id) return null;
    var mod = await import(WC_URL);
    var provider = await mod.EthereumProvider.init({
      projectId: id,
      chains: [1],
      showQrModal: true,
      methods: ["personal_sign", "eth_accounts", "eth_requestAccounts"],
      optionalMethods: [],
      events: ["accountsChanged"],
      rpcMap: { 1: cfg.WALLET_RPC_URL || "https://ethereum-rpc.publicnode.com" },
      metadata: { name: "Covenchain", description: "People agree. Physics seals it.", url: "https://covenchain.xyz", icons: ["https://covenchain.xyz/img/icon-192.png"] }
    });
    await provider.connect();
    // a WalletConnect session that comes back for a linked wallet triggers delivery too
    if (provider.on) provider.on("accountsChanged", function (list) { (list || []).forEach(function (a) { A.call("/account/wallet/deliver", { address: a }); }); });
    return provider;
  }

  function toHex(text) {
    var bytes = new TextEncoder().encode(text);
    var out = "0x";
    for (var i = 0; i < bytes.length; i++) out += ("0" + bytes[i].toString(16)).slice(-2);
    return out;
  }

  async function link(provider) {
    var accounts = await provider.request({ method: "eth_requestAccounts" });
    var address = accounts && accounts[0];
    if (!address) throw new Error("No wallet address came back.");
    var nonce = await A.call("/account/wallet/nonce", { address: address });
    if (!nonce.ok) throw new Error(nonce.data.error || "Couldn't start the check.");
    var signature = await provider.request({ method: "personal_sign", params: [toHex(nonce.data.message), address] });
    var done = await A.call("/account/wallet/verify", { address: address, signature: signature });
    if (!done.ok) throw new Error(done.data.error || "That signature didn't check out.");
    // verify already ran the owed-coins hook on the backend (trigger "wallet_linked")
    return Object.assign({ delivery: done.data.delivery || null }, done.data.wallet);
  }

  window.CCWallet = {
    hasInjected: function () { return !!injected(); },
    hasPhantom: function () { return !!(window.phantom && window.phantom.ethereum); },
    hasWalletConnect: function () { return !!String(cfg.REOWN_PROJECT_ID || "").trim(); },
    linkInjected: function (prefer) { var p = injected(prefer); if (!p) return Promise.reject(new Error("No browser wallet found. Install MetaMask or Phantom, or use WalletConnect.")); return link(p); },
    linkWalletConnect: async function () { var p = await walletConnect(); if (!p) throw new Error("WalletConnect isn't set up yet."); try { return await link(p); } finally { try { await p.disconnect(); } catch (e) {} } },
    remove: function (address) { return A.call("/account/wallet/remove", { address: address }); },
    // Owed-coins hook: the backend mints or transfers every coin owed to a linked wallet when it connects.
    deliver: function (address) { return A.call("/account/wallet/deliver", { address: address }); },
    // Fires onConnect(address) when a browser wallet is already connected or switches accounts. No prompt.
    watch: function (onConnect) {
      var p = injected();
      if (!p || !p.request) return;
      p.request({ method: "eth_accounts" }).then(function (list) { (list || []).forEach(onConnect); }).catch(function () {});
      if (p.on) p.on("accountsChanged", function (list) { (list || []).forEach(onConnect); });
    }
  };
})();
