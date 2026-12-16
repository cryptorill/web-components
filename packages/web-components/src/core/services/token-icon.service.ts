import { TOKEN_ICON_DATA_URIS } from './token-icons.generated';

const TOKEN_SYMBOL_ALIASES: Record<string, string> = {
  MATIC: 'POL',
  BITCOIN: 'BTC',
  ETHEREUM: 'ETH',
  POLYGON: 'POL',
  BSC: 'BNB',
  'BINANCE SMART CHAIN': 'BNB',
  'BNB CHAIN': 'BNB',
  SOLANA: 'SOL',
  AVALANCHE: 'AVAX',
  ARBITRUM: 'ETH',
  OPTIMISM: 'ETH',
  BASE: 'ETH',
  TERRA: 'LUNA',
};

export function normalizeTokenSymbol(symbol: string | null | undefined): string {
  return (symbol ?? '').trim().toUpperCase();
}

export function resolveTokenIconSymbol(symbol: string | null | undefined): string | undefined {
  const normalized = normalizeTokenSymbol(symbol);
  if (!normalized) {
    return undefined;
  }

  const resolved = TOKEN_SYMBOL_ALIASES[normalized] ?? normalized;
  return TOKEN_ICON_DATA_URIS[resolved] ? resolved : undefined;
}

export function getTokenIconSrc(symbol: string | null | undefined): string | undefined {
  const resolved = resolveTokenIconSymbol(symbol);
  return resolved ? TOKEN_ICON_DATA_URIS[resolved] : undefined;
}

export function hasTokenIcon(symbol: string | null | undefined): boolean {
  return resolveTokenIconSymbol(symbol) !== undefined;
}

export function getTokenIconSymbols(): string[] {
  return Object.keys(TOKEN_ICON_DATA_URIS);
}
