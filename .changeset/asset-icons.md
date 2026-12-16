---
'@cryptorill/web-components': minor
'@cryptorill/react-components': minor
'@cryptorill/angular-components': minor
'@cryptorill/vue-components': minor
---

Bundle cryptocurrency icons for all supported assets and display them across asset-related components.

- `cryptorill-token-icon` automatically resolves bundled SVG icons by symbol (including legacy `MATIC` and common network aliases) and keeps the generated-initials fallback for unknown symbols or image errors.
- `cryptorill-price-ticker`, `cryptorill-price-alert`, `cryptorill-amount-input`, `cryptorill-balance`, `cryptorill-order-book`, `cryptorill-trade-history`, `cryptorill-network-status`, `cryptorill-gas-estimator`, and `cryptorill-transaction-item` now display the asset icon.
- Added coin metadata names and gradients for all supported assets.
- Icons are bundled from CC0/MIT sources; see `packages/web-components/THIRD_PARTY_LICENSES.txt`.
