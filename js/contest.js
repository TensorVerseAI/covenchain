(() => {
  const account = window.CCAccount;
  const gate = document.getElementById("contest-gate");
  const member = document.getElementById("contest-member");
  const status = document.getElementById("contest-status");
  const retry = document.getElementById("contest-retry");
  let revision = 0;
  function locked(message, canRetry = false) {
    member.hidden = true; member.replaceChildren(); gate.hidden = false;
    status.textContent = message; retry.hidden = !canRetry;
  }
  function denied(code) {
    locked(code === 403 ? "Join the waitlist with the same email you use to sign in, then try again." : "");
  }
  async function check() {
    const run = ++revision;
    locked("Checking your membership…");
    try {
      const r = await account.call("/account/contest");
      if (run !== revision) return;
      if (r.status === 401 || r.status === 403) return denied(r.status);
      if (!r.ok || r.data?.member !== true || typeof r.data.hub !== "string") throw Error();
      // This is the fixed, first-party contest fragment; user data is never interpolated.
      member.innerHTML = r.data.hub;
      const card = member.querySelector("#contest-download");
      if (!card) throw Error();
      card.addEventListener("click", download);
      gate.hidden = true; member.hidden = false;
    } catch {
      if (run === revision) locked("We couldn't check your membership. Please try again.", true);
    }
  }
  async function download(event) {
    const open = event.currentTarget;
    const notice = member.querySelector("#rules-status");
    const run = revision;
    open.disabled = true; notice.textContent = "Opening the rules…";
    try {
      const r = await account.call("/account/contest/rules");
      if (run !== revision) return;
      if (r.status === 401 || r.status === 403) { ++revision; return denied(r.status); }
      if (!r.ok || typeof r.data?.pdf !== "string") throw Error();
      const bytes = Uint8Array.from(atob(r.data.pdf), b => b.charCodeAt(0));
      if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") throw Error();
      const url = URL.createObjectURL(new Blob([bytes], {type: "application/pdf"}));
      const link = document.createElement("a");
      link.href = url; link.download = "Covenchain-Contest-Rules-Preview.pdf";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      notice.textContent = "PDF downloaded. Open it from your downloads.";
    } catch {
      if (run === revision) notice.textContent = "The PDF didn’t load. Please try again.";
    } finally { open.disabled = false; }
  }
  retry.addEventListener("click", check);
  // A member may sign out in another tab. Recheck before revealing the content again.
  let recheck = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !member.hidden) {
      recheck = true;
      ++revision;
      locked("Checking your membership…");
    } else if (!document.hidden && recheck) {
      recheck = false;
      check();
    }
  });
  function signedOut() {
    ++revision;
    locked("");
  }
  addEventListener("storage", event => {
    if (event.key === "cc_session_fallback" && !event.newValue) signedOut();
  });
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("cc_session");
    channel.onmessage = event => { if (event.data === "signed-out") signedOut(); };
  }
  addEventListener("pageshow", check);
  addEventListener("pagehide", () => { ++revision; member.hidden = true; member.replaceChildren(); gate.hidden = false; });
})();
