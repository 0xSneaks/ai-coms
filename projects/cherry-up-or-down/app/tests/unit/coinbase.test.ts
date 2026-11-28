import { describe, it, expect, beforeEach } from 'vitest';
import {
  CoinbasePriceSource,
  parseScaledDecimal,
  tickerToPrint,
  type PricePrintStore,
  type StoredPrint,
} from '../../server/sol/coinbase';
import { checkPrint } from '../../server/sol/pyth';

class MemStore implements PricePrintStore {
  prints: StoredPrint[] = [];
  async put(p: StoredPrint) {
    if (!this.prints.some((x) => x.product === p.product && x.tradeId === p.tradeId)) this.prints.push(p);
  }
  async atOrAfter(product: string, unixSec: number) {
    return this.prints.filter((p) => p.product === product && p.tradeTimeSec >= unixSec)
      .sort((a, b) => a.tradeTimeSec - b.tradeTimeSec)[0] ?? null;
  }
  async latest(product: string) {
    return this.prints.filter((p) => p.product === product)
      .sort((a, b) => b.tradeTimeSec - a.tradeTimeSec)[0] ?? null;
  }
}

const T0 = 1_800_000_000; // sec
let tradeId = 0;
let ticker = { price: '97000.50', bid: '97000.00', ask: '97001.00' };
let clockMs = T0 * 1000;

beforeEach(() => {
  tradeId = 0;
  ticker = { price: '97000.50', bid: '97000.00', ask: '97001.00' };
  clockMs = T0 * 1000;
});

function fakeFetch(): Promise<Response> {
  const body = { ...ticker, trade_id: ++tradeId, time: new Date(clockMs).toISOString() };
  return Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response);
}

function source(store: MemStore) {
  return new CoinbasePriceSource(store, { fetchFn: fakeFetch, now: () => clockMs });
}

describe('CoinbasePriceSource sampling', () => {
  it('parses decimal strings exactly at 10^8 scale', () => {
    expect(parseScaledDecimal('97000.50')).toBe(9_700_050_000_000n);
    expect(parseScaledDecimal('0.00000001')).toBe(1n);
    expect(parseScaledDecimal('12')).toBe(1_200_000_000n);
    expect(parseScaledDecimal('1.234567899')).toBe(123_456_789n); // truncates, never rounds
    expect(parseScaledDecimal('x')).toBeNull();
    expect(parseScaledDecimal('-1')).toBeNull();
    expect(parseScaledDecimal(12 as unknown as string)).toBeNull();
  });

  it('samples the ticker and stores the print with spread + trade proof', async () => {
    const store = new MemStore();
    const src = source(store);
    const p = await src.sampleOnce('BTC-USD');
    expect(p).toMatchObject({ product: 'BTC-USD', price: 9_700_050_000_000n, expo: -8, tradeTimeSec: T0, sampledAtMs: T0 * 1000 });
    expect(p!.spreadBps).toBe(0); // $1 spread on ~$97k is below 1bp
    expect(store.prints).toHaveLength(1);
    // Same trade sampled again is stored once (PK dedupe).
    tradeId -= 1;
    await src.sampleOnce('BTC-USD');
    expect(store.prints).toHaveLength(1);
  });

  it('computes the bid/ask spread in bps', () => {
    const p = tickerToPrint('BTC-USD', { trade_id: 7, price: '97300', bid: '97000', ask: '97600', time: new Date(T0 * 1000).toISOString() }, T0 * 1000);
    expect(p!.spreadBps).toBe(61);
    expect(tickerToPrint('BTC-USD', { trade_id: 7, price: '1', bid: '2', ask: '1', time: 'x' }, 0)).toBeNull(); // ask < bid
    expect(tickerToPrint('BTC-USD', { price: '1', bid: '1', ask: '1', time: 'x' }, 0)).toBeNull(); // no trade id
  });

  it('priceAt returns the first stored print at/after the target, else null', async () => {
    const store = new MemStore();
    const src = source(store);
    expect(await src.priceAt('BTC-USD', T0)).toBeNull(); // nothing sampled yet → caller voids
    await src.sampleOnce('BTC-USD');
    clockMs = (T0 + 900) * 1000;
    ticker = { price: '97101.00', bid: '97100.50', ask: '97101.50' };
    await src.sampleOnce('BTC-USD');
    const lock = await src.priceAt('BTC-USD', T0);
    const end = await src.priceAt('BTC-USD', T0 + 900);
    expect(lock).toMatchObject({ price: 9_700_050_000_000n, publishTime: T0, tradeId: '1' });
    expect(end).toMatchObject({ price: 9_710_100_000_000n, publishTime: T0 + 900, tradeId: '2' });
    expect(lock!.spreadBps).toBe(0);
    expect(end!.sampledAtMs).toBe((T0 + 900) * 1000);
  });

  it('a wide-spread sampled print fails the settlement gate', async () => {
    const store = new MemStore();
    const src = source(store);
    ticker = { price: '97300', bid: '97000', ask: '97600' };
    await src.sampleOnce('BTC-USD');
    const print = await src.priceAt('BTC-USD', T0);
    expect(checkPrint(print, T0, { maxStaleSec: 5, maxConfBps: 50, maxSpreadBps: 50 }))
      .toEqual({ ok: false, reason: 'wide_spread' });
  });

  it('feedFor maps assets to Coinbase products', () => {
    const src = source(new MemStore());
    expect(src.feedFor('BTC')).toBe('BTC-USD');
    expect(src.feedFor('ZEC')).toBe('ZEC-USD');
  });
});
