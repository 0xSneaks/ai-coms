import { describe, it, expect } from 'vitest';
import { readSolConfig } from '../../server/sol/config';
import { checkPrint, readPythServerKey, type PriceGates } from '../../server/sol/pyth';
import { comparePrices, roundAt, roundFromId, phaseOf } from '../../server/sol/rounds';
import { addr } from '../support/harness';

const base = () => ({
  UOD_SOL_ENABLED: 'true',
  UOD_TREASURY_ADDRESS: addr(),
  CHERRY_APP_ID_BTC: 'real-app-id',
});

describe('feature flag + config', () => {
  it('is OFF by default (credits stay the default)', () => {
    expect(readSolConfig({}).enabled).toBe(false);
    expect(readSolConfig({ UOD_SOL_ENABLED: '1' }).enabled).toBe(false);
  });
  it('parses defaults (devnet, 5% fee, 0.01–1 SOL, refund on tie)', () => {
    const c = readSolConfig(base());
    if (!c.enabled) throw new Error('off');
    expect(c.cluster).toBe('devnet');
    expect(c.feeBps).toBe(500);
    expect(c.minBetLamports).toBe(10_000_000n);
    expect(c.maxBetLamports).toBe(1_000_000_000n);
    expect(c.tiePolicy).toBe('refund');
    expect(c.assets).toEqual(['BTC']);
    expect(c.roundMs).toBe(15 * 60_000); // 15Pits: 15-minute windows
    expect(c.betMs).toBe(10 * 60_000);
  });
  it('defaults to the keyless Coinbase source; PYTH_API_KEY only gates Hermes', () => {
    const c = readSolConfig(base());
    if (!c.enabled) throw new Error('off');
    expect(c.priceSource).toBe('coinbase');
    expect(c.pythApiKey).toBeNull();
    expect(c.priceMaxSpreadBps).toBe(50);
    expect(c.priceSampleMs).toBe(1_000);
    expect(() => readSolConfig({ ...base(), UOD_PRICE_SOURCE: 'hermes' })).toThrow(/PYTH_API_KEY/);
    const h = readSolConfig({ ...base(), UOD_PRICE_SOURCE: 'hermes', PYTH_API_KEY: 'k' });
    if (!h.enabled) throw new Error('off');
    expect(h.priceSource).toBe('hermes');
    expect(h.pythApiKey).toBe('k');
    expect(() => readSolConfig({ ...base(), UOD_PRICE_SOURCE: 'kraken' })).toThrow(/UOD_PRICE_SOURCE/);
    expect(() => readSolConfig({ ...base(), UOD_PRICE_MAX_SPREAD_BPS: '0' })).toThrow(/UOD_PRICE_MAX_SPREAD_BPS/);
  });
  it('rejects unsafe config', () => {
    expect(() => readSolConfig({ ...base(), UOD_TREASURY_ADDRESS: 'x'.repeat(88) })).toThrow(/PUBLIC key/);
    expect(() => readSolConfig({ ...base(), CHERRY_APP_ID_BTC: 'TODO_APP_ID_BTC' })).toThrow(/placeholder/);
    expect(() => readSolConfig({ ...base(), UOD_FEE_BPS: '2500' })).toThrow(/UOD_FEE_BPS/);
    expect(() => readSolConfig({ ...base(), UOD_MIN_BET_SOL: '2', UOD_MAX_BET_SOL: '1' })).toThrow();
    expect(() => readSolConfig({ ...base(), SOLANA_CLUSTER: 'mainnet-beta', SOLANA_RPC_URL: 'https://x' })).toThrow(/DATABASE_URL/);
    expect(() => readSolConfig({ ...base(), UOD_MIN_BET_SOL: '0.0000000001' })).toThrow();
  });
  it('rejects ambiguous audiences, malformed RPC URLs and unusable betting limits', () => {
    const env = base();
    expect(() => readSolConfig({ ...env, CHERRY_APP_ID_HUB: env.CHERRY_APP_ID_BTC })).toThrow(/distinct/);
    expect(() => readSolConfig({ ...env, SOLANA_RPC_URL: 'https://' })).toThrow(/SOLANA_RPC_URL/);
    expect(() => readSolConfig({ ...env, UOD_ROUND_POOL_CAP_SOL: '0.001' })).toThrow(/POOL_CAP/);
    expect(() => readSolConfig({ ...env, UOD_WINNER_NEVER_LOSES: 'treu' })).toThrow(/WINNER_NEVER_LOSES/);
    expect(() => readSolConfig({ ...env, UOD_LOCK_GUARD_SEC: '60', UOD_BET_MINUTES: '1' })).toThrow(/LOCK_GUARD/);
  });
  it('tier USD caps default to the Unverified $50/$50 and parse as cents', () => {
    const c = readSolConfig(base());
    if (!c.enabled) throw new Error('off');
    expect(c.tierUsdTxCapCents).toBe(5_000n);
    expect(c.tierUsdDailyCapCents).toBe(5_000n);
    const custom = readSolConfig({ ...base(), UOD_TIER_USD_TX_CAP: '12.34', UOD_TIER_USD_DAILY_CAP: '0' });
    if (!custom.enabled) throw new Error('off');
    expect(custom.tierUsdTxCapCents).toBe(1_234n);
    expect(custom.tierUsdDailyCapCents).toBe(0n); // 0 disables that cap (tier risen)
    expect(() => readSolConfig({ ...base(), UOD_TIER_USD_TX_CAP: 'fifty' })).toThrow(/UOD_TIER_USD_TX_CAP/);
    expect(() => readSolConfig({ ...base(), UOD_TIER_USD_DAILY_CAP: '1.234' })).toThrow(/UOD_TIER_USD_DAILY_CAP/);
  });
  it('Pyth key comes from env only', () => {
    expect(readPythServerKey({})).toBeUndefined();
    expect(readPythServerKey({ VITE_PYTH_API_KEY: ' a ' })).toBe('a');
    expect(readPythServerKey({ PYTH_API_KEY: 'b', VITE_PYTH_API_KEY: 'a' })).toBe('b');
  });
});

describe('stale-price breaker', () => {
  const gates: PriceGates = { maxStaleSec: 5, maxConfBps: 50, maxSpreadBps: 50 };
  const p = (o: object = {}) => ({ price: 9_000_000_000_000n, conf: 1_000_000n, expo: -8, publishTime: 100, ...o });
  it('accepts a fresh, tight print', () => expect(checkPrint(p(), 100, gates).ok).toBe(true));
  it('voids missing / stale / wide / non-positive', () => {
    expect(checkPrint(null, 100, gates)).toEqual({ ok: false, reason: 'missing' });
    expect(checkPrint(p({ publishTime: 106 }), 100, gates)).toEqual({ ok: false, reason: 'stale' });
    expect(checkPrint(p({ conf: 90_000_000_000n }), 100, gates)).toEqual({ ok: false, reason: 'wide_confidence' });
    expect(checkPrint(p({ price: 0n }), 100, gates)).toEqual({ ok: false, reason: 'non_positive' });
  });
  it('sampled (Coinbase) prints are gated on bid/ask spread, not conf', () => {
    const cb = (o: object = {}) => p({ conf: 0n, spreadBps: 3, tradeId: '1', sampledAtMs: 100_400, ...o });
    expect(checkPrint(cb(), 100, gates).ok).toBe(true);
    expect(checkPrint(cb({ spreadBps: 51 }), 100, gates)).toEqual({ ok: false, reason: 'wide_spread' });
    // A huge conf value is ignored for sampled prints — spread is the gate.
    expect(checkPrint(cb({ conf: 90_000_000_000n }), 100, gates).ok).toBe(true);
    // A sample taken long after its trade is stale even if the trade time fits.
    expect(checkPrint(cb({ sampledAtMs: 106_000 }), 100, gates)).toEqual({ ok: false, reason: 'stale' });
  });
});

describe('rounds', () => {
  it('aligns to the epoch and phases correctly', () => {
    const r = roundAt('BTC', 1_800_000_000_123, 1_800_000, 1_200_000);
    expect(r.startMs % 1_800_000).toBe(0);
    expect(phaseOf(r, r.startMs)).toBe('betting');
    expect(phaseOf(r, r.lockMs)).toBe('locked');
    expect(phaseOf(r, r.endMs)).toBe('settling');
    expect(roundFromId(r.roundId, 1_800_000, 1_200_000)).toEqual(r);
    expect(roundFromId('BTC:123', 1_800_000, 1_200_000)).toBeNull();
    expect(roundFromId('BTC:1800000000001', 1_800_000, 1_200_000)).toBeNull();
  });
  it('compares prices exactly across exponents', () => {
    expect(comparePrices({ price: 100n, expo: -2 }, { price: 1000n, expo: -3 })).toBe(0);
    expect(comparePrices({ price: 101n, expo: -2 }, { price: 1000n, expo: -3 })).toBe(1);
    expect(comparePrices({ price: 9_999n, expo: -4 }, { price: 1n, expo: 0 })).toBe(-1);
  });
});
