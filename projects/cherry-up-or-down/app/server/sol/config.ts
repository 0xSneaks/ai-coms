/**
 * SOL stake configuration — read from the HOST environment only. Nothing in
 * here is a secret except DATABASE_URL (and PYTH_API_KEY on the legacy
 * Hermes source), and none is ever committed. The treasury is a PUBLIC
 * address placeholder; its private key lives only with the separate payout
 * signer (see docs/PAYOUT-SIGNER.md).
 *
 * Feature flag: UOD_SOL_ENABLED must be exactly "true" or every SOL route
 * answers 404 and the app stays on play-credits (the default).
 */
import { isValidSolanaPublicKey } from './base58';
import { readPythServerKey } from './pyth';
import { ASSETS, type Asset } from '../../src/config/pairs';

export const LISTING_IDS = ['hub', ...ASSETS] as const;
export type ListingId = (typeof LISTING_IDS)[number];

export type SolConfig = {
  enabled: true;
  cluster: 'devnet' | 'mainnet-beta';
  rpcUrl: string;
  treasury: string;
  appIds: Partial<Record<ListingId, string>>;
  assets: Asset[];
  /** Settlement price source: Coinbase (default, keyless, sampled) or legacy Hermes. */
  priceSource: 'coinbase' | 'hermes';
  pythApiKey: string | null;
  databaseUrl: string | null;
  feeBps: number;
  tiePolicy: 'refund' | 'house';
  minPlayers: number;
  winnerNeverLoses: boolean;
  minBetLamports: bigint;
  maxBetLamports: bigint;
  dailyCapLamports: bigint;
  /**
   * Cherry Unverified-tier USD caps, in cents (addendum 3 delta 7): while the
   * listing tier is Unverified, a stake's USD value at the live SOL/USD print
   * must stay ≤ $50 per tx and ≤ $50 per wallet per day, on top of the SOL
   * caps (which remain the outer bound). 0 = clamp disabled (tier risen).
   */
  tierUsdTxCapCents: bigint;
  tierUsdDailyCapCents: bigint;
  roundPoolCapLamports: bigint;
  roundMs: number;
  betMs: number;
  intentTtlSec: number;
  lockGuardSec: number;
  priceMaxStaleSec: number;
  priceMaxConfBps: number;
  /** Coinbase prints: max bid/ask spread (bps) for a print to settle a round. */
  priceMaxSpreadBps: number;
  /** Coinbase sampler poll interval (ms). */
  priceSampleMs: number;
  settleGraceSec: number;
};

export type SolConfigResult = { enabled: false; reason: string } | SolConfig;

const LAMPORTS_PER_SOL = 1_000_000_000n;

function solToLamports(v: string): bigint {
  if (!/^\d+(\.\d{1,9})?$/.test(v)) throw new Error(`not a SOL amount: ${v}`);
  const [w, f = ''] = v.split('.');
  return BigInt(w!) * LAMPORTS_PER_SOL + BigInt((f + '000000000').slice(0, 9));
}

export function readSolConfig(env: Record<string, string | undefined>): SolConfigResult {
  if (env.UOD_SOL_ENABLED !== 'true') return { enabled: false, reason: 'UOD_SOL_ENABLED is not "true" (play-credits only)' };
  const problems: string[] = [];
  const s = (k: string) => (env[k] ?? '').trim() || undefined;
  const int = (k: string, d: number, lo: number, hi: number) => {
    const n = Number(s(k) ?? d);
    if (!Number.isInteger(n) || n < lo || n > hi) problems.push(`${k} must be an integer ${lo}..${hi}`);
    return n;
  };
  const sol = (k: string, d: string) => {
    try {
      return solToLamports(s(k) ?? d);
    } catch {
      problems.push(`${k} must be a SOL amount like 0.05`);
      return 0n;
    }
  };
  const usdCents = (k: string, d: string) => {
    const v = s(k) ?? d;
    if (!/^\d+(\.\d{1,2})?$/.test(v)) {
      problems.push(`${k} must be a USD amount like 50 or 12.34`);
      return 0n;
    }
    const [w, f = ''] = v.split('.');
    return BigInt(w!) * 100n + BigInt((f + '00').slice(0, 2));
  };

  const cluster = (s('SOLANA_CLUSTER') ?? 'devnet') as SolConfig['cluster'];
  if (cluster !== 'devnet' && cluster !== 'mainnet-beta') problems.push('SOLANA_CLUSTER must be devnet or mainnet-beta');
  const rpcUrl = s('SOLANA_RPC_URL') ?? (cluster === 'devnet' ? 'https://api.devnet.solana.com' : '');
  if (!URL.canParse(rpcUrl) || new URL(rpcUrl).protocol !== 'https:') {
    problems.push('SOLANA_RPC_URL must be an https URL');
  }
  const treasury = s('UOD_TREASURY_ADDRESS') ?? '';
  if (!isValidSolanaPublicKey(treasury)) problems.push('UOD_TREASURY_ADDRESS must be a base58 32-byte PUBLIC key (never a secret key)');

  const appIds: Partial<Record<ListingId, string>> = {};
  for (const l of LISTING_IDS) {
    const v = s(`CHERRY_APP_ID_${l.toUpperCase()}`);
    if (v) {
      if (v.startsWith('TODO_')) problems.push(`CHERRY_APP_ID_${l.toUpperCase()} is a placeholder`);
      appIds[l] = v;
    }
  }
  const ids = Object.values(appIds);
  if (ids.length === 0) problems.push('set at least one CHERRY_APP_ID_<LISTING> (e.g. CHERRY_APP_ID_BTC)');
  if (new Set(ids).size !== ids.length) problems.push('CHERRY_APP_ID_<LISTING> values must be distinct');

  const assetList = (s('UOD_SOL_ASSETS') ?? 'BTC').split(',').map((x) => x.trim().toUpperCase());
  const assets = assetList.filter((a): a is Asset => (ASSETS as readonly string[]).includes(a));
  if (assets.length !== assetList.length || assets.length === 0) problems.push('UOD_SOL_ASSETS must be a comma list of known pairs');

  const priceSource = (s('UOD_PRICE_SOURCE') ?? 'coinbase') as SolConfig['priceSource'];
  if (priceSource !== 'coinbase' && priceSource !== 'hermes') problems.push('UOD_PRICE_SOURCE must be coinbase or hermes');
  const pythApiKey = readPythServerKey(env) ?? null;
  if (priceSource === 'hermes' && !pythApiKey) problems.push('PYTH_API_KEY is required when UOD_PRICE_SOURCE=hermes');
  const databaseUrl = s('DATABASE_URL') ?? null;
  if (cluster === 'mainnet-beta' && !databaseUrl) problems.push('DATABASE_URL is required on mainnet');

  const tiePolicy = (s('UOD_TIE_POLICY') ?? 'refund') as SolConfig['tiePolicy'];
  if (tiePolicy !== 'refund' && tiePolicy !== 'house') problems.push('UOD_TIE_POLICY must be refund or house');

  const winnerNeverLoses = s('UOD_WINNER_NEVER_LOSES') ?? 'true';
  if (winnerNeverLoses !== 'true' && winnerNeverLoses !== 'false') {
    problems.push('UOD_WINNER_NEVER_LOSES must be true or false');
  }

  const cfg: SolConfig = {
    enabled: true,
    cluster,
    rpcUrl,
    treasury,
    appIds,
    assets,
    priceSource,
    pythApiKey,
    databaseUrl,
    feeBps: int('UOD_FEE_BPS', 500, 0, 2_000),
    tiePolicy,
    minPlayers: int('UOD_MIN_PLAYERS', 2, 2, 1000),
    winnerNeverLoses: winnerNeverLoses === 'true',
    minBetLamports: sol('UOD_MIN_BET_SOL', '0.01'),
    maxBetLamports: sol('UOD_MAX_BET_SOL', '1'),
    dailyCapLamports: sol('UOD_DAILY_CAP_SOL', '5'),
    tierUsdTxCapCents: usdCents('UOD_TIER_USD_TX_CAP', '50'),
    tierUsdDailyCapCents: usdCents('UOD_TIER_USD_DAILY_CAP', '50'),
    roundPoolCapLamports: sol('UOD_ROUND_POOL_CAP_SOL', '250'),
    roundMs: int('UOD_ROUND_MINUTES', 15, 5, 240) * 60_000,
    betMs: int('UOD_BET_MINUTES', 10, 1, 239) * 60_000,
    intentTtlSec: int('UOD_INTENT_TTL_SEC', 90, 30, 600),
    lockGuardSec: int('UOD_LOCK_GUARD_SEC', 15, 5, 120),
    priceMaxStaleSec: int('UOD_PRICE_MAX_STALE_SEC', 5, 1, 60),
    priceMaxConfBps: int('UOD_PRICE_MAX_CONF_BPS', 50, 1, 1_000),
    priceMaxSpreadBps: int('UOD_PRICE_MAX_SPREAD_BPS', 50, 1, 1_000),
    priceSampleMs: int('UOD_PRICE_SAMPLE_MS', 1_000, 100, 60_000),
    settleGraceSec: int('UOD_SETTLE_GRACE_SEC', 60, 10, 900),
  };
  if (cfg.lockGuardSec * 1000 >= cfg.betMs) problems.push('UOD_LOCK_GUARD_SEC must be shorter than the betting window');
  if (cfg.roundPoolCapLamports < cfg.minBetLamports || cfg.roundPoolCapLamports > BigInt(Number.MAX_SAFE_INTEGER)) {
    problems.push('UOD_ROUND_POOL_CAP_SOL must cover a minimum stake and fit in safe-integer lamports');
  }
  if (cfg.maxBetLamports > BigInt(Number.MAX_SAFE_INTEGER)) problems.push('UOD_MAX_BET_SOL must fit in safe-integer lamports');
  if (cfg.betMs >= cfg.roundMs) problems.push('UOD_BET_MINUTES must be < UOD_ROUND_MINUTES');
  if (cfg.minBetLamports <= 0n || cfg.minBetLamports > cfg.maxBetLamports) problems.push('need 0 < UOD_MIN_BET_SOL ≤ UOD_MAX_BET_SOL');
  if (cfg.maxBetLamports > cfg.dailyCapLamports) problems.push('UOD_MAX_BET_SOL must be ≤ UOD_DAILY_CAP_SOL');
  if (problems.length) throw new Error(`SOL stake config invalid:\n - ${problems.join('\n - ')}`);
  return cfg;
}
