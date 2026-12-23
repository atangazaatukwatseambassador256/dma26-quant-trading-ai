# DMA 26 Quant Trading AI

Premium dark navy-and-gold multi-market chart-analysis workspace.

## Current frontend build
- Responsive dashboard and navigation
- Chart screenshot upload, drag-and-drop, local preview and PNG/JPG/WEBP validation (10 MB maximum)
- Market, symbol, timeframe, platform and analysis-question fields
- Honest status messages for services not yet connected

**Important:** The current chart workflow previews the image and prepares request details. It does not yet send the image to an AI model or generate real trading analysis.

## Product direction
Forex, cryptocurrency, stocks, indices and commodities; chart structure, trend, support/resistance, Fibonacci, liquidity context, multi-timeframe comparison and scenario-based planning. Users make their own decisions. No automatic order execution.

## Run
Open index.html in a browser or serve the repository root with a static web server.

## Required before production
1. Secure backend endpoint and AI vision model. Never expose provider API keys in browser JavaScript.
2. Market-data provider for live quotes, news and scanner.
3. Authentication and database for saved analyses.
4. Historical data and backtesting engine with costs and out-of-sample validation.
5. Privacy, security, rate limits, monitoring and deployment tests.

No guaranteed accuracy or profit. Do not fabricate live prices, news, backtests or trading signals. Store secrets only as server-side environment variables.