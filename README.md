# DMA 26 Quant Trading AI

Premium dark navy-and-gold multi-market chart-analysis workspace.

## Frontend currently committed
- Responsive dashboard and navigation
- Chart screenshot upload, drag-and-drop, local preview and PNG/JPG/WEBP validation
- Evidence-first chart analysis: chart readability, observable facts, swing highs/lows, market phases, BOS/CHOCH and other structure events, with explicit evidence grading. Analysis-only: it does not issue BUY/SELL instructions or entry/stop/target levels
- AI-generated chart overlay annotations for trendlines and support/resistance/entry/stop/target levels
- Recognition of visible candlestick patterns including hammer, inverted hammer, pin bars, harami, engulfing, doji, shooting star and multi-candle reversals
- Explicit opposing/counter-signals, signal confluence and support/resistance zones with ranges and strength
- Price-alert UI is disabled for chart-analysis reports; analysis is descriptive and does not trigger trade alerts
- Market, symbol, timeframe, platform and analysis-question fields
- Honest status messages for services not yet connected

## Backend foundation now committed
Netlify Functions in `netlify/functions`:
- `health.mjs`: backend and environment configuration status
- `ai.mjs`: chart-image analysis and Quant AI chat through the OpenAI Responses API
- `market.mjs`: quote lookup through Twelve Data
- `backtest.mjs`: initial moving-average historical test using supplied candle data

Database foundation:
- `supabase/schema.sql`: saved-analysis table with row-level security and owner-only policies
- `BACKEND_SETUP.md`: setup instructions, request examples, environment variables and production checklist

## Important status
These backend components are committed but are **not yet deployed or connected to live provider accounts**. The chart analysis is designed to report visible evidence and market structure, not trade instructions. Visual interpretation still needs real screenshot testing. No accuracy guarantee is made. They require server-side Netlify environment variables and a separate Supabase project. A configured environment variable is not proof of a successful provider integration; test each endpoint after deployment.

## Required server-side Netlify environment variables
- `OPENAI_API_KEY` — required for chart vision analysis and AI chat
- `OPENAI_MODEL` — optional model override; default is `gpt-4.1-mini`
- `TWELVE_DATA_API_KEY` — required for market quote lookup

Never put provider secrets or Supabase service-role keys in browser JavaScript or GitHub.

## Supabase setup
Create a **new dedicated Supabase project** for DMA 26 Quant Trading AI. Do not reuse the existing DMA 26 Chat project. Apply `supabase/schema.sql` in the new project's SQL Editor. Frontend authentication/session wiring and saved-analysis UI still need to be completed and tested against that project.

## Backtest limitations
The initial engine tests a long/short moving-average regime on supplied close prices, applying fee and slippage assumptions and next-candle returns. It is not yet a complete strategy builder, multi-asset portfolio simulator, walk-forward test, or institutional-grade execution model. Historical data quality and market-specific contract rules matter.

## Product boundaries
Markets: forex, cryptocurrency, stocks, indices and commodities. A screenshot alone cannot establish live conditions or future entry timing. The chart-analysis endpoint is intentionally analysis-only and does not issue BUY/SELL calls or entry/stop/target levels. The product provides educational, probabilistic analysis; it does not guarantee accuracy or profit and does not execute broker orders.
