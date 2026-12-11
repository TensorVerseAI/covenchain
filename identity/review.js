(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  if (window.top !== window.self) {
    $("notice").textContent = "Open the Covenchain account page directly to review your identity.";
    return;
  }
  const labels = { identity_card: "Identity card", passport: "Passport", driver_license: "Driver’s license" };
  const sampleHash = "ad789e9b75be32f323fd2a55dc7987ee35903dba1d68caa8af9c319087d2f184";
  const maxBytes = 280 * 1024;
  const duration = (count, unit) => count + " " + unit + (count === 1 ? "" : "s");
  let state = null, prepared = null, previewUrl = "", generation = 0, busy = false;
  const messages = {
    closed: "Identity review is currently closed for this account.",
    not_started: "Read the review policy before submitting a document.",
    draft: "Your case is open. Submit the document in this sign-in within ten minutes.",
    pending: "Your document is waiting for an authorized reviewer.",
    sample_approved: "The reviewer approved the fictional sample. Your identity is unverified.",
    sample_declined: "The reviewer declined the fictional sample. Your identity is unverified.",
    verified: "A reviewer verified your identity under the displayed policy.",
    declined: "The reviewer could not verify your identity.",
    unavailable: "The current review result is unavailable. Your identity is unverified.",
    expired: "This case expired. You can delete it and begin a new review.",
    policy_changed: "The policy for this case has changed. Delete it to start under the current policy."
  };

  function clearImage() {
    generation++;
    prepared = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";
    $("preview").removeAttribute("src");
    $("preview-box").hidden = true;
    $("readable").checked = false;
    $("submit").disabled = true;
  }
  function clearForm() {
    clearImage();
    $("document-form").reset();
    $("consent").checked = false;
  }
  function render(data) {
    if (!state || state.status !== data.status || state.caseId !== data.caseId || !data.canSubmit) clearForm();
    state = data;
    $("sign-in").hidden = true;
    $("notice").textContent = data.status === "draft" && !data.canSubmit ?
      "This draft’s upload authorization ended or belongs to another sign-in. Delete it to start again." :
      messages[data.status] || "Refresh to check your case.";
    const rules = data.policy;
    $("policy").hidden = !rules;
    $("consent-form").hidden = !rules || data.status !== "not_started";
    $("document-form").hidden = !rules || data.status !== "draft" || !data.canSubmit;
    $("case").hidden = !data.canDelete;
    $("reference").textContent = data.caseId || "";
    $("expiry").textContent = data.expiresAt ? "Available until " + new Date(data.expiresAt * 1000).toLocaleString() + "." : "";
    $("delete-form").hidden = true;
    $("remove").hidden = false;
    $("refresh").hidden = false;
    if (rules) {
      $("policy-title").textContent = data.mode === "synthetic" ? "Fictional document exercise" : "Review policy " + rules.version;
      $("instructions").textContent = rules.applicantInstructions;
      $("consent-text").textContent = rules.consent;
      $("policy-details").open = data.status === "not_started";
      $("sample-help").hidden = data.mode !== "synthetic" || !["not_started", "draft"].includes(data.status);
      $("retention").textContent = "Your name and document are private. A reviewer can access them for up to " +
        duration(rules.evidenceHours, "hour") + " from consent. A decision or case deletion removes the document from active storage. " +
        "Expired records await automatic removal. A decision lasts up to " + duration(rules.resultDays, "day") + ". " +
        "Access and decision audits become eligible for automatic removal after " + duration(rules.auditDays, "day") + ".";
      $("kind").replaceChildren(...rules.documents.map(kind => new Option(labels[kind] || kind, kind)));
      const country = rules.jurisdiction === "ZZ" ? "Example Territory (ZZ)" : rules.jurisdiction;
      $("issuer").replaceChildren(new Option(country, rules.jurisdiction));
      $("full-name").readOnly = data.mode === "synthetic";
      if (data.mode === "synthetic") $("full-name").value = "Avery Example";
    }
  }
  function signedOut() {
    clearForm();
    state = null;
    ["policy", "document-form", "case", "refresh"].forEach(id => { $(id).hidden = true; });
    $("notice").textContent = "Sign in to see your review status.";
    $("sign-in").hidden = false;
  }
  async function call(action, body) {
    const result = await window.CCAccount.call("/account/identity/" + action, body);
    if (result.status === 401) { signedOut(); return null; }
    if (action === "status" && result.status === 404) return { status: "closed", available: false, canDelete: false };
    if (!result.ok) throw new Error(result.data.error || "Review could not be reached. Refresh your status.");
    return result.data;
  }
  async function act(task) {
    if (busy) return;
    busy = true;
    $("error").textContent = "";
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement) active.disabled = true;
    try { await task(); }
    catch (error) {
      $("error").textContent = error.message || "Review is temporarily unavailable.";
      $("refresh").hidden = false;
    } finally {
      busy = false;
      if (active instanceof HTMLButtonElement) active.disabled = false;
      $("submit").disabled = !prepared || !$("readable").checked;
    }
  }
  function fromBlob(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("The image could not be read."));
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.readAsDataURL(blob);
    });
  }
  async function prepare(file, mode) {
    if (!file || !["image/jpeg", "image/png"].includes(file.type) || file.size > 16 * 1024 * 1024) {
      throw new Error("Choose a JPEG or PNG up to 16 MB.");
    }
    if (mode === "synthetic") {
      if (file.size > maxBytes) throw new Error("Choose the supplied fictional sample.");
      const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      if (Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("") !== sampleHash) {
        throw new Error("Choose the supplied fictional sample.");
      }
      return file;
    }
    const url = URL.createObjectURL(file);
    try {
      const original = new Image();
      original.src = url;
      await original.decode();
      const width = original.naturalWidth, height = original.naturalHeight;
      if (Math.min(width, height) < 240 || width * height > 48_000_000) {
        throw new Error("Choose a clear, cropped document image.");
      }
      const scale = Math.min(1, 1950 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(original, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.9, 0.8, 0.7, 0.58]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= maxBytes) return blob;
      }
      throw new Error("Crop around the document or choose a smaller image so all details remain readable.");
    } finally { URL.revokeObjectURL(url); }
  }
  $("file").addEventListener("change", async () => {
    clearImage();
    const current = generation, file = $("file").files[0];
    $("error").textContent = "";
    if (!file) return;
    try {
      const result = await prepare(file, state.mode);
      if (current !== generation) return;
      prepared = result;
      previewUrl = URL.createObjectURL(result);
      $("preview").src = previewUrl;
      $("preview-box").hidden = false;
    } catch (error) {
      if (current === generation) { $("file").value = ""; $("error").textContent = error.message; }
    }
  });
  $("readable").addEventListener("change", () => { $("submit").disabled = !prepared || !$("readable").checked; });
  $("consent-form").addEventListener("submit", event => {
    event.preventDefault();
    void act(async () => {
      const result = await call("begin", { consent: $("consent").checked, policyId: state.policy.id });
      if (result) render(result);
    });
  });
  $("document-form").addEventListener("submit", event => {
    event.preventDefault();
    void act(async () => {
      if (!prepared || !$("readable").checked) return;
      const result = await call("submit", { caseId: state.caseId, fullName: $("full-name").value.trim(),
        kind: $("kind").value, issuer: $("issuer").value, image: await fromBlob(prepared) });
      if (result) render(result);
    });
  });
  $("remove").addEventListener("click", () => { $("remove").hidden = true; $("delete-form").hidden = false; });
  $("cancel").addEventListener("click", () => { $("delete-form").hidden = true; $("remove").hidden = false; });
  $("delete-form").addEventListener("submit", event => {
    event.preventDefault();
    void act(async () => { const result = await call("delete", { caseId: state.caseId, confirm: true }); if (result) render(result); });
  });
  function refresh() {
    return act(async () => { const result = await call("status", {}); if (result) render(result); });
  }
  $("refresh").addEventListener("click", refresh);
  window.addEventListener("pagehide", clearForm);
  window.addEventListener("pageshow", event => { if (event.persisted) void refresh(); });
  void refresh();
})();
