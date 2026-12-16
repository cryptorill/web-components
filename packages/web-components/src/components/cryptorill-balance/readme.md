# cryptorill-balance

<!-- Auto Generated Below -->


## Overview

Cryptorill Balance Component
Displays wallet balance with multiple currency formats and optional fiat equivalent

## Properties

| Property       | Attribute       | Description                                             | Type                              | Default     |
| -------------- | --------------- | ------------------------------------------------------- | --------------------------------- | ----------- |
| `amount`       | `amount`        | Balance amount                                          | `number`                          | `0`         |
| `decimals`     | `decimals`      | Number of decimal places to display                     | `number`                          | `2`         |
| `fiatCurrency` | `fiat-currency` | Fiat currency code (e.g., 'USD', 'EUR')                 | `string`                          | `'USD'`     |
| `fiatValue`    | `fiat-value`    | Fiat conversion value                                   | `number`                          | `0`         |
| `label`        | `label`         | Label text (e.g., 'Available Balance', 'Total Balance') | `string`                          | `'Balance'` |
| `showFiat`     | `show-fiat`     | Show fiat equivalent value                              | `boolean`                         | `false`     |
| `showSymbol`   | `show-symbol`   | Show currency symbol prefix                             | `boolean`                         | `true`      |
| `size`         | `size`          | Size variant: 'small' \| 'medium' \| 'large'            | `"large" \| "medium" \| "small"`  | `'medium'`  |
| `symbol`       | `symbol`        | Currency symbol (e.g., 'BTC', 'ETH', 'USDT')            | `string`                          | `'USD'`     |
| `theme`        | `theme`         | Theme variant: 'dark' \| 'light' \| 'gradient'          | `"dark" \| "gradient" \| "light"` | `'dark'`    |


## Dependencies

### Depends on

- [cryptorill-token-icon](../cryptorill-token-icon)

### Graph
```mermaid
graph TD;
  cryptorill-balance --> cryptorill-token-icon
  style cryptorill-balance fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
