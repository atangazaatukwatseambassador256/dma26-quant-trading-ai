# DMA 26 Quant Trading AI

Premium dark navy-and-gold multi-market chart-analysis workspace.

## Frontend currently committed
- Responsive dashboard and navigation
- Chart screenshot upload, drag-and-drop, local preview and PNG/JPG/WEBP validation
- Structured chart-analysis response with trend classification, BUY/SELL/WAIT/NO TRADE, proposed entry, stop-loss and up to three take-profit levels
- AI-generated chart overlay annotations for trendlines and support/resistance/entry/stop/target levels
- Recognition of visible candlestick patterns including hammer, inverted hammer, pin bars, harami, engulfing, doji, shooting star and multi-candle reversals
- Explicit opposing/counter-signals, signal confluence and support/resistance zones with ranges and strength
- Price-alert monitoring using the market quote endpoint and browser notifications while the page remains open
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
These backend components are committed but are **not yet deployed or connected to live provider accounts**. The chart analysis now requests a structured trade plan and drawing coordinates; its visual output depends on the AI provider correctly reading the screenshot. No accuracy guarantee is made. They require server-side Netlify environment variables and a separate Supabase project. A configured environment variable is not proof of a successful provider integration; test each endpoint after deployment.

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
Markets: forex, cryptocurrency, stocks, indices and commodities. A screenshot alone cannot establish a guaranteed current entry or exact future clock time. When a fresh provider quote is available, the AI receives its price and timestamp; otherwise the system must not label a plan ENTER_NOW. Browser price alerts poll approximately every 30 seconds only while the page remains open. The product provides educational, probabilistic analysis; it does not guarantee accuracy or profit and does not execute broker orders.
