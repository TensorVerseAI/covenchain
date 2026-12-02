/* Coin supply helpers shared by the build page, the dashboard and the coin page.
   The server (lambda supply.py) is the judge; this mirrors it so people see mistakes before they submit.
   Supply is a whole number from 1,000 to 1,000,000,000,000,000. Accepts 1,000,000, 500K, 1.5M, 10T. */
(function () {
  var MIN = 1000, MAX = 1e15;
  var MULT = { K: 1e3, M: 1e6, B: 1e9, T: 1e12, Q: 1e15 };
  function parse(raw) {
    var t = String(raw == null ? "" : raw).trim().replace(/_/g, "");
    if (!t) return { error: "Enter how many coins to make, for example 1,000,000." };
    var n, m = /^(\d+(?:\.\d{1,3})?)\s*([KMBTQkmbtq])$/.exec(t);
    if (m) n = Math.round(parseFloat(m[1]) * MULT[m[2].toUpperCase()]);
    else if (/^\d{1,3}(?:,\d{3})+$|^\d+$/.test(t)) n = parseInt(t.replace(/,/g, ""), 10);
    else return { error: "Use a whole number like 1,000,000, 500K or 10T." };
    if (!isFinite(n) || n < MIN) return { error: "At least 1,000 coins." };
    if (n > MAX) return { error: "At most 1,000,000,000,000,000 coins." };
    return { value: n };
  }
  function format(n) { return Number(n).toLocaleString("en-US"); }
  window.CCSupply = { parse: parse, format: format, MIN: MIN, MAX: MAX };
})();
