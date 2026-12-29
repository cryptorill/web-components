---
'@cryptorill/web-components': patch
'@cryptorill/react-components': patch
'@cryptorill/angular-components': patch
'@cryptorill/vue-components': patch
---

Fix `cryptorill-price-ticker` leaving the previous asset's price subscription active when its `symbol` attribute changes. The component now unsubscribes from the symbol it originally subscribed to, clears the stale price so the loading state is shown, and ignores callbacks from the previous subscription until the new symbol's data arrives.
