# @cryptorill/angular-components

## 1.0.1

### Patch Changes

- 05b6949: Use the public CryptoRill price API at `https://api.cryptorill.com/v1/price` as the built-in default so components fetch prices without an explicit `apiBaseUrl` override. The default configuration is documented and can still be overridden through `window.__CRYPTORILL_CONFIG__` or the `CRYPTORILL_*` environment variables.
- Updated dependencies [05b6949]
  - @cryptorill/web-components@1.0.1
