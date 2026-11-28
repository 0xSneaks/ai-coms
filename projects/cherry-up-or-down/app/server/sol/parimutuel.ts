/**
 * Parimutuel settlement in integer lamports (bigint). Pure; no I/O.
 *
 * Reference design (SOL Rush): payout = stake × totalPool / winningPool × (1 − fee).
 * Implemented exactly in integers:
 *
 *   fee          = floor(totalPool × feeBps / 10_000)            (house)
 *   fee          = min(fee, losingPool)  when winnerNeverLoses     (a winner never gets back < stake)
 *   distributable= totalPool − fee
 *   payout_i     = floor(stake_i × distributable / winningPool)
 *   dust         = distributable − Σ payout_i   (< #winners lamports) → house
 *
 * Invariant (property-tested): Σ payouts + Σ refunds + houseTake == totalPool,
 * every amount ≥ 0, and with winnerNeverLoses every winner's payout ≥ stake.
 *
 * Refund-everyone cases (no fee): outcome void (stale/missing price, cancelled
 * round), fewer than `minPlayers` distinct players, or a one-sided pool
 * (nobody on the winning side, or nobody on the losing side). Tie (close ==
 * lock) follows `tiePolicy`: 'refund' (default) or 'house' (SOL Rush).
 */
export type Side = 'up' | 'down';
export type Outcome = 'up' | 'down' | 'tie' | 'void';

export type PoolBet = { betId: string; userKey: string; side: Side; lamports: bigint };

export type SettleParams = {
  feeBps: number;
  tiePolicy: 'refund' | 'house';
  minPlayers: number;
  winnerNeverLoses: boolean;
};

export type BetResult = { betId: string; kind: 'payout' | 'refund' | 'lost'; lamports: bigint };

export type Settlement = {
  outcome: Outcome;
  reason:
    | 'settled'
    | 'void'
    | 'too_few_players'
    | 'no_winners'
    | 'no_losers'
    | 'tie_refund'
    | 'tie_house'
    | 'empty';
  totalPool: bigint;
  houseTake: bigint;
  fee: bigint;
  dust: bigint;
  results: BetResult[];
};

export function validateParams(p: SettleParams): void {
  if (!Number.isInteger(p.feeBps) || p.feeBps < 0 || p.feeBps > 2_000) throw new Error('feeBps must be an integer 0..2000');
  if (!Number.isInteger(p.minPlayers) || p.minPlayers < 2) throw new Error('minPlayers must be ≥ 2');
}

function refundAll(outcome: Outcome, reason: Settlement['reason'], bets: PoolBet[], total: bigint): Settlement {
  return {
    outcome,
    reason,
    totalPool: total,
    houseTake: 0n,
    fee: 0n,
    dust: 0n,
    results: bets.map((b) => ({ betId: b.betId, kind: 'refund', lamports: b.lamports })),
  };
}

export function settlePool(bets: PoolBet[], outcome: Outcome, p: SettleParams): Settlement {
  validateParams(p);
  const ids = new Set<string>();
  for (const b of bets) {
    if (typeof b.lamports !== 'bigint' || b.lamports <= 0n) throw new Error(`bet ${b.betId}: lamports must be a positive bigint`);
    if (b.side !== 'up' && b.side !== 'down') throw new Error(`bet ${b.betId}: bad side`);
    if (ids.has(b.betId)) throw new Error(`duplicate betId ${b.betId}`);
    ids.add(b.betId);
  }
  const total = bets.reduce((s, b) => s + b.lamports, 0n);
  if (bets.length === 0) return { outcome, reason: 'empty', totalPool: 0n, houseTake: 0n, fee: 0n, dust: 0n, results: [] };
  if (outcome === 'void') return refundAll(outcome, 'void', bets, total);
  const players = new Set(bets.map((b) => b.userKey));
  if (players.size < p.minPlayers) return refundAll(outcome, 'too_few_players', bets, total);
  if (outcome === 'tie') {
    if (p.tiePolicy === 'refund') return refundAll(outcome, 'tie_refund', bets, total);
    return {
      outcome,
      reason: 'tie_house',
      totalPool: total,
      houseTake: total,
      fee: total,
      dust: 0n,
      results: bets.map((b) => ({ betId: b.betId, kind: 'lost', lamports: 0n })),
    };
  }
  const winPool = bets.filter((b) => b.side === outcome).reduce((s, b) => s + b.lamports, 0n);
  const losePool = total - winPool;
  if (winPool === 0n) return refundAll(outcome, 'no_winners', bets, total);
  if (losePool === 0n) return refundAll(outcome, 'no_losers', bets, total);

  const fee = poolFee(total, losePool, p.feeBps, p.winnerNeverLoses);
  const distributable = total - fee;
  let paid = 0n;
  const results: BetResult[] = bets.map((b) => {
    if (b.side !== outcome) return { betId: b.betId, kind: 'lost', lamports: 0n };
    const amt = (b.lamports * distributable) / winPool;
    paid += amt;
    return { betId: b.betId, kind: 'payout', lamports: amt };
  });
  const dust = distributable - paid;
  return { outcome, reason: 'settled', totalPool: total, houseTake: fee + dust, fee, dust, results };
}

function poolFee(total: bigint, losingPool: bigint, feeBps: number, winnerNeverLoses: boolean): bigint {
  const fee = (total * BigInt(feeBps)) / 10_000n;
  return winnerNeverLoses && fee > losingPool ? losingPool : fee;
}

/** Indicative multiplier for the UI (not a promise): what 1 lamport on `side` returns if the pool closed now. */
export function indicativeMultiplierBps(upPool: bigint, downPool: bigint, side: Side, feeBps: number, winnerNeverLoses: boolean): number | null {
  const total = upPool + downPool;
  const win = side === 'up' ? upPool : downPool;
  if (win === 0n || total === win) return null;
  const distributable = total - poolFee(total, total - win, feeBps, winnerNeverLoses);
  return Number((distributable * 10_000n) / win);
}
