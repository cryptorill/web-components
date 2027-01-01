# @cryptorill/angular-components

## 1.2.6

### Patch Changes

- c491a3f: Fix several runtime issues in the web components. `cryptorill-sparkline` (and components that embed it) now initializes the core data layer when used standalone instead of failing to load historical data. The cached price data source now reports fetch failures to subscribers instead of leaving them in a loading state, notifies consumers once per refresh, and respects consumer polling intervals longer than 30 seconds. `cryptorill-price-alert` no longer renders `NaN%`/`Infinity%` when prices are zero, `cryptorill-order-book` now computes spread from the best ask and best bid rather than the highest ask, and `cryptorill-price-ticker` resubscribes when reattached to the DOM.
- Updated dependencies [c491a3f]
  - @cryptorill/web-components@1.2.6

## 1.2.5

### Patch Changes

- 6ab599f: Fix `cryptorill-price-ticker` leaving the previous asset's price subscription active when its `symbol` attribute changes. The component now unsubscribes from the symbol it originally subscribed to, clears the stale price so the loading state is shown, and ignores callbacks from the previous subscription until the new symbol's data arrives.
- Updated dependencies [6ab599f]
  - @cryptorill/web-components@1.2.5

## 1.2.4

### Patch Changes

- b9e6856: Republish the packages so the npmjs package pages display their READMEs again. The 1.2.3 publish omitted the README metadata on npmjs even though it was present in the published tarballs.
- Updated dependencies [b9e6856]
  - @cryptorill/web-components@1.2.4

## 1.2.3

### Patch Changes

- 9fbc3bc: Fix the npm version badge in the `@cryptorill/web-components` README by URL-encoding the scoped package name.
- Updated dependencies [9fbc3bc]
  - @cryptorill/web-components@1.2.3

## 1.2.2

### Patch Changes

- 713cd8d: Correct component proportions and responsive layout: restore form-control styling in the amount input, gas estimator options and transaction list action; prevent trading-pair clipping on narrow screens; fix volume-bar label collisions, market-card price/diff spacing, order-book column alignment and price-alert width; promote portfolio value hierarchy and remove the duplicated allocation value; raise sub-11px text and align bar, radius and type proportions across the component set.
- Updated dependencies [713cd8d]
  - @cryptorill/web-components@1.2.2

## 1.2.1

### Patch Changes

- 5571caf: Smooth and resize the LIVE pulse animation in the price ticker with compositor-friendly expanding rings, a slower cycle, and a smaller glow. Add the landing site's favicon assets to the demo page.
- Updated dependencies [5571caf]
  - @cryptorill/web-components@1.2.1

## 1.2.0

### Minor Changes

- 25a6d9c: Bundle cryptocurrency icons for all supported assets and display them across asset-related components.

  - `cryptorill-token-icon` automatically resolves bundled SVG icons by symbol (including legacy `MATIC` and common network aliases) and keeps the generated-initials fallback for unknown symbols or image errors.
  - `cryptorill-price-ticker`, `cryptorill-price-alert`, `cryptorill-amount-input`, `cryptorill-balance`, `cryptorill-order-book`, `cryptorill-trade-history`, `cryptorill-network-status`, `cryptorill-gas-estimator`, and `cryptorill-transaction-item` now display the asset icon.
  - Added coin metadata names and gradients for all supported assets.
  - Icons are bundled from CC0/MIT sources; see `packages/web-components/THIRD_PARTY_LICENSES.txt`.

### Patch Changes

- Updated dependencies [25a6d9c]
  - @cryptorill/web-components@1.2.0

## 1.1.2

### Patch Changes

- 24de253: Tighten the spacing around asset logos and daily-change pills.

  - `cryptorill-token-icon` now uses a 1px ring instead of 2px, reducing the visual padding around the logo.
  - `cryptorill-price-diff` uses smaller padding at every size: small `4px 8px`, medium `6px 10px`, large `8px 14px`.

- Updated dependencies [24de253]
  - @cryptorill/web-components@1.1.2

## 1.1.1

### Patch Changes

- 09c1559: Reduce the LIVE pulse disc size by one third in the price ticker, including the reduced-motion fallback.
- Updated dependencies [09c1559]
  - @cryptorill/web-components@1.1.1

## 1.1.0

### Minor Changes

- 1b4340b: Add `llms.txt` and `llms-full.txt` discovery files to the demo site, document the full UI component list and API endpoints for AI assistants, and add stable section anchors to the demo page.

### Patch Changes

- Updated dependencies [1b4340b]
  - @cryptorill/web-components@1.1.0

## 1.0.3

### Patch Changes

- 5ef51d4: Meet WCAG AA contrast in the components that failed the Lighthouse audit and link the live demo from the READMEs.

  - `cryptorill-token-icon` now picks the initials colour from the background luminance, so light token colours such as Avalanche no longer render low-contrast text.
  - `cryptorill-price-diff` and `cryptorill-market-card` use a lighter negative colour in the dark theme, and the price-diff label opacity was raised from `0.7` to `0.85`.
  - `cryptorill-order-row` uses a lighter muted text colour in the dark theme.
  - The root and package READMEs now point to [demo.cryptorill.com](https://demo.cryptorill.com).

- Updated dependencies [5ef51d4]
  - @cryptorill/web-components@1.0.3

## 1.0.2

### Patch Changes

- 93b0d4d: Remove the browser-style focus ring that appeared as a border when form fields such as `cryptorill-amount-input` were clicked. Text inputs always match `:focus-visible`, so the global focus outline is now suppressed for form controls while each component keeps its own focus styling.
- Updated dependencies [93b0d4d]
  - @cryptorill/web-components@1.0.2

## 1.0.1

### Patch Changes

- 05b6949: Use the public CryptoRill price API at `https://api.cryptorill.com/v1/price` as the built-in default so components fetch prices without an explicit `apiBaseUrl` override. The default configuration is documented and can still be overridden through `window.__CRYPTORILL_CONFIG__` or the `CRYPTORILL_*` environment variables.
- Updated dependencies [05b6949]
  - @cryptorill/web-components@1.0.1
