import { describe, it, expect } from 'vitest';
import { endgamePhase, parseCoinbaseTicker } from '../../src/engine';
import { poolPercents, shortWallet } from '../../src/sol/preview';

/**
 * Pair-screen pure helpers: ENDGAME phases (item 4), the
 * bet-buttons-are-the-pool-bar percents (item 5g), wallet truncation for
 * the social row (item 5f), and the client Coinbase ticker parser (item 3).
 */
describe('endgamePhase', () => {
  it('is calm outside the last 3 minutes and once the window is over', () => {
    expect(endgamePhase(900_000).phase).toBe('none');
    expect(endgamePhase(180_001).phase).toBe('none');
    expect(endgamePhase(0).phase).toBe('none');
    expect(endgamePhase(-5_000).phase).toBe('none');
  });
  it('escalates scale and quickens the pulse toward close', () => {
    expect(endgamePhase(180_000)).toMatchObject({ phase: 'closing', scale: 1.7, pulseSec: 1 });
    expect(endgamePhase(60_001).phase).toBe('closing');
    expect(endgamePhase(60_000)).toMatchObject({ phase: 'final', scale: 2.3, pulseSec: 0.5 });
    expect(endgamePhase(10_001).phase).toBe('final');
    expect(endgamePhase(10_000)).toMatchObject({ phase: 'last', scale: 3, pulseSec: 0.25 });
    expect(endgamePhase(1).phase).toBe('last');
  });
});

describe('poolPercents', () => {
  it('reads 50/50 on an empty pool', () => {
    expect(poolPercents(0n, 0n)).toEqual({ upPct: 50, downPct: 50 });
  });
  it('splits by real lamports and always sums to 100', () => {
    expect(poolPercents(39n, 61n)).toEqual({ upPct: 39, downPct: 61 });
    expect(poolPercents(1n, 2n)).toEqual({ upPct: 33, downPct: 67 });
    expect(poolPercents(500_000_000n, 0n)).toEqual({ upPct: 100, downPct: 0 });
  });
});

describe('shortWallet', () => {
  it('truncates long wallets, leaves short strings alone', () => {
    expect(shortWallet('7xKpQ9mZvN3rT8wYbH2sDfG4jK6lP1oA5cE9uX3fQa')).toBe('7xKp…3fQa');
    expect(shortWallet('abc')).toBe('abc');
  });
});

describe('parseCoinbaseTicker', () => {
  it('parses the price field and rejects junk', () => {
    expect(parseCoinbaseTicker({ price: '67234.12' })).toBe(67234.12);
    expect(parseCoinbaseTicker({ price: '0' })).toBeNull();
    expect(parseCoinbaseTicker({ price: 'abc' })).toBeNull();
    expect(parseCoinbaseTicker({})).toBeNull();
    expect(parseCoinbaseTicker(null)).toBeNull();
  });
});
