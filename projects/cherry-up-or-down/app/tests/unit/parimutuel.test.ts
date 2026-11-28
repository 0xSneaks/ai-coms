import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { settlePool, indicativeMultiplierBps, type PoolBet, type SettleParams } from '../../server/sol/parimutuel';

const P: SettleParams = { feeBps: 500, tiePolicy: 'refund', minPlayers: 2, winnerNeverLoses: true };
const bet = (id: string, user: string, side: 'up' | 'down', l: bigint): PoolBet => ({ betId: id, userKey: user, side, lamports: l });
const sum = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);

describe('parimutuel settlement (integer lamports)', () => {
  it('matches the SOL Rush formula: bet × pool / winSide × 0.95', () => {
    const s = settlePool([bet('a', 'u1', 'up', 1_000_000_000n), bet('b', 'u2', 'down', 3_000_000_000n)], 'up', P);
    // pool 4 SOL, fee 0.2 SOL, winner gets 3.8 SOL
    expect(s.fee).toBe(200_000_000n);
    expect(s.results.find((r) => r.betId === 'a')).toEqual({ betId: 'a', kind: 'payout', lamports: 3_800_000_000n });
    expect(s.results.find((r) => r.betId === 'b')!.kind).toBe('lost');
    expect(s.dust).toBe(0n);
  });

  it('floors each payout and sends dust to the house; conservation holds', () => {
    const s = settlePool(
      [bet('a', 'u1', 'up', 10_000_001n), bet('b', 'u2', 'up', 10_000_003n), bet('c', 'u3', 'up', 7n), bet('d', 'u4', 'down', 33_333_333n)],
      'up',
      P,
    );
    const paid = sum(s.results.map((r) => r.lamports));
    expect(paid + s.houseTake).toBe(s.totalPool);
    expect(s.dust).toBeGreaterThanOrEqual(0n);
    expect(s.dust).toBeLessThan(3n);
  });

  it('fee rounding: floor(total × bps / 10000)', () => {
    const s = settlePool([bet('a', 'u1', 'up', 19n + 10_000_000n), bet('b', 'u2', 'down', 10_000_000n)], 'down', { ...P, feeBps: 333 });
    expect(s.fee).toBe(((20_000_019n) * 333n) / 10_000n);
  });

  it('winnerNeverLoses caps the fee at the losing pool', () => {
    const s = settlePool([bet('a', 'u1', 'up', 99_000_000_000n), bet('b', 'u2', 'down', 1_000_000n)], 'up', P);
    expect(s.fee).toBe(1_000_000n);
    expect(s.results[0]!.lamports).toBe(99_000_000_000n);
    const raw = settlePool([bet('a', 'u1', 'up', 99_000_000_000n), bet('b', 'u2', 'down', 1_000_000n)], 'up', { ...P, winnerNeverLoses: false });
    expect(raw.results[0]!.lamports).toBeLessThan(99_000_000_000n); // the reference design can pay a winner less than stake
  });

  it('refunds everyone on void, too few players, and one-sided pools', () => {
    const two = [bet('a', 'u1', 'up', 50_000_000n), bet('b', 'u2', 'up', 70_000_000n)];
    for (const [bets, outcome, reason] of [
      [two, 'void', 'void'],
      [[bet('a', 'u1', 'up', 5n), bet('b', 'u1', 'down', 5n)], 'up', 'too_few_players'],
      [two, 'down', 'no_winners'],
      [two, 'up', 'no_losers'],
    ] as const) {
      const s = settlePool([...bets], outcome, P);
      expect(s.reason).toBe(reason);
      expect(s.houseTake).toBe(0n);
      expect(s.results.every((r) => r.kind === 'refund')).toBe(true);
      expect(sum(s.results.map((r) => r.lamports))).toBe(s.totalPool);
    }
  });

  it('tie policy: refund (default) vs house (SOL Rush)', () => {
    const bets = [bet('a', 'u1', 'up', 10n), bet('b', 'u2', 'down', 20n)];
    expect(settlePool(bets, 'tie', P).reason).toBe('tie_refund');
    const h = settlePool(bets, 'tie', { ...P, tiePolicy: 'house' });
    expect(h.houseTake).toBe(30n);
    expect(h.results.every((r) => r.lamports === 0n)).toBe(true);
  });

  it('rejects bad input', () => {
    expect(() => settlePool([bet('a', 'u', 'up', 0n)], 'up', P)).toThrow();
    expect(() => settlePool([bet('a', 'u', 'up', 1n), bet('a', 'v', 'up', 1n)], 'up', P)).toThrow(/duplicate/);
    expect(() => settlePool([], 'up', { ...P, feeBps: 2_001 })).toThrow();
    expect(() => settlePool([], 'up', { ...P, minPlayers: 1 })).toThrow();
  });

  it('indicative multiplier', () => {
    expect(indicativeMultiplierBps(1_000n, 3_000n, 'up', 500, true)).toBe(38_000);
    expect(indicativeMultiplierBps(1_000n, 1n, 'up', 500, true)).toBe(10_000);
    expect(indicativeMultiplierBps(1_000n, 1n, 'up', 500, false)).toBe(9_510);
    expect(indicativeMultiplierBps(0n, 3_000n, 'up', 500, true)).toBeNull();
  });
});

describe('parimutuel properties', () => {
  const arbBets = fc
    .array(
      fc.record({
        user: fc.integer({ min: 0, max: 12 }),
        side: fc.constantFrom('up' as const, 'down' as const),
        lamports: fc.bigInt({ min: 1n, max: 500_000_000_000n }),
      }),
      { minLength: 0, maxLength: 40 },
    )
    .map((xs) => xs.map((x, i) => bet(`b${i}`, `u${x.user}`, x.side, x.lamports)));
  const arbParams = fc.record({
    feeBps: fc.integer({ min: 0, max: 2_000 }),
    tiePolicy: fc.constantFrom('refund' as const, 'house' as const),
    minPlayers: fc.integer({ min: 2, max: 4 }),
    winnerNeverLoses: fc.boolean(),
  });
  const arbOutcome = fc.constantFrom('up' as const, 'down' as const, 'tie' as const, 'void' as const);

  it('conservation: Σ payouts + Σ refunds + houseTake == totalPool; nothing negative', () => {
    fc.assert(
      fc.property(arbBets, arbOutcome, arbParams, (bets, o, p) => {
        const s = settlePool(bets, o, p);
        const out = sum(s.results.map((r) => r.lamports));
        return out + s.houseTake === s.totalPool && s.results.every((r) => r.lamports >= 0n) && s.houseTake >= 0n && s.results.length === bets.length;
      }),
      { numRuns: 3000 },
    );
  });

  it('house take never exceeds feeBps share + dust (< #winners), except a tie under house policy', () => {
    fc.assert(
      fc.property(arbBets, arbOutcome, arbParams, (bets, o, p) => {
        const s = settlePool(bets, o, p);
        if (s.reason === 'tie_house') return true;
        const winners = BigInt(s.results.filter((r) => r.kind === 'payout').length);
        return s.houseTake <= (s.totalPool * BigInt(p.feeBps)) / 10_000n + winners;
      }),
      { numRuns: 3000 },
    );
  });

  it('winnerNeverLoses ⇒ every winner gets ≥ stake; losers get 0', () => {
    fc.assert(
      fc.property(arbBets, fc.constantFrom('up' as const, 'down' as const), arbParams, (bets, o, p) => {
        const s = settlePool(bets, o, { ...p, winnerNeverLoses: true });
        const byId = new Map(bets.map((b) => [b.betId, b]));
        return s.results.every((r) => {
          const b = byId.get(r.betId)!;
          if (r.kind === 'payout') return r.lamports >= b.lamports;
          if (r.kind === 'refund') return r.lamports === b.lamports;
          return r.lamports === 0n && b.side !== o;
        });
      }),
      { numRuns: 3000 },
    );
  });

  it('payouts are monotone in stake (bigger stake on the winning side never gets less)', () => {
    fc.assert(
      fc.property(arbBets, fc.constantFrom('up' as const, 'down' as const), arbParams, (bets, o, p) => {
        const s = settlePool(bets, o, p);
        const pays = s.results.filter((r) => r.kind === 'payout').map((r) => ({ r, b: bets.find((x) => x.betId === r.betId)! }));
        for (const x of pays) for (const y of pays) if (x.b.lamports > y.b.lamports && x.r.lamports < y.r.lamports) return false;
        return true;
      }),
      { numRuns: 1500 },
    );
  });

  it('settlement is order-independent (replaying bets in another order gives the same per-bet result)', () => {
    fc.assert(
      fc.property(arbBets, arbOutcome, arbParams, (bets, o, p) => {
        const a = settlePool(bets, o, p);
        const b = settlePool([...bets].reverse(), o, p);
        const m = new Map(b.results.map((r) => [r.betId, r]));
        return a.houseTake === b.houseTake && a.results.every((r) => m.get(r.betId)!.lamports === r.lamports);
      }),
      { numRuns: 1500 },
    );
  });
});
