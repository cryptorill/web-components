# cryptorill-trade-history

<!-- Auto Generated Below -->


## Properties

| Property     | Attribute     | Description                                                | Type                              | Default      |
| ------------ | ------------- | ---------------------------------------------------------- | --------------------------------- | ------------ |
| `currency`   | `currency`    | Currency symbol for price display                          | `string`                          | `'$'`        |
| `maxItems`   | `max-items`   | Maximum number of trades to show                           | `number`                          | `20`         |
| `pairSymbol` | `pair-symbol` | Trading pair symbol (e.g., 'BTC/USDT')                     | `string`                          | `'BTC/USDT'` |
| `showTime`   | `show-time`   | Show timestamp for each trade                              | `boolean`                         | `true`       |
| `theme`      | `theme`       | Theme variant: 'dark' \| 'light' \| 'gradient'             | `"dark" \| "gradient" \| "light"` | `'dark'`     |
| `trades`     | `trades`      | Array of trades to display (can be Trade[] or JSON string) | `Trade[] \| string`               | `[]`         |


## Dependencies

### Depends on

- [cryptorill-token-icon](../cryptorill-token-icon)

### Graph
```mermaid
graph TD;
  cryptorill-trade-history --> cryptorill-token-icon
  style cryptorill-trade-history fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
