import { CURRENT_LISTING } from '../config/apps';
import { getLaunchToken } from '../cherry';

const BASE = ((import.meta as ImportMeta & { env?: Record<string, string> }).env?.VITE_SOL_API_BASE ?? '').replace(/\/$/, '');

export class SolApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

async function req<T>(path: string, body?: unknown): Promise<T> {
  // VITE_SOL_DEV_TOKEN only exists in local dev builds against server/sol/dev.ts (fake chain, no funds).
  const launchToken = getLaunchToken() ?? (import.meta.env.DEV ? (import.meta.env.VITE_SOL_DEV_TOKEN as string | undefined) ?? null : null);
  const headers: Record<string, string> = { 'x-uod-listing': CURRENT_LISTING };
  if (launchToken) headers.authorization = `Bearer ${launchToken}`;
  if (body) headers['content-type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.status === 202) throw new SolApiError(202, 'pending', String(json.message ?? 'pending'));
  if (!res.ok) throw new SolApiError(res.status, String(json.error ?? 'error'), String(json.message ?? `HTTP ${res.status}`));
  return json as T;
}

export type SolPublicConfig = {
  cluster: 'devnet' | 'mainnet-beta';
  treasury: string;
  assets: string[];
  feeBps: number;
  tiePolicy: 'refund' | 'house';
  minPlayers: number;
  winnerNeverLoses: boolean;
  minBetLamports: string;
  maxBetLamports: string;
  dailyCapLamports: string;
  /** Unverified-tier USD caps in cents, as decimal strings ("0" = disabled). */
  tierUsdTxCapCents: string;
  tierUsdDailyCapCents: string;
  roundMs: number;
  betMs: number;
  lockGuardSec: number;
};
export type RoundSide = {
  roundId: string;
  startMs: number;
  lockMs: number;
  endMs: number;
  phase: string;
  upLamports: string;
  downLamports: string;
  players: number;
  upMultBps: number | null;
  downMultBps: number | null;
  lockPrice: { price: string; expo: number } | null;
  settlePrice: { price: string; expo: number } | null;
  outcome: string | null;
  reason: string | null;
  mine: { betId: string; side: 'up' | 'down'; lamports: string } | null;
  /** Real bets in this round, newest first — floated over the pair chart. */
  recentStakes: Array<{ side: 'up' | 'down'; lamports: string; wallet: string; atMs: number }>;
};
export type RoundView = { asset: string; nowMs: number; current: RoundSide; previous: RoundSide };
export type Intent = { intentId: string; roundId: string; lamports: string; transaction: string; label: string; expiresMs: number; treasury: string; memo: string };
export type Confirm = { status: 'accepted' | 'refund_queued' | 'failed'; reason?: string; lamports?: string };
export type History = {
  wallet: string;
  bets: Array<{ id: string; round_id: string; side: string; lamports: string; signature: string; status: string; outcome: string | null; reason: string | null }>;
  jobs: Array<{ id: string; kind: string; reason: string; intent_id: string; lamports: string; status: string; signature: string | null }>;
};

export const solApi = {
  config: () => req<SolPublicConfig>('/api/sol/config'),
  round: (asset: string) => req<RoundView>(`/api/sol/round?asset=${encodeURIComponent(asset)}`),
  me: () => req<History>('/api/sol/me'),
  intent: (asset: string, side: 'up' | 'down', lamports: bigint) => req<Intent>('/api/sol/intent', { asset, side, lamports: lamports.toString() }),
  confirm: (intentId: string, signature: string) => req<Confirm>('/api/sol/confirm', { intentId, signature }),
};
