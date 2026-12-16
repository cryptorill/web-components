# cryptorill-token-icon

<!-- Auto Generated Below -->


## Overview

Cryptorill Token Icon Component
Displays a cryptocurrency icon with fallback to generated initials

## Properties

| Property   | Attribute  | Description                                                              | Type                              | Default     |
| ---------- | ---------- | ------------------------------------------------------------------------ | --------------------------------- | ----------- |
| `fallback` | `fallback` | Optional custom fallback text (defaults to first 2 characters of symbol) | `string \| undefined`             | `undefined` |
| `size`     | `size`     | Size variant: 'sm' \| 'md' \| 'lg'                                       | `"lg" \| "md" \| "sm"`            | `'md'`      |
| `src`      | `src`      | Optional source URL for the icon image                                   | `string \| undefined`             | `undefined` |
| `symbol`   | `symbol`   | Cryptocurrency symbol (e.g., 'BTC', 'ETH')                               | `string`                          | `''`        |
| `theme`    | `theme`    | Theme variant: 'dark' \| 'light' \| 'gradient'                           | `"dark" \| "gradient" \| "light"` | `'dark'`    |


## Dependencies

### Used by

 - [cryptorill-amount-input](../cryptorill-amount-input)
 - [cryptorill-balance](../cryptorill-balance)
 - [cryptorill-gas-estimator](../cryptorill-gas-estimator)
 - [cryptorill-market-card](../cryptorill-market-card)
 - [cryptorill-network-status](../cryptorill-network-status)
 - [cryptorill-order-book](../cryptorill-order-book)
 - [cryptorill-portfolio-item](../cryptorill-portfolio-item)
 - [cryptorill-price-alert](../cryptorill-price-alert)
 - [cryptorill-price-ticker](../cryptorill-price-ticker)
 - [cryptorill-trade-history](../cryptorill-trade-history)
 - [cryptorill-trading-pair](../cryptorill-trading-pair)
 - [cryptorill-transaction-item](../cryptorill-transaction-item)

### Graph
```mermaid
graph TD;
  cryptorill-amount-input --> cryptorill-token-icon
  cryptorill-balance --> cryptorill-token-icon
  cryptorill-gas-estimator --> cryptorill-token-icon
  cryptorill-market-card --> cryptorill-token-icon
  cryptorill-network-status --> cryptorill-token-icon
  cryptorill-order-book --> cryptorill-token-icon
  cryptorill-portfolio-item --> cryptorill-token-icon
  cryptorill-price-alert --> cryptorill-token-icon
  cryptorill-price-ticker --> cryptorill-token-icon
  cryptorill-trade-history --> cryptorill-token-icon
  cryptorill-trading-pair --> cryptorill-token-icon
  cryptorill-transaction-item --> cryptorill-token-icon
  style cryptorill-token-icon fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
