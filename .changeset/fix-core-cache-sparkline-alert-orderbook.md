---
'@cryptorill/web-components': patch
'@cryptorill/react-components': patch
'@cryptorill/angular-components': patch
'@cryptorill/vue-components': patch
---

Fix several runtime issues in the web components. `cryptorill-sparkline` (and components that embed it) now initializes the core data layer when used standalone instead of failing to load historical data. The cached price data source now reports fetch failures to subscribers instead of leaving them in a loading state, notifies consumers once per refresh, and respects consumer polling intervals longer than 30 seconds. `cryptorill-price-alert` no longer renders `NaN%`/`Infinity%` when prices are zero, `cryptorill-order-book` now computes spread from the best ask and best bid rather than the highest ask, and `cryptorill-price-ticker` resubscribes when reattached to the DOM.
