(function (root) {
  "use strict";
  var pattern = /^(?:[A-Z0-9]{3,8}|[A-Z0-9]{4}-[A-Z0-9]{4})$/;
  function normalize(value) { return String(value || "").trim().toUpperCase(); }
  function problem(value, canUseShortTickers) {
    var symbol = normalize(value);
    if (!pattern.test(symbol)) return "Use 3–8 letters or numbers, or four on each side of a dash (ABCD-EFGH).";
    if (symbol.length <= 4 && canUseShortTickers !== true) return "3–4-character tickers are reserved for active Reaper members. Choose 5–8 characters for this coin.";
    return "";
  }
  root.CCTicker = {
    normalize: normalize,
    problem: problem,
    hint: "Use 5–8 letters or numbers, including ABCD-EFGH. Short 3–4-character tickers are a Reaper membership benefit.",
    syntaxProblem: function (value) { return problem(value, true); }
  };
})(typeof window === "undefined" ? globalThis : window);
