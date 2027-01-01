import { describe, it, expect, afterEach } from 'bun:test';
import { CachedPriceDataSource } from './cached-price-datasource';
import { IPriceDataSource } from '../interfaces/data-source.interface';
import { CryptoPrice } from '../types/crypto-price';
import { HistoricalPriceData, HistoricalPriceQuery } from '../types/historical-price';
import { MockLogger } from '../../testing';

const makePrice = (symbol: string, price: string): CryptoPrice => ({
  id: symbol.toLowerCase(),
  name: symbol,
  symbol,
  price,
  timestamp: Date.now(),
});

class FakePriceDataSource implements IPriceDataSource {
  fetchPriceImpl: (symbol: string) => Promise<CryptoPrice> = async symbol => makePrice(symbol, '100');
  fetchPriceCalls = 0;

  async fetchPrices(symbols: string[]): Promise<CryptoPrice[]> {
    return Promise.all(symbols.map(symbol => this.fetchPrice(symbol)));
  }

  async fetchPrice(symbol: string): Promise<CryptoPrice> {
    this.fetchPriceCalls++;
    return this.fetchPriceImpl(symbol);
  }

  async fetchHistoricalPrices(_query: HistoricalPriceQuery): Promise<HistoricalPriceData> {
    return { pair: 'btcusdt', data: [] };
  }
}

describe('CachedPriceDataSource', () => {
  let dataSource: CachedPriceDataSource;
  let fakeSource: FakePriceDataSource;
  let logger: MockLogger;

  afterEach(() => {
    dataSource?.clearCache();
    logger?.clear();
  });

  it('notifies the consumer error callback when the initial fetch fails', async () => {
    fakeSource = new FakePriceDataSource();
    logger = new MockLogger();
    fakeSource.fetchPriceImpl = async () => {
      throw new Error('network down');
    };
    dataSource = new CachedPriceDataSource(fakeSource, logger);

    const state: { price?: CryptoPrice; error?: Error } = {};

    const consumerId = dataSource.subscribe(
      'BTCUSDT',
      60000,
      price => {
        state.price = price;
      },
      error => {
        state.error = error;
      },
    );

    await new Promise(resolve => setTimeout(resolve, 0));

    expect(state.price).toBeUndefined();
    expect(state.error).toBeInstanceOf(Error);
    expect(state.error?.message).toBe('network down');

    dataSource.unsubscribe('BTCUSDT', consumerId);
  });

  it('notifies consumers once per forced refresh', async () => {
    fakeSource = new FakePriceDataSource();
    logger = new MockLogger();
    dataSource = new CachedPriceDataSource(fakeSource, logger);

    let priceCalls = 0;
    const consumerId = dataSource.subscribe('BTCUSDT', 60000, () => {
      priceCalls++;
    });

    await new Promise(resolve => setTimeout(resolve, 0));
    expect(priceCalls).toBe(1);

    await dataSource.refresh('BTCUSDT');
    expect(priceCalls).toBe(2);

    dataSource.unsubscribe('BTCUSDT', consumerId);
  });

  it('keeps the lowest consumer interval when multiple consumers use a long interval', async () => {
    fakeSource = new FakePriceDataSource();
    logger = new MockLogger();
    dataSource = new CachedPriceDataSource(fakeSource, logger);

    const first = dataSource.subscribe('BTCUSDT', 60000, () => {});
    await new Promise(resolve => setTimeout(resolve, 0));
    const second = dataSource.subscribe('BTCUSDT', 60000, () => {});

    expect(dataSource.getCacheStatus('BTCUSDT').interval).toBe(60000);

    dataSource.unsubscribe('BTCUSDT', first);
    dataSource.unsubscribe('BTCUSDT', second);
  });

  it('notifies all waiting consumers and does not refetch when the initial fetch fails', async () => {
    fakeSource = new FakePriceDataSource();
    logger = new MockLogger();
    fakeSource.fetchPriceImpl = async () => {
      throw new Error('network down');
    };
    dataSource = new CachedPriceDataSource(fakeSource, logger);

    let errorCalls = 0;
    const onError = () => {
      errorCalls++;
    };
    const first = dataSource.subscribe('BTCUSDT', 60000, () => {}, onError);
    const second = dataSource.subscribe('BTCUSDT', 60000, () => {}, onError);
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(fakeSource.fetchPriceCalls).toBe(1);
    expect(errorCalls).toBe(2);

    dataSource.unsubscribe('BTCUSDT', first);
    dataSource.unsubscribe('BTCUSDT', second);
  });
});
