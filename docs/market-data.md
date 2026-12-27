# Market-data sources and methodology

This document describes how CryptoRill produces the market data served by the
public API at `https://api.cryptorill.com`. It is provided for transparency and
is informational only. It is not investment advice and does not claim any
regulatory certification or compliance status.

## Data sources

- CryptoRill aggregates spot-market WebSocket feeds from three centralized
  exchanges: **Binance**, **OKX**, and **Bitget**.
- No other exchanges, on-chain data, order-book depth, or trading/execution
  data are aggregated.
- A source that is disconnected or unhealthy is excluded from aggregation until
  it reconnects.
- The configured markets are USDT pairs. At the time of writing: BTC, ETH, BNB,
  ADA, XRP, SOL, DOT, DOGE, AVAX, SHIB, LUNA, LTC, UNI, LINK, ALGO, VET, ICP,
  FIL, TRX, ETC, and POL against USDT. The configured list may change over time.
  Pairs without data return `404`.

## Current price calculation

- Each exchange source reports a latest price and volume from its WebSocket
  feed. On each update, the aggregator computes a volume-weighted average price
  (VWAP) across all currently healthy sources:
  `sum(price * volume) / sum(volume)`.
- If none of the healthy sources report usable non-zero volume, the aggregator
  falls back to the simple arithmetic mean of the healthy source prices.
- The result is published to a Redis cache and served by the API as a decimal
  string. Updates are driven by source feed events; there is no additional
  smoothing, outlier filter, or cross-venue sanity check beyond excluding
  unhealthy sources and weighting by reported volume.
- API responses include `Cache-Control: public, max-age=30, s-maxage=30,
  stale-while-revalidate=30`, so clients and intermediary caches may serve data
  up to 30 seconds old (plus feed and cache latency). The API enforces a 500 ms
  request timeout and a 200 ms Redis lookup timeout for current prices; a cache
  miss or timeout returns an error response.

## 24-hour change calculation

- Price samples are stored in a Redis sorted set, at most once per minute per
  symbol, and retained for 26 hours.
- Every 5 seconds the service computes
  `((current price - price ~24h ago) / price ~24h ago) * 100`.
- The "price ~24h ago" is the stored sample closest to 24 hours before the
  current time within a +/- 1 minute window. The computed value is cached for
  5 minutes.
- If there is not enough history for a symbol, `dayChange` is `null` (or
  omitted) and no change percentage is reported.

## Historical samples

- `GET /v1/price/historical` returns stored price samples at approximately
  1-hour intervals relative to the most recent sample (default 24 points,
  maximum 168). For each target hour the API selects the closest stored sample.
- Samples can be sparse or have gaps if the publisher or a data source was
  unavailable. Historical data is not exchange-grade tick data and is not
  suitable for settlement, benchmarking, or backtesting requiring complete
  trades.

## Latency, availability, and validation

- CryptoRill does not publish independent end-to-end latency benchmarks or an
  uptime SLA. The API is a Rust service reading from Redis; response time
  depends on network path, cache state, and load.
- The project has a short operating history and has not been independently
  audited, benchmarked, or validated by third parties.
- Data is provided "as is" and may contain delays, gaps, or errors. Verify data
  independently before relying on it, especially for trading or compliance
  decisions.

## Regulatory status and limitations

- CryptoRill provides read-only market data for information purposes. It does
  not execute orders, hold assets, operate a trading venue, provide investment
  advice, or publish buy/sell signals.
- CryptoRill is not a crypto-asset service provider (CASP) and does not claim
  MiCA authorization or certification. Any statement about regulatory
  compatibility is not a legal determination; users are responsible for their
  own regulatory assessment.
- Only three venues are aggregated, and only USDT pairs are covered. Prices can
  diverge from other venues or indices, and individual sources can fail or
  report anomalous data.

## Licensing and pricing

- **API service:** free for individuals, non-profits, and entities with annual
  gross revenue under $1,000,000 USD. Entities at or above that threshold need
  a paid commercial license (`dev@cryptorill.com`). No account, API key, credit
  card, or sales call is required for the free tier. The API implementation is
  hosted and proprietary.
- **UI components:** the public repository `cryptorill/web-components` is
  source-available under a "Dual License Agreement (Modified MIT)". The free
  grant applies only to individuals, non-profits, and entities with annual
  gross revenue under $1,000,000 USD; entities at or above that threshold need
  a commercial license. Because of this revenue threshold, this is not an
  OSI-approved open-source license, and the components should be described as
  source-available rather than open source.
- Full component license text:
  `https://github.com/cryptorill/web-components/blob/main/packages/web-components/LICENSE`
