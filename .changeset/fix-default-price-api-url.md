---
'@cryptorill/web-components': patch
'@cryptorill/react-components': patch
'@cryptorill/angular-components': patch
'@cryptorill/vue-components': patch
---

Use the public CryptoRill price API at `https://api.cryptorill.com/v1/price` as the built-in default so components fetch prices without an explicit `apiBaseUrl` override. The default configuration is documented and can still be overridden through `window.__CRYPTORILL_CONFIG__` or the `CRYPTORILL_*` environment variables.
