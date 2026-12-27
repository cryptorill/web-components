# CryptoRill components

Monorepo for the CryptoRill web component library and its framework wrappers.

| Package                                                         | Directory                     | Description                                                     |
| --------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| [`@cryptorill/web-components`](packages/web-components)         | `packages/web-components`     | Generic, framework-agnostic custom elements built with Stencil. |
| [`@cryptorill/react-components`](packages/react-components)     | `packages/react-components`   | Typed React wrappers generated from the core package.           |
| [`@cryptorill/angular-components`](packages/angular-components) | `packages/angular-components` | Standalone Angular wrappers generated from the core package.    |
| [`@cryptorill/vue-components`](packages/vue-components)         | `packages/vue-components`     | Typed Vue 3 wrappers generated from the core package.           |

The four packages are versioned and published together. Changesets keeps them in a
fixed group, so `@cryptorill/react-components@1.2.3` always wraps
`@cryptorill/web-components@1.2.3`.

## Live demo

Every component is rendered with live market data at
**[demo.cryptorill.com](https://demo.cryptorill.com)**. Use it to preview the
`dark`, `light`, and `gradient` themes, the loading strategies, and the CSS custom
properties before installing a package.

## Crypto Data API

CryptoRill also exposes a public crypto market-data API at
`https://api.cryptorill.com`. It requires no account, API key, or payment
information, and CORS is enabled for all origins
(`Access-Control-Allow-Origin: *`). The API is free for individuals, non-profits,
and companies with annual gross revenue under $1M USD.

- `GET /v1/price?pair=btcusdt` - current price and 24-hour change.
- `GET /v1/price/historical?pair=btcusdt&limit=24` - historical price samples.
- `GET /health` - service health.
- `GET /swagger-ui/` - interactive OpenAPI documentation.
- `GET /api-docs/openapi.json` - OpenAPI specification.

See [`docs/api.md`](docs/api.md) for authentication, CORS, limits, and examples.
See [`docs/market-data.md`](docs/market-data.md) for the market-data sources
(Binance, OKX, Bitget WebSocket feeds), VWAP calculation methodology, coverage,
and limitations. The API is informational only; no regulatory certification is
claimed.

## Installation

Install the core package with your package manager of choice:

```bash
npm install @cryptorill/web-components
```

```bash
bun add @cryptorill/web-components
```

```bash
pnpm add @cryptorill/web-components
```

```bash
yarn add @cryptorill/web-components
```

The package has no runtime dependencies and only requires a browser with Custom
Elements v1 support. The framework wrappers are installed the same way:

```bash
bun add @cryptorill/react-components    # React
bun add @cryptorill/angular-components  # Angular (standalone)
bun add @cryptorill/vue-components      # Vue 3
```

## Example component

The quickest way to try a component is the CDN bundle, which registers every
custom element and lazy-loads component code on demand:

```html
<script type="module" src="https://unpkg.com/@cryptorill/web-components@1"></script>

<cryptorill-price value="67432.18" currency="$" size="large" theme="dark"></cryptorill-price>
```

With a bundler, register the components once and use the tags in your markup:

```ts
// Registers all components; individual component code is lazy-loaded.
import '@cryptorill/web-components/register';
```

```html
<cryptorill-price-ticker symbol="BTC" name="Bitcoin" theme="dark"></cryptorill-price-ticker>
```

Properties can be updated at runtime and the component reacts to the change:

```html
<script>
  const price = document.querySelector('cryptorill-price');
  price.value = 68120.4; // flashes green/red on change
</script>
```

For bundle-size-sensitive apps, import only the components you need:

```ts
import { defineCustomElementCryptorillPrice } from '@cryptorill/web-components';

defineCustomElementCryptorillPrice();
```

See [`packages/web-components/README.md`](packages/web-components/README.md) for
the full component list, events, theming tokens, and every loading strategy.

## How it works

1. `packages/web-components` is the Stencil project. Its build produces the custom
   elements **and** generates the framework proxies directly into the wrapper
   packages (`stencil.config.ts` output targets).
2. Each wrapper package compiles the generated proxies into its own `dist/`.
3. `.changeset/` decides versions and the release workflow publishes every package
   whose local version is not on npm yet.

The npm names and directories are declared once in
[`packages/frameworks.json`](packages/frameworks.json). Scripts, validation and CI
all read that registry, so a framework that requires a special package prefix or
suffix can be supported by changing the registry entry instead of editing
workflows:

```json
{
  "framework": "some-framework",
  "dir": "some-framework-components",
  "role": "wrapper",
  "prefix": "ng-",
  "suffix": "-components"
}
```

Set `name` for an absolute override when the ecosystem requires a name that does
not follow the `@cryptorill/{prefix}{framework}{suffix}` template.

## Repository layout

```
packages/
  frameworks.json          # registry: npm names, directories, roles
  web-components/          # Stencil core (@cryptorill/web-components)
  react-components/        # @cryptorill/react-components
  angular-components/      # @cryptorill/angular-components
  vue-components/          # @cryptorill/vue-components
scripts/
  auto-changeset.mjs       # Conventional Commits -> multi-package changeset
  build-packages.mjs       # core first, then every wrapper
  packages.mjs             # registry helpers
  validate-packages.mjs    # registry/manifest consistency checks
  pack-check.mjs           # npm pack --dry-run for every publishable package
.github/workflows/
  ci.yml                   # validate, build, test, inspect tarballs
  release.yml              # Changesets version PR + trusted npm publish
```

Generated proxy sources are ignored by git. Run `bun run build` after changing
the core components to regenerate them:

- `packages/react-components/src/components/stencil-generated/`
- `packages/angular-components/src/lib/`
- `packages/vue-components/src/lib/components.ts`

## Development

```bash
bun install

bun run build              # core build (regenerates wrappers) + all wrapper builds
bun run build:core         # Stencil build only
bun run build:wrappers     # wrappers only (requires an up-to-date core dist)

bun run test               # unit + end-to-end tests
bun run packages:validate  # registry and manifest consistency
bun run pack:check         # verify every publishable tarball
bun run verify             # validate + build + pack check
```

## Releasing

```bash
bun run changeset       # describe the change
bun run changeset:auto  # write the changeset CI would generate
bun run changeset:check # fail if a changeset is missing
```

See [`docs/releasing.md`](docs/releasing.md) for the versioning policy, the
trusted-publishing setup and how to add a new framework package.

## License

The packages use a dual license. See
[`packages/web-components/LICENSE`](packages/web-components/LICENSE) for the full
terms.
