import { json, readBody, requireMethod, env } from "./_shared.mjs";
export async function handler(event) {
  const methodError = requireMethod(event); if (methodError) return methodError;
  const body = readBody(event); if (!body) return json(400, { error: "Invalid JSON body." });
  const symbol = String(body.symbol || "").trim().toUpperCase();
  if (!/^[A-Z0-9._/-]{2,24}$/.test(symbol)) return json(400, { error: "Enter a valid instrument symbol." });
  const key = env("TWELVE_DATA_API_KEY");
  if (!key) return json(503, { error: "Market data is not configured. Add TWELVE_DATA_API_KEY as a server-side Netlify environment variable." });
  const url = new URL("https://api.twelvedata.com/quote");
  url.searchParams.set("symbol", symbol); url.searchParams.set("apikey", key);
  const upstream = await fetch(url, { headers: { accept: "application/json" } });
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok || data.status === "error") return json(502, { error: data.message || "Market-data provider request failed." });
  return json(200, { symbol: data.symbol || symbol, name: data.name || null, exchange: data.exchange || null, currency: data.currency || null, price: data.close || data.price || null, change: data.change || null, percentChange: data.percent_change || null, timestamp: data.datetime || data.timestamp || null, source: "Twelve Data", delayedOrRealtime: "As provided by your market-data plan; verify provider entitlement." });
}
