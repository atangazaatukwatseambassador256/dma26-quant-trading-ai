import { json } from "./_shared.mjs";
export async function handler() {
  return json(200, {
    service: "DMA 26 Quant Trading AI",
    status: "backend_online",
    integrations: {
      ai: Boolean(process.env.OPENAI_API_KEY),
      marketData: Boolean(process.env.TWELVE_DATA_API_KEY),
      database: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY)
    },
    note: "Integration flags indicate configuration only; provider calls must still be tested."
  });
}
