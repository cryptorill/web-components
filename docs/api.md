# CryptoRill API

CryptoRill exposes a public crypto market-data API at `https://api.cryptorill.com`.
See [`market-data.md`](market-data.md) for data sources, price calculation
methodology, coverage, and limitations.

## Authentication

No authentication is required. The API does not use API keys, accounts, or
payment information.

## CORS

CORS is enabled for all origins. Responses include
`Access-Control-Allow-Origin: *`, so browser clients can call the API directly.

## Endpoints

| Method | Endpoint                                     | Description                                          |
| ------ | -------------------------------------------- | ---------------------------------------------------- |
| `GET`  | `/v1/price?pair=btcusdt`                     | Current price and 24-hour change for a trading pair. |
| `GET`  | `/v1/price/historical?pair=btcusdt&limit=24` | Historical price samples (default 24 points).        |
| `GET`  | `/health`                                    | Service health status.                               |
| `GET`  | `/health/detailed`                           | Health status with Redis pool metrics.               |
| `GET`  | `/swagger-ui/`                               | Interactive OpenAPI documentation.                   |
| `GET`  | `/api-docs/openapi.json`                     | OpenAPI specification.                               |

A WebSocket feed is available for live price updates. See the interactive
documentation for the current stream URL and message format.

## Example

```bash
curl "https://api.cryptorill.com/v1/price?pair=btcusdt"
```

```json
{
  "price": "47915.97",
  "dayChange": "0.3840"
}
```

## Data sources and limitations

- Sources: spot-market WebSocket feeds from Binance, OKX, and Bitget.
- Current price: volume-weighted average across healthy connected sources, with
  a simple-average fallback when volume data is unavailable.
- Coverage: configured USDT pairs only. See
  [`market-data.md`](market-data.md) for details.
- Read-only informational data; no MiCA certification or authorization is
  claimed, and no independent latency or uptime benchmark is published.

## Limits and licensing

- No per-request quota is applied.
- The API server accepts up to 15,000 concurrent in-flight requests.
- The free tier is available to individuals, non-profits, and companies with
  annual gross revenue under $1M USD. Companies at or above that threshold need
  a commercial license; contact `dev@cryptorill.com`.
- No account, API key, credit card, or sales call is required to use the free
  tier.
- The API implementation is hosted and proprietary. The UI component packages are
  source-available under a dual license (free below $1M annual gross revenue,
  commercial license at or above $1M); this is not an OSI-approved open-source
  license.
