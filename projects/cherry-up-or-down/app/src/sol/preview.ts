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

/**
 * Pool share for the bet-buttons-are-the-pool-bar spec: integer percents
 * that always sum to 100. An empty pool reads 50/50 (no side has an edge).
 */
export function poolPercents(upLamports: bigint, downLamports: bigint): { upPct: number; downPct: number } {
  const total = upLamports + downLamports;
  if (total <= 0n) return { upPct: 50, downPct: 50 };
  const upPct = Number((upLamports * 100n) / total);
  return { upPct, downPct: 100 - upPct };
}

/** Truncated wallet for display when no Cherry profile handle is available. */
export function shortWallet(wallet: string): string {
  return wallet.length > 10 ? `${wallet.slice(0, 4)}…${wallet.slice(-4)}` : wallet;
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
