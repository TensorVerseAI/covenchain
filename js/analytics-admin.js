(() => {
  "use strict";
  const endpoint = "/account/admin/analytics";
  const byId = id => document.getElementById(id);
  const status = byId("access-status");
  const controls = byId("analytics-controls");
  const resultSection = byId("report-results");
  const reportStatus = byId("report-status");
  const timezone = "America/Phoenix";
  const dateTime = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, dateStyle: "medium", timeStyle: "short"
  });
  const reportLabels = ["Reference", "Joined (UTC)", "First coin (UTC)", "Coin receipt", "Creator credit"];
  let latestReport;
  let accountRole = "none";
  let busy = false;
  let generation = 0;

  try {
    document.body.classList.toggle("theme-light", localStorage.getItem("cc_theme") === "light");
  } catch (error) {
    // The site keeps its dark theme when browser storage is unavailable.
  }

  function message(element, value, error = false) {
    element.textContent = value;
    element.classList.toggle("status-error", error);
  }

  function node(tag, value) {
    const element = document.createElement(tag);
    element.textContent = value;
    return element;
  }

  function clearReport() {
    latestReport = null;
    byId("referral-totals").replaceChildren();
    byId("evidence-rows").replaceChildren();
    byId("results-title").textContent = "Referral report";
    byId("report-period").textContent = "";
    byId("report-truncation").textContent = "";
    resultSection.hidden = true;
    byId("report-submit").textContent = "Check referrals";
  }

  function clearAccess() {
    generation++;
    busy = false;
    accountRole = "none";
    controls.hidden = true;
    byId("access-actions").hidden = false;
    byId("admin-sign-in").hidden = true;
    byId("report-form").reset();
    message(reportStatus, "");
    clearReport();
  }

  function buttons(disabled) {
    document.querySelectorAll("#analytics-controls button, #analytics-controls input, #admin-refresh").forEach(control => {
      control.disabled = disabled;
    });
  }

  async function request(operation, output, progress, fallback, useResult) {
    if (busy) return;
    busy = true;
    const requestGeneration = generation;
    buttons(true);
    message(output, progress);
    try {
      const response = await window.CCAccount.call(endpoint, operation);
      if (requestGeneration !== generation) return;
      if (response.status === 401 || response.status === 403) {
        clearAccess();
        byId("admin-sign-in").hidden = response.status !== 401;
        message(status, response.status === 401 ? "Sign in to review contest analytics." : "Your account does not have access to contest analytics.", true);
        return;
      }
      if (!response.ok || response.data?.ok !== true) {
        message(output, response.status === 404 && operation.action === "report"
          ? "No matching handle or affiliate link was found. Recheck the details before deciding the claim."
          : fallback, true);
        return;
      }
      message(output, "");
      useResult(response.data);
    } catch (error) {
      if (requestGeneration === generation) message(output, fallback, true);
    } finally {
      if (requestGeneration === generation || !busy) {
        busy = false;
        buttons(false);
      }
    }
  }

  function renderAccess(value) {
    const role = value.role;
    accountRole = role === "analytics" ? role : "none";
    if (accountRole === "none") {
      clearAccess();
      message(status, "Your account does not have access to contest analytics.", true);
      return;
    }
    controls.hidden = false;
    byId("access-actions").hidden = false;
    byId("admin-sign-in").hidden = true;
    message(status, "");
  }

  function formatMoment(value) {
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? dateTime.format(timestamp) : "—";
  }

  function isoMoment(value) {
    if (typeof value !== "string") return "";
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : "";
  }

  function renderReport(value, dates) {
    if (typeof value.slug !== "string" || !isoMoment(value.asOf)
        || !Number.isSafeInteger(value.joined) || value.joined < 0
        || !Number.isSafeInteger(value.creators) || value.creators < 0 || value.creators > value.joined
        || !Array.isArray(value.rows)) throw new Error("Invalid referral report");
    const rows = value.rows.map(row => {
      if (!row || typeof row.ref !== "string" || !isoMoment(row.joinedAt) || typeof row.credited !== "boolean") {
        throw new Error("Invalid referral evidence");
      }
      return { ref: row.ref, joinedAt: isoMoment(row.joinedAt), firstCoinAt: isoMoment(row.firstCoinAt),
        firstCoin: typeof row.firstCoin === "string" ? row.firstCoin : "", credited: row.credited };
    });
    const period = dates.from || dates.to
      ? (dates.from || "Earliest records") + " through " + (dates.to || "today") + " (Arizona)"
      : "All time";
    latestReport = { slug: value.slug, asOf: isoMoment(value.asOf), joined: value.joined, creators: value.creators, period, rows };
    byId("results-title").textContent = "Referral report for @" + value.slug;
    byId("report-period").textContent = period + " · Checked " + formatMoment(value.asOf) + " Arizona time";
    const totals = byId("referral-totals");
    for (const [label, count] of [["Credited signups", value.joined], ["Credited first coins", value.creators],
      ["Signups without first-coin credit", value.joined - value.creators]]) {
      const item = node("div", "");
      item.append(node("dt", label), node("dd", count.toLocaleString("en-US")));
      totals.append(item);
    }
    const evidence = byId("evidence-rows");
    for (const row of rows) {
      const tr = node("tr", "");
      const cells = [row.ref, formatMoment(row.joinedAt), formatMoment(row.firstCoinAt),
        row.firstCoin || "—", row.credited ? "Credited" : "Unconfirmed"];
      cells.forEach((value, index) => {
        const cell = node("td", value);
        cell.dataset.label = ["Reference", "Joined (Arizona)", "First coin (Arizona)", "Coin receipt", "Creator credit"][index];
        tr.append(cell);
      });
      evidence.append(tr);
    }
    byId("referral-evidence").hidden = rows.length === 0;
    byId("report-empty").hidden = value.joined !== 0;
    const coverage = byId("report-truncation");
    coverage.textContent = rows.length < value.joined
      ? "Showing " + rows.length + " of " + value.joined + " signup records. A narrower date range can show more detail."
      : "";
    coverage.hidden = !coverage.textContent;
    resultSection.hidden = false;
    byId("report-submit").textContent = "Recheck referrals";
    byId("results-title").focus();
  }

  function csvCell(value) {
    const content = String(value).replace(/[\u0000-\u001f\u007f]/g, " ");
    const safe = /^[\s\ufeff]*[=+\-@]/u.test(content) ? "'" + content : content;
    return '"' + safe.replace(/"/g, '""') + '"';
  }

  function download() {
    if (!latestReport || busy || accountRole === "none") return;
    const report = latestReport;
    const data = [
      ["Covenchain referral report", report.slug],
      ["Period", report.period], ["Checked (UTC)", report.asOf],
      ["Credited signups", report.joined], ["Credited first coins", report.creators],
      ["Evidence rows shown", report.rows.length], reportLabels,
      ...report.rows.map(row => [row.ref, row.joinedAt, row.firstCoinAt, row.firstCoin, row.credited ? "Credited" : "Unconfirmed"])
    ];
    const csv = data.map(row => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "covenchain-referrals.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function recheck() {
    clearAccess();
    void request({ action: "status" }, status, "Checking access…", "Couldn’t verify access. Refresh to try again.", renderAccess);
  }

  byId("admin-refresh").addEventListener("click", recheck);
  byId("report-form").addEventListener("input", clearReport);
  byId("report-form").addEventListener("submit", event => {
    event.preventDefault();
    if (accountRole === "none" || busy) return;
    const invite = byId("member-selector").value.trim();
    const from = byId("report-start").value;
    const to = byId("report-end").value;
    if (!invite || (from && to && from > to)) {
      message(reportStatus, "Enter a handle or affiliate link and check your date range.", true);
      return;
    }
    clearReport();
    void request({ action: "report", invite, ...(from ? { from } : {}), ...(to ? { to } : {}) }, reportStatus,
      "Checking credited activity…", "Couldn’t check this referral claim. Verify the dates and link, then try again.",
      value => renderReport(value, { from, to }));
  });
  byId("download-report").addEventListener("click", download);
  byId("print-report").addEventListener("click", () => { if (latestReport && !busy && accountRole !== "none") window.print(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearAccess();
      buttons(false);
    } else recheck();
  });
  window.addEventListener("pagehide", clearAccess);
  window.addEventListener("pageshow", event => { if (event.persisted) recheck(); });
  window.addEventListener("storage", event => {
    if (event.key === "cc_session_fallback" || event.key === null) {
      if (document.hidden) clearAccess();
      else recheck();
    }
  });
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("cc_session");
    channel.addEventListener("message", event => {
      if (event.data !== "signed-out") return;
      clearAccess();
      buttons(false);
      byId("admin-sign-in").hidden = false;
      message(status, "Sign in to review contest analytics.");
    });
  }
  recheck();
})();
