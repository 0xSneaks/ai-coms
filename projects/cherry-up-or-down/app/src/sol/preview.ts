/**
 * Client-side payout PREVIEW — mirrors server/sol/parimutuel.ts exactly
 * (bigint lamports, same fee/floor/winnerNeverLoses rules) so the number in
 * the confirm sheet is what settlement would pay if the pool closed now.
 * It is an estimate: later stakes change the pool until lock.
 */
export type PreviewInput = {
  stake: bigint;
  side: 'up' | 'down';
  upPool: bigint;
  downPool: bigint;
  feeBps: number;
  winnerNeverLoses: boolean;
};

/** Payout if `side` wins and nobody else joins; null = would be refunded (one-sided pool). */
export function previewPayout(p: PreviewInput): bigint | null {
  const up = p.upPool + (p.side === 'up' ? p.stake : 0n);
  const down = p.downPool + (p.side === 'down' ? p.stake : 0n);
  const total = up + down;
  const win = p.side === 'up' ? up : down;
  const lose = total - win;
  if (lose === 0n || win === 0n) return null;
  let fee = (total * BigInt(p.feeBps)) / 10_000n;
  if (p.winnerNeverLoses && fee > lose) fee = lose;
  return (p.stake * (total - fee)) / win;
}

export function fmtSol(lamports: bigint | string | number, max = 4): string {
  const v = Number(BigInt(lamports)) / 1e9;
  return `${v.toLocaleString('en-US', { maximumFractionDigits: max })} SOL`;
}

export function solToLamports(v: string): bigint | null {
  if (!/^\d+(\.\d{1,9})?$/.test(v.trim())) return null;
  const [w, f = ''] = v.trim().split('.');
  return BigInt(w!) * 1_000_000_000n + BigInt((f + '000000000').slice(0, 9));
}
