const publicOrigin = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com";
const ticker = /^(?:[A-Z0-9]{3,8}|[A-Z0-9]{4}-[A-Z0-9]{4})$/;

async function read(path) {
  const response = await fetch(publicOrigin + path, {
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Public data unavailable");
  return response.json();
}

function utc(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(value)) return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

export async function getPublicChain() {
  try {
    const { height, n_entries: entries, updated_at } = await read("/head");
    if (!Number.isSafeInteger(height) || height < 0 || !Number.isSafeInteger(entries) || entries < 0) {
      return "Covenant public ledger data is unavailable right now.";
    }
    return JSON.stringify({ chain: "Covenant public ledger", height, entries, updatedAt: utc(updated_at) });
  } catch {
    return "Covenant public ledger data is unavailable right now.";
  }
}

export async function getPublicCoin(parameters) {
  const symbol = typeof parameters?.symbol === "string" && parameters.symbol.length <= 9
    ? parameters.symbol.toUpperCase() : "";
  if (!ticker.test(symbol)) return "Provide a Covenchain ticker of 3–8 letters or digits, or four and four separated by a dash.";
  try {
    const { coins } = await read("/coins?limit=100");
    if (!Array.isArray(coins)) return "The public coin directory is unavailable right now.";
    const match = coins.find((coin) => typeof coin?.symbol === "string" && coin.symbol.toUpperCase() === symbol);
    // Return only the validated ticker. Creator-provided strings and private account data are excluded.
    return match ? JSON.stringify({ symbol, published: true, livePriceAvailable: false })
      : `No published listing for ${symbol} in the current public results. Live price unavailable.`;
  } catch {
    return "The public coin directory is unavailable right now.";
  }
}
