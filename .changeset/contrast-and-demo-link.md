---
'@cryptorill/web-components': patch
'@cryptorill/react-components': patch
'@cryptorill/angular-components': patch
'@cryptorill/vue-components': patch
---

Meet WCAG AA contrast in the components that failed the Lighthouse audit and link the live demo from the READMEs.

- `cryptorill-token-icon` now picks the initials colour from the background luminance, so light token colours such as Avalanche no longer render low-contrast text.
- `cryptorill-price-diff` and `cryptorill-market-card` use a lighter negative colour in the dark theme, and the price-diff label opacity was raised from `0.7` to `0.85`.
- `cryptorill-order-row` uses a lighter muted text colour in the dark theme.
- The root and package READMEs now point to [demo.cryptorill.com](https://demo.cryptorill.com).
