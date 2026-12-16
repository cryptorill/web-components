import { describe, it, expect } from 'bun:test';
import {
  getTokenIconSrc,
  hasTokenIcon,
  getTokenIconSymbols,
  resolveTokenIconSymbol,
  normalizeTokenSymbol,
} from './token-icon.service';

const SUPPORTED_ASSETS = [
  'BTC',
  'ETH',
  'BNB',
  'ADA',
  'XRP',
  'SOL',
  'DOT',
  'DOGE',
  'AVAX',
  'SHIB',
  'LUNA',
  'LTC',
  'UNI',
  'LINK',
  'ALGO',
  'VET',
  'ICP',
  'FIL',
  'TRX',
  'ETC',
  'POL',
];

describe('token-icon.service', () => {
  it('provides an SVG data URI for every supported asset', () => {
    SUPPORTED_ASSETS.forEach(symbol => {
      const src = getTokenIconSrc(symbol);
      expect(src).toBeTruthy();
      expect(src?.startsWith('data:image/svg+xml;base64,')).toBe(true);
      expect(hasTokenIcon(symbol)).toBe(true);
    });
  });

  it('includes quote and metadata assets used by the components', () => {
    ['USDT', 'USDC', 'AAVE'].forEach(symbol => {
      expect(hasTokenIcon(symbol)).toBe(true);
    });
  });

  it('normalizes casing and whitespace', () => {
    expect(normalizeTokenSymbol(' btc ')).toBe('BTC');
    expect(getTokenIconSrc(' btc ')).toBe(getTokenIconSrc('BTC'));
    expect(hasTokenIcon('eth')).toBe(true);
  });

  it('resolves aliases for legacy symbols and network names', () => {
    expect(resolveTokenIconSymbol('MATIC')).toBe('POL');
    expect(getTokenIconSrc('MATIC')).toBe(getTokenIconSrc('POL'));
    expect(resolveTokenIconSymbol('Ethereum')).toBe('ETH');
    expect(resolveTokenIconSymbol('Polygon')).toBe('POL');
    expect(resolveTokenIconSymbol('Solana')).toBe('SOL');
    expect(resolveTokenIconSymbol('bsc')).toBe('BNB');
    expect(resolveTokenIconSymbol('Avalanche')).toBe('AVAX');
    expect(resolveTokenIconSymbol('Arbitrum')).toBe('ETH');
    expect(resolveTokenIconSymbol('Optimism')).toBe('ETH');
  });

  it('returns undefined for unknown or empty symbols', () => {
    expect(getTokenIconSrc('UNKNOWN')).toBeUndefined();
    expect(getTokenIconSrc('')).toBeUndefined();
    expect(getTokenIconSrc(undefined)).toBeUndefined();
    expect(getTokenIconSrc(null)).toBeUndefined();
    expect(hasTokenIcon('UNKNOWN')).toBe(false);
  });

  it('exposes the available icon symbols', () => {
    const symbols = getTokenIconSymbols();
    expect(symbols.length).toBeGreaterThanOrEqual(SUPPORTED_ASSETS.length);
    SUPPORTED_ASSETS.forEach(symbol => {
      expect(symbols).toContain(symbol);
    });
  });
});
