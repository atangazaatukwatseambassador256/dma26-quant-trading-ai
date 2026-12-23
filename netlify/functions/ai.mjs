import { json, readBody, requireMethod, env } from "./_shared.mjs";
const MAX_IMAGE_CHARS = 9_500_000;
const SYSTEM = "You are DMA 26 Quant Trading AI, an educational market-analysis assistant. Be careful, probabilistic and transparent. Never guarantee profit or accuracy. Never claim live prices unless supplied in the request with a timestamp. For chart images, state what is visually observable and what is uncertain. Explain trend and structure, support/resistance, momentum, Fibonacci only when levels can be reasonably inferred, liquidity concepts only as hypotheses, and bullish/bearish/neutral scenarios. If asked for a trade plan, give conditional entry area, invalidation/stop concept and target zones only when supported by visible data; otherwise say what is missing. Always remind the user to verify levels on their live platform. This is not financial advice and you do not execute trades.";
async function callResponses(input) {
  const key = env("OPENAI_API_KEY");
  if (!key) return { error: "AI service is not configured. Add OPENAI_API_KEY as a server-side Netlify environment variable." };
  const model = env("OPENAI_MODEL") || "gpt-4.1-mini";
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model, input, max_output_tokens: 1400 })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { error: data.error?.message || "AI provider request failed.", status: response.status };
  const output = (data.output || []).flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n");
  return { text: output || "The AI provider returned no text.", model, responseId: data.id };
}
export async function handler(event) {
  const methodError = requireMethod(event); if (methodError) return methodError;
  const body = readBody(event); if (!body) return json(400, { error: "Invalid JSON body." });
  const mode = body.mode === "chat" ? "chat" : "analyze";
  const question = String(body.question || "").trim().slice(0, 5000);
  const context = String(body.context || "").trim().slice(0, 5000);
  const inputContent = [];
  if (mode === "analyze") {
    const image = String(body.imageDataUrl || "");
    if (!image.startsWith("data:image/") || !/^data:image\/(png|jpeg|webp);base64,/.test(image)) return json(400, { error: "A PNG, JPG or WEBP chart image is required." });
    if (image.length > MAX_IMAGE_CHARS) return json(413, { error: "Image is too large for analysis. Use a smaller screenshot (about 7 MB or less)." });
    inputContent.push({ type: "input_text", text: `Analyse this chart screenshot. User context: ${context || "Not supplied"}. Question: ${question || "Provide a structured technical review."}. Clearly separate observations from hypotheses and unknowns.` });
    inputContent.push({ type: "input_image", image_url: image, detail: "high" });
  } else {
    if (!question) return json(400, { error: "Enter a question for Quant AI Chat." });
    inputContent.push({ type: "input_text", text: `User question: ${question}\nAdditional context: ${context}` });
  }
  const result = await callResponses([{ role: "system", content: [{ type: "input_text", text: SYSTEM }] }, { role: "user", content: inputContent }]);
  if (result.error) return json(result.status === 429 ? 429 : 503, result);
  return json(200, { ...result, mode, disclaimer: "Educational analysis only. Verify all levels; no guaranteed outcomes or automatic execution." });
}
