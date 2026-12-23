# DMA 26 Quant Trading AI — backend setup

This repository now includes Netlify Function endpoints and a dedicated Supabase schema. They are integration-ready code, not proof that third-party services have been provisioned or connected.

## Netlify Functions
- `/.netlify/functions/health` — reports whether required environment variables are present.
- `/.netlify/functions/ai` — chart-image analysis (`mode: "analyze"`) and AI chat (`mode: "chat"`) using the OpenAI Responses API.
- `/.netlify/functions/market` — instrument quote lookup using Twelve Data.
- `/.netlify/functions/backtest` — deterministic moving-average regime backtest over supplied OHLC candles.

All provider secrets are read server-side. Never put API keys in `app.js`, HTML, or Git. Configure these in Netlify site environment variables:
- `OPENAI_API_KEY` (required for AI analysis and chat)
- `OPENAI_MODEL` (optional; defaults to `gpt-4.1-mini`)
- `TWELVE_DATA_API_KEY` (required for live quote lookup)

## Accounts and saved analysis
A dedicated Supabase project is required. Create a new project for DMA 26 Quant Trading AI; do not reuse the DMA 26 Chat project. Run `supabase/schema.sql` in the new project's SQL Editor. The schema enables row-level security and restricts each saved-analysis row to its owner. Add the project's URL and publishable key to the frontend only after configuring authentication; never expose a service-role/secret key.

## API request examples
Chart analysis: POST `/.netlify/functions/ai` JSON with `mode`, `imageDataUrl` (data URL), `context`, and `question`.
Chat: POST the same endpoint with `mode: "chat"`, `question`, and optional `context`.
Quote: POST `/.netlify/functions/market` with `symbol`.
Backtest: POST `/.netlify/functions/backtest` with `bars` (array of objects containing numeric `close`), `fastPeriod`, `slowPeriod`, `feeBps`, and `slippageBps`.

## Backtest limitations
The included engine is an initial long/short moving-average regime test. It uses next-candle returns and configurable fee/slippage assumptions. It is not yet a full strategy builder, multi-asset portfolio simulator, walk-forward test, or institutional-grade execution simulator. Expand and validate before relying on it.

## Production checklist
- Set API keys as Netlify server-side environment variables and redeploy.
- Provision a separate Supabase project, apply schema, enable desired sign-in methods and configure secure client auth.
- Add request authentication, per-user rate limits, usage limits and abuse monitoring before public launch.
- Add market-data entitlements, provider terms, timestamp/timezone display, caching and fallback handling.
- Add backtest tests with known datasets, train/test separation, spread, commissions, swaps, slippage and market-specific contract rules.
- Add privacy policy, retention/deletion workflow and monitoring.
- No automatic broker execution is implemented. Never promise accuracy or profits.
