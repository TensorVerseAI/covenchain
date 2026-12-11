(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const api = window.CCAccount;
  let version;
  let busy = false;
  let issueId;
  const show = (message) => { el("status").textContent = message; };
  const clearSecret = () => { el("key").value = ""; el("issued").hidden = true; };
  async function call(path, data) {
    const response = await api.call("/account/agents" + path, data);
    if (response.status === 401) { el("member").hidden = true; clearSecret(); el("login").hidden = false; }
    if (!response.ok) throw Error(response.data.error || "Could not load the account. Please try again.");
    return response.data;
  }
  async function refresh() {
    const data = await call("");
    version = data.termsVersion;
    el("display-name").value = data.profile.displayName;
    el("bio").value = data.profile.bio;
    el("capacity").textContent = data.connections.length + " connected · " + data.limit + " included in your plan";
    const scopes = new Set(Array.isArray(data.scopes) ? data.scopes : []);
    for (const box of el("connect").querySelectorAll('input[name="scope"]')) {
      const permitted = scopes.has(box.value);
      box.disabled = !permitted;
      if (!permitted) box.checked = false;
      box.closest("label").hidden = !permitted;
    }
    el("connect").hidden = data.connections.length >= data.limit || !scopes.size;
    el("connections").replaceChildren(...data.connections.map(connection => {
      const article = document.createElement("article"), title = document.createElement("h3");
      title.textContent = connection.name;
      const detail = document.createElement("p");
      detail.textContent = (connection.enabled ? "Active" : "Paused") + " · " + connection.scopes.join(", ");
      const button = document.createElement("button");
      button.textContent = "Revoke " + connection.name;
      button.onclick = () => run(async () => { await call("/revoke", {id:connection.id}); clearSecret(); await refresh(); show("Assistant access revoked."); });
      article.append(title, detail, button); return article;
    }));
    el("member").hidden = false;
  }
  async function run(action) {
    if (busy) return;
    busy = true;
    try { await action(); } catch (error) { show(error.message || "Please try again."); }
    finally { busy = false; }
  }
  el("profile").onsubmit = event => { event.preventDefault(); void run(async () => {
    await call("/profile", {displayName:el("display-name").value, bio:el("bio").value}); show("Creator profile saved.");
  }); };
  el("connect").onsubmit = event => { event.preventDefault(); void run(async () => {
    const scopes = Array.from(document.querySelectorAll('input[name="scope"]:checked'), c => c.value);
    if (!scopes.length) { show("Select at least one permission."); return; }
    issueId ||= crypto.randomUUID().replaceAll("-", "");
    const result = await call("/connect", {id:issueId, name:el("name").value, scopes, termsVersion:version, accepted:el("agree").checked});
    issueId = null; el("connect").reset();
    el("key").value = result.accessKey; el("issued").hidden = false;
    show("Connection created."); await refresh(); el("issued").scrollIntoView({block:"center"});
  }); };
  el("copy").onclick = () => run(async () => { await navigator.clipboard.writeText(el("key").value); show("Access key copied."); });
  el("dismiss").onclick = clearSecret;
  window.addEventListener("pagehide", clearSecret);
  void run(async () => { await refresh(); show(""); });
})();
