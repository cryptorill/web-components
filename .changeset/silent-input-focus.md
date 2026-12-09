---
'@cryptorill/web-components': patch
'@cryptorill/react-components': patch
'@cryptorill/angular-components': patch
'@cryptorill/vue-components': patch
---

Remove the browser-style focus ring that appeared as a border when form fields such as `cryptorill-amount-input` were clicked. Text inputs always match `:focus-visible`, so the global focus outline is now suppressed for form controls while each component keeps its own focus styling.
