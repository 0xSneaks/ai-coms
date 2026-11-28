/**
 * Round schedule (pure). Per asset, rounds are aligned to the epoch:
 *   start = floor(t / roundMs) × roundMs
 *   bets accepted in [start, lockAt)        lockAt = start + betMs
 *   price to beat = Pyth price at lockAt     (SOL Rush reference design)
 *   settle price  = Pyth price at endAt      endAt  = start + roundMs
 * Up iff settle > lock, Down iff settle < lock, equal → tie (see tiePolicy).
 */
export type RoundTimes = { roundId: string; asset: string; startMs: number; lockMs: number; endMs: number };
export type Phase = 'betting' | 'locked' | 'settling';

export function roundAt(asset: string, nowMs: number, roundMs: number, betMs: number): RoundTimes {
  if (!(betMs > 0 && betMs < roundMs)) throw new Error('betMs must be in (0, roundMs)');
  const startMs = Math.floor(nowMs / roundMs) * roundMs;
  return { roundId: `${asset}:${startMs}`, asset, startMs, lockMs: startMs + betMs, endMs: startMs + roundMs };
}

export function roundFromId(roundId: string, roundMs: number, betMs: number): RoundTimes | null {
  const m = /^([A-Z]{2,6}):(\d{10,16})$/.exec(roundId);
  if (!m) return null;
  const startMs = Number(m[2]);
  if (startMs % roundMs !== 0) return null;
  return { roundId, asset: m[1]!, startMs, lockMs: startMs + betMs, endMs: startMs + roundMs };
}

export function phaseOf(r: RoundTimes, nowMs: number): Phase {
  if (nowMs < r.lockMs) return 'betting';
  if (nowMs < r.endMs) return 'locked';
  return 'settling';
}

/** Compare two Pyth prices that may carry different exponents, exactly. */
export function comparePrices(a: { price: bigint; expo: number }, b: { price: bigint; expo: number }): -1 | 0 | 1 {
  const e = Math.min(a.expo, b.expo);
  const av = a.price * 10n ** BigInt(a.expo - e);
  const bv = b.price * 10n ** BigInt(b.expo - e);
  return av < bv ? -1 : av > bv ? 1 : 0;
}
