export function json(statusCode, body) {
  return { statusCode, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }, body: JSON.stringify(body) };
}
export function readBody(event) {
  try { return JSON.parse(event.body || "{}"); } catch { return null; }
}
export function requireMethod(event, method="POST") {
  return event.httpMethod === method ? null : json(405, { error: "Method not allowed." });
}
export function env(name) { return (process.env[name] || "").trim(); }
export function clampNumber(value, min, max, fallback) {
  const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}
