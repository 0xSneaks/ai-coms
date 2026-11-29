/**
 * SOL stake service: intent → server-built transfer → Cherry wallet signs →
 * on-chain verification → pool entry → price settlement → payout/refund jobs.
 * Settlement prices come from the configured PriceSource — Coinbase
 * Exchange by default (sampled + stored server-side, see coinbase.ts).
 *
 * The deposit half is Cherry Royale's purchase rail (createPurchaseIntent /
 * confirmPurchase) adapted from "credit a pack" to "enter a pool":
 *   - server builds the exact transaction (Royale buildPurchaseTransaction)
 *   - signature unique across everything we have ever recorded (replay-proof)
 *   - fail-closed verification against the FINALIZED transaction
 *   - acceptance is one DB transaction guarded by a status flip + row lock,
 *     with caps re-checked inside it (Royale's DeepSeek-review fix)
 *   - a failure never stamps the signature on the intent (Royale lesson)
 * New for Up or Down (Royale has no cash-out): a payment that provably came
 * from the player's wallet for one of our intents but cannot enter a pool
 * (late, over/under-paid, second bet, cap, round already closed) is never
 * kept — it becomes a refund job keyed by its signature (one refund per
 * deposit, enforced by a UNIQUE column).
 *
 * This service holds NO private key and sends NO transaction. Payout and
 * refund jobs are executed by the separate signer (docs/PAYOUT-SIGNER.md),
 * which asks `preparePayout` for the unsigned transaction and reports the
 * signature to `confirmPayout`, where it is verified on-chain.
 */
import { randomUUID } from 'node:crypto';
import { PAIRS, type Asset } from '../../src/config/pairs';
import type { SolConfig, ListingId } from './config';
import { big, type Database, type Queryable } from './db';
import { settlePool, indicativeMultiplierBps, type Outcome, type PoolBet, type Side } from './parimutuel';
import { checkPrint, type PriceSource, type PythPrint } from './pyth';
import { comparePrices, phaseOf, roundAt, type RoundTimes } from './rounds';
import {
  appReferenceKey,
  buildTransferTransaction,
  checkReceivedTransfer,
  checkTransfer,
  intentReferenceKey,
  isSignatureShape,
  type ParsedTransaction,
  type SolanaRpc,
} from './solana';
import { isValidSolanaPublicKey } from './base58';

export class SolError extends Error {
  constructor(
    readonly code: 'bad_request' | 'forbidden' | 'not_found' | 'conflict' | 'pending' | 'unavailable',
    message: string,
  ) {
    super(message);
    this.name = 'SolError';
  }
}

export type SolUser = { userKey: string; wallet: string };
export type Deps = { rpc: SolanaRpc; prices: PriceSource; now: () => number; uuid?: () => string };

const PAYOUT_REPREPARE_MS = 120_000;
const HERMES_RETRY_WINDOW_MS = 10 * 60_000;
/** Sweep page size — a page size only, NOT a cap: the sweep loops all pages. */
const SWEEP_PAGE = 200;
const SWEEP_SCOPE_PENDING = 'pending';
const SWEEP_SCOPE_RECOVERY = 'recovery';

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

type IntentRow = {
  id: string;
  user_key: string;
  wallet: string;
  listing: string;
  app_id: string;
  round_id: string;
  side: Side;
  lamports: unknown;
  reference: string;
  memo: string;
  status: 'created' | 'accepted' | 'refund_queued' | 'failed' | 'expired';
  signature: string | null;
  created_ms: unknown;
  expires_ms: unknown;
};

export type ConfirmResult =
  | { status: 'accepted'; intentId: string; roundId: string; lamports: string; replayed: boolean }
  | { status: 'refund_queued'; intentId: string; reason: string; lamports: string }
  | { status: 'failed'; intentId: string; reason: string };

export class SolGame {
  private readonly uuid: () => string;
  constructor(
    private readonly db: Database,
    readonly cfg: SolConfig,
    private readonly deps: Deps,
  ) {
    this.uuid = deps.uuid ?? randomUUID;
  }

  // ------------------------------------------------------------ helpers

  appIdFor(listing: ListingId): string {
    const id = this.cfg.appIds[listing];
    if (!id) throw new SolError('not_found', 'this listing is not configured for SOL stakes');
    return id;
  }

  private assertAsset(asset: string): Asset {
    if (!(this.cfg.assets as string[]).includes(asset)) throw new SolError('not_found', 'pair not open for SOL stakes');
    return asset as Asset;
  }

  private round(asset: string, now: number): RoundTimes {
    return roundAt(asset, now, this.cfg.roundMs, this.cfg.betMs);
  }

  private async ensureRound(q: Queryable, r: RoundTimes): Promise<void> {
    await q.query(
      `INSERT INTO uod_rounds (round_id, asset, start_ms, lock_ms, end_ms) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (round_id) DO NOTHING`,
      [r.roundId, r.asset, r.startMs, r.lockMs, r.endMs],
    );
  }

  private async signatureKnown(q: Queryable, sig: string, exceptIntent?: string): Promise<boolean> {
    const r = await q.query<{ n: unknown }>(
      `SELECT ((SELECT count(*) FROM uod_intents WHERE signature = $1 AND id <> $2)
             + (SELECT count(*) FROM uod_payout_jobs WHERE signature = $1 OR source_signature = $1)) AS n`,
      [sig, exceptIntent ?? ''],
    );
    return big(r.rows[0]!.n) > 0n;
  }

  // ------------------------------------------------------------ tier USD clamp

  /** True while either Unverified-tier USD cap is active (0 disables a cap). */
  private get tierClampOn(): boolean {
    return this.cfg.tierUsdTxCapCents > 0n || this.cfg.tierUsdDailyCapCents > 0n;
  }

  /** Latest SOL/USD print from the configured source (the valuation print). */
  private async solUsdPrint(): Promise<PythPrint | null> {
    const feed = this.deps.prices.feedFor('SOL');
    const latest = await this.deps.prices.latest([feed]).catch(() => ({}) as Record<string, PythPrint>);
    const print = latest[feed];
    return print && print.price > 0n ? print : null;
  }

  /**
   * USD value of a lamport amount at a print, in cents (exact bigint math,
   * floored — the clamp never overstates a stake's value).
   */
  static usdCents(lamports: bigint, print: PythPrint): bigint {
    const num = lamports * print.price * 100n;
    if (print.expo >= 0) return (num * 10n ** BigInt(print.expo)) / 1_000_000_000n;
    return num / (1_000_000_000n * 10n ** BigInt(-print.expo));
  }

  private async userDayTotal(q: Queryable, userKey: string, day: string, nowMs: number): Promise<bigint> {
    // Accepted stakes today + live (unexpired) intents, so parallel intents cannot overrun the cap.
    const r = await q.query<{ s: unknown }>(
      `SELECT (COALESCE((SELECT sum(lamports) FROM uod_bets WHERE user_key = $1 AND utc_day = $2), 0)
             + COALESCE((SELECT sum(lamports) FROM uod_intents WHERE user_key = $1 AND status = 'created' AND expires_ms > $3), 0)) AS s`,
      [userKey, day, nowMs],
    );
    return big(r.rows[0]!.s);
  }

  // ------------------------------------------------------------ read API

  publicConfig() {
    return {
      cluster: this.cfg.cluster,
      treasury: this.cfg.treasury,
      priceSource: this.cfg.priceSource,
      assets: this.cfg.assets,
      feeBps: this.cfg.feeBps,
      tiePolicy: this.cfg.tiePolicy,
      minPlayers: this.cfg.minPlayers,
      winnerNeverLoses: this.cfg.winnerNeverLoses,
      minBetLamports: this.cfg.minBetLamports.toString(),
      maxBetLamports: this.cfg.maxBetLamports.toString(),
      dailyCapLamports: this.cfg.dailyCapLamports.toString(),
      tierUsdTxCapCents: this.cfg.tierUsdTxCapCents.toString(),
      tierUsdDailyCapCents: this.cfg.tierUsdDailyCapCents.toString(),
      roundMs: this.cfg.roundMs,
      betMs: this.cfg.betMs,
      lockGuardSec: this.cfg.lockGuardSec,
    };
  }

  async roundView(asset: string, userKey: string | null) {
    const a = this.assertAsset(asset);
    const now = this.deps.now();
    const cur = this.round(a, now);
    const prev = this.round(a, cur.startMs - 1);
    const pools = async (r: RoundTimes) => {
      const rows = await this.db.query<{ side: Side; s: unknown; n: unknown }>(
        `SELECT side, sum(lamports) AS s, count(*) AS n FROM uod_bets WHERE round_id = $1 GROUP BY side`,
        [r.roundId],
      );
      let up = 0n, down = 0n, players = 0;
      for (const x of rows.rows) {
        if (x.side === 'up') up = big(x.s);
        else down = big(x.s);
        players += Number(big(x.n));
      }
      const meta = await this.db.query<Record<string, unknown>>(`SELECT * FROM uod_rounds WHERE round_id = $1`, [r.roundId]);
      const m = meta.rows[0];
      let mine: unknown = null;
      if (userKey) {
        const b = await this.db.query<{ id: string; side: Side; lamports: unknown }>(
          `SELECT id, side, lamports FROM uod_bets WHERE round_id = $1 AND user_key = $2`,
          [r.roundId, userKey],
        );
        if (b.rows[0]) mine = { betId: b.rows[0].id, side: b.rows[0].side, lamports: big(b.rows[0].lamports).toString() };
      }
      // Recent stakes in this round, newest first — the pair screen floats
      // these over the chart. Real bets only; the client truncates the
      // wallet for display (no profile names are stored server-side).
      const recent = await this.db.query<{ side: Side; lamports: unknown; wallet: string; block_time: unknown }>(
        `SELECT side, lamports, wallet, block_time FROM uod_bets WHERE round_id = $1 ORDER BY block_time DESC, id DESC LIMIT 8`,
        [r.roundId],
      );
      const recentStakes = recent.rows.map((b) => ({
        side: b.side,
        lamports: big(b.lamports).toString(),
        wallet: b.wallet,
        atMs: Number(big(b.block_time)) * 1000,
      }));
      return {
        roundId: r.roundId,
        startMs: r.startMs,
        lockMs: r.lockMs,
        endMs: r.endMs,
        phase: m && m.status !== 'open' ? (m.status as string) : phaseOf(r, now),
        upLamports: up.toString(),
        downLamports: down.toString(),
        players,
        upMultBps: indicativeMultiplierBps(up, down, 'up', this.cfg.feeBps, this.cfg.winnerNeverLoses),
        downMultBps: indicativeMultiplierBps(up, down, 'down', this.cfg.feeBps, this.cfg.winnerNeverLoses),
        lockPrice: m?.lock_price ? { price: m.lock_price, expo: m.lock_expo } : null,
        settlePrice: m?.settle_price ? { price: m.settle_price, expo: m.settle_expo } : null,
        outcome: (m?.outcome as string) ?? null,
        reason: (m?.reason as string) ?? null,
        mine,
        recentStakes,
      };
    };
    return { asset: a, nowMs: now, current: await pools(cur), previous: await pools(prev) };
  }

  async history(userKey: string) {
    const bets = await this.db.query<Record<string, unknown>>(
      `SELECT b.id, b.round_id, b.side, b.lamports, b.signature, r.status, r.outcome, r.reason
         FROM uod_bets b JOIN uod_rounds r USING (round_id)
        WHERE b.user_key = $1 ORDER BY b.block_time DESC LIMIT 50`,
      [userKey],
    );
    const jobs = await this.db.query<Record<string, unknown>>(
      `SELECT id, kind, reason, intent_id, lamports, status, signature FROM uod_payout_jobs
        WHERE user_key = $1 ORDER BY created_ms DESC LIMIT 50`,
      [userKey],
    );
    const s = (v: unknown) => (typeof v === 'bigint' ? v.toString() : String(v));
    return {
      bets: bets.rows.map((b) => ({ ...b, lamports: s(big(b.lamports)) })),
      jobs: jobs.rows.map((j) => ({ ...j, lamports: s(big(j.lamports)) })),
    };
  }

  // ------------------------------------------------------------ intent

  async createIntent(user: SolUser, listing: ListingId, asset: string, side: string, lamportsRaw: unknown) {
    const appId = this.appIdFor(listing);
    if (listing !== 'hub' && listing !== asset) throw new SolError('bad_request', 'this listing only offers its own pair');
    const a = this.assertAsset(asset);
    if (side !== 'up' && side !== 'down') throw new SolError('bad_request', 'side must be up or down');
    if (typeof lamportsRaw !== 'string' || !/^\d{1,19}$/.test(lamportsRaw)) throw new SolError('bad_request', 'lamports must be a decimal string');
    const lamports = BigInt(lamportsRaw);
    if (lamports < this.cfg.minBetLamports) throw new SolError('bad_request', 'below the minimum stake');
    if (lamports > this.cfg.maxBetLamports) throw new SolError('bad_request', 'above the maximum stake');
    if (!isValidSolanaPublicKey(user.wallet)) throw new SolError('forbidden', 'no valid Cherry wallet on this session');
    if (user.wallet === this.cfg.treasury) throw new SolError('forbidden', 'treasury cannot play');

    // Unverified-tier USD clamp (addendum 3 delta 7): value the stake at the
    // live SOL/USD print. Fail closed when no print exists — a stake whose
    // tier compliance cannot be verified is not accepted.
    const usd = (cents: bigint) => `$${(Number(cents) / 100).toFixed(2)}`;
    let tierPrint: PythPrint | null = null;
    if (this.tierClampOn) {
      tierPrint = await this.solUsdPrint();
      if (!tierPrint) throw new SolError('unavailable', 'SOL/USD price unavailable — the tier cap cannot be verified; try again');
      const txCap = this.cfg.tierUsdTxCapCents;
      if (txCap > 0n && SolGame.usdCents(lamports, tierPrint) > txCap) {
        throw new SolError('forbidden', `stake is worth about ${usd(SolGame.usdCents(lamports, tierPrint))} — above this app's ${usd(txCap)} per-transaction tier limit; pick a smaller stake`);
      }
    }

    const now = this.deps.now();
    const r = this.round(a, now);
    if (r.lockMs - now < this.cfg.lockGuardSec * 1000) throw new SolError('conflict', 'betting for this round has closed');

    let blockhash: { blockhash: string; lastValidBlockHeight: number };
    try {
      blockhash = await this.deps.rpc.getLatestBlockhash();
    } catch {
      throw new SolError('unavailable', 'could not reach the Solana network; try again');
    }

    const id = this.uuid();
    const reference = intentReferenceKey(id);
    const memo = `uod:stake:${id}`;
    const expiresMs = Math.min(now + this.cfg.intentTtlSec * 1000, r.lockMs);

    await this.db.tx(async (q) => {
      await this.ensureRound(q, r);
      const round = await q.query<{ status: string }>(
        `SELECT status FROM uod_rounds WHERE round_id = $1 FOR UPDATE`, [r.roundId],
      );
      if (round.rows[0]?.status !== 'open' || r.lockMs - this.deps.now() < this.cfg.lockGuardSec * 1000) {
        throw new SolError('conflict', 'betting for this round has closed');
      }
      const dup = await q.query<{ n: unknown }>(
        `SELECT ((SELECT count(*) FROM uod_bets WHERE round_id = $1 AND user_key = $2)
               + (SELECT count(*) FROM uod_intents WHERE round_id = $1 AND user_key = $2 AND status = 'created' AND expires_ms > $3)) AS n`,
        [r.roundId, user.userKey, now],
      );
      if (big(dup.rows[0]!.n) > 0n) throw new SolError('conflict', 'one stake per round');
      const day = await this.userDayTotal(q, user.userKey, utcDay(now), now);
      if (day + lamports > this.cfg.dailyCapLamports) throw new SolError('forbidden', 'daily stake limit reached; try again tomorrow (UTC)');
      if (tierPrint && this.cfg.tierUsdDailyCapCents > 0n && SolGame.usdCents(day + lamports, tierPrint) > this.cfg.tierUsdDailyCapCents) {
        throw new SolError('forbidden', `daily tier limit reached (${usd(this.cfg.tierUsdDailyCapCents)} per wallet per day on this listing's tier); try again tomorrow (UTC)`);
      }
      const pool = await q.query<{ s: unknown }>(`SELECT COALESCE(sum(lamports),0) AS s FROM uod_bets WHERE round_id = $1`, [r.roundId]);
      if (big(pool.rows[0]!.s) + lamports > this.cfg.roundPoolCapLamports) throw new SolError('forbidden', 'this round is full');
      await q.query(
        `INSERT INTO uod_intents (id, user_key, wallet, listing, app_id, round_id, side, lamports, reference, memo, created_ms, expires_ms)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [id, user.userKey, user.wallet, listing, appId, r.roundId, side, lamports.toString(), reference, memo, now, expiresMs],
      );
    });

    const txBase64 = buildTransferTransaction({
      from: user.wallet,
      to: this.cfg.treasury,
      references: [reference, appReferenceKey(appId)],
      lamports,
      blockhash: blockhash.blockhash,
      memo,
    });
    const sol = Number(lamports) / 1e9;
    return {
      intentId: id,
      roundId: r.roundId,
      asset: a,
      side,
      lamports: lamports.toString(),
      treasury: this.cfg.treasury,
      memo,
      expiresMs,
      lastValidBlockHeight: blockhash.lastValidBlockHeight,
      transaction: txBase64,
      label: `Stake ${sol} SOL on ${PAIRS[a].symbol} ${side === 'up' ? 'Up' : 'Down'}`.slice(0, 80),
    };
  }

  // ------------------------------------------------------------ confirm

  private async loadIntent(q: Queryable, id: string): Promise<IntentRow | null> {
    const r = await q.query<IntentRow>(`SELECT * FROM uod_intents WHERE id = $1`, [id]);
    return r.rows[0] ?? null;
  }

  /** Client-reported signature. Ownership + shape checked, then the shared payment path. */
  async confirmIntent(user: SolUser, intentId: unknown, signature: unknown): Promise<ConfirmResult> {
    if (typeof intentId !== 'string' || !/^[0-9a-f-]{36}$/.test(intentId)) throw new SolError('not_found', 'stake not found');
    if (!isSignatureShape(signature)) throw new SolError('bad_request', 'invalid transaction signature');
    const intent = await this.loadIntent(this.db, intentId);
    if (!intent || intent.user_key !== user.userKey) throw new SolError('not_found', 'stake not found');
    return this.processPayment(intent, signature);
  }

  /**
   * Shared by confirm and the reconciliation sweep. Idempotent: re-running
   * with the same (intent, signature) returns the same answer and moves no
   * value twice.
   */
  async processPayment(intent: IntentRow, signature: string): Promise<ConfirmResult> {
    const lam = big(intent.lamports);
    if (intent.status === 'accepted' && intent.signature === signature) {
      return { status: 'accepted', intentId: intent.id, roundId: intent.round_id, lamports: lam.toString(), replayed: true };
    }
    const existingRefund = await this.db.query<{ reason: string; lamports: unknown }>(
      `SELECT reason, lamports FROM uod_payout_jobs WHERE source_signature = $1 AND intent_id = $2`,
      [signature, intent.id],
    );
    if (existingRefund.rows[0]) {
      return { status: 'refund_queued', intentId: intent.id, reason: existingRefund.rows[0].reason.replace(/^deposit_/, ''), lamports: big(existingRefund.rows[0].lamports).toString() };
    }
    if (await this.signatureKnown(this.db, signature, intent.id)) {
      throw new SolError('conflict', 'this transaction signature was already used');
    }

    let status;
    try {
      status = await this.deps.rpc.getSignatureStatus(signature);
    } catch {
      throw new SolError('unavailable', 'could not reach the Solana network; try again');
    }
    if (!status) throw new SolError('pending', 'payment not found yet; retry shortly');
    if (status.err !== null && status.err !== undefined) return this.failedPayment(intent, 'transaction_error');
    if (status.confirmationStatus !== 'finalized') throw new SolError('pending', 'payment is not finalized yet; retry shortly');

    let tx: ParsedTransaction | null;
    try {
      tx = await this.deps.rpc.getTransaction(signature, 'finalized');
    } catch {
      throw new SolError('unavailable', 'could not reach the Solana network; try again');
    }
    if (tx && tx.slot !== status.slot) throw new SolError('pending', 'Solana transaction slot is inconsistent; retry shortly');
    const transfer = {
      from: intent.wallet,
      to: this.cfg.treasury,
      references: [intent.reference, appReferenceKey(intent.app_id)],
      memo: intent.memo,
    };
    const check = checkTransfer(tx, {
      ...transfer,
      lamports: lam,
      notBefore: Math.floor(Number(big(intent.created_ms)) / 1000) - 30,
      notAfter: Math.floor(Number(big(intent.expires_ms)) / 1000),
    });
    if (!check.ok) {
      if (check.retryable) throw new SolError('pending', `payment not verifiable yet (${check.reason}); retry shortly`);
      const received = checkReceivedTransfer(tx, transfer);
      // Dust and deposits without a matching transfer proof need manual reconciliation.
      if (received.ok && received.paidLamports >= this.cfg.minBetLamports) {
        return this.queueDepositRefund(intent, signature, received.paidLamports, check.reason);
      }
      return this.failedPayment(intent, check.reason);
    }
    if (intent.status !== 'created' && intent.status !== 'expired') {
      // A second, otherwise-valid payment for an intent that already has an outcome.
      return this.queueDepositRefund(intent, signature, check.paidLamports, 'duplicate_payment');
    }

    const blockMs = check.blockTime * 1000;
    // Tier-clamp valuation print, fetched before the tx (never inside it).
    const tierPrint = this.tierClampOn ? await this.solUsdPrint() : null;
    // Atomic accept: row lock on the round, status flip, caps re-checked inside.
    type Verdict = { ok: true; replayed?: boolean } | { ok: false; reason: string };
    const verdict: Verdict = await this.db.tx(async (q): Promise<Verdict> => {
      // Lock the intent first: a racing confirm of the SAME payment must see the
      // other's accept and replay — never fall through to a refund (double-spend).
      const cur = await q.query<{ status: string; signature: string | null }>(
        `SELECT status, signature FROM uod_intents WHERE id = $1 FOR UPDATE`,
        [intent.id],
      );
      const st = cur.rows[0];
      if (st?.status === 'accepted' && st.signature === signature) return { ok: true, replayed: true };
      if (st?.status !== 'created' && st?.status !== 'expired') return { ok: false, reason: 'duplicate_payment' };
      if (await this.signatureKnown(q, signature, intent.id)) {
        throw new SolError('conflict', 'this transaction signature was already used');
      }
      const { rows: [round] } = await q.query<{ status: string; lock_ms: unknown }>(
        `SELECT status, lock_ms FROM uod_rounds WHERE round_id = $1 FOR UPDATE`, [intent.round_id],
      );
      if (!round || round.status !== 'open') return { ok: false, reason: 'round_closed' };
      if (BigInt(blockMs) >= big(round.lock_ms)) return { ok: false, reason: 'after_lock' };
      const mine = await q.query<{ n: unknown }>(`SELECT count(*) AS n FROM uod_bets WHERE round_id = $1 AND user_key = $2`, [intent.round_id, intent.user_key]);
      if (big(mine.rows[0]!.n) > 0n) return { ok: false, reason: 'one_bet_per_round' };
      const day = utcDay(blockMs);
      const dayRow = await q.query<{ s: unknown }>(`SELECT COALESCE(sum(lamports),0) AS s FROM uod_bets WHERE user_key = $1 AND utc_day = $2`, [intent.user_key, day]);
      if (big(dayRow.rows[0]!.s) + lam > this.cfg.dailyCapLamports) return { ok: false, reason: 'daily_cap' };
      if (this.tierClampOn) {
        // Re-value at accept time: the print may have moved since the intent.
        if (!tierPrint) return { ok: false, reason: 'usd_price_unavailable' };
        if (this.cfg.tierUsdTxCapCents > 0n && SolGame.usdCents(lam, tierPrint) > this.cfg.tierUsdTxCapCents) return { ok: false, reason: 'usd_tx_cap' };
        if (this.cfg.tierUsdDailyCapCents > 0n && SolGame.usdCents(big(dayRow.rows[0]!.s) + lam, tierPrint) > this.cfg.tierUsdDailyCapCents) return { ok: false, reason: 'usd_daily_cap' };
      }
      const pool = await q.query<{ s: unknown }>(`SELECT COALESCE(sum(lamports),0) AS s FROM uod_bets WHERE round_id = $1`, [intent.round_id]);
      if (big(pool.rows[0]!.s) + lam > this.cfg.roundPoolCapLamports) return { ok: false, reason: 'round_full' };
      const flip = await q.query(
        `UPDATE uod_intents SET status = 'accepted', signature = $2, paid_lamports = $3 WHERE id = $1 AND status IN ('created','expired')`,
        [intent.id, signature, lam.toString()],
      );
      if (flip.rowCount !== 1) return { ok: false, reason: 'state_changed' };
      await q.query(
        `INSERT INTO uod_bets (id, round_id, user_key, wallet, side, lamports, signature, block_time, utc_day)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [intent.id, intent.round_id, intent.user_key, intent.wallet, intent.side, lam.toString(), signature, check.blockTime, day],
      );
      return { ok: true };
    });
    if (verdict.ok) {
      return { status: 'accepted', intentId: intent.id, roundId: intent.round_id, lamports: lam.toString(), replayed: !!verdict.replayed };
    }
    if (verdict.reason === 'state_changed') {
      const fresh = await this.loadIntent(this.db, intent.id);
      if (fresh?.status === 'accepted' && fresh.signature === signature) {
        return { status: 'accepted', intentId: intent.id, roundId: intent.round_id, lamports: lam.toString(), replayed: true };
      }
    }
    return this.queueDepositRefund(intent, signature, check.paidLamports, verdict.reason);
  }

  private failedPayment(intent: IntentRow, reason: string): ConfirmResult {
    // A failed or unrelated signature cannot close an intent with no verified deposit.
    return { status: 'failed', intentId: intent.id, reason };
  }

  private async queueDepositRefund(intent: IntentRow, signature: string, lamports: bigint, reason: string): Promise<ConfirmResult> {
    const jobId = `refund:${signature}`;
    return this.db.tx(async (q) => {
      // Accept and refund both lock the intent first, then decide who owns the signature.
      const { rows: [current] } = await q.query<IntentRow>(
        `SELECT * FROM uod_intents WHERE id = $1 FOR UPDATE`, [intent.id],
      );
      if (current?.signature === signature && current.status === 'accepted') {
        return { status: 'accepted', intentId: intent.id, roundId: intent.round_id, lamports: big(current.lamports).toString(), replayed: true };
      }
      const { rows: [existing] } = await q.query<{ reason: string; lamports: unknown }>(
        `SELECT reason, lamports FROM uod_payout_jobs WHERE source_signature = $1 AND intent_id = $2`,
        [signature, intent.id],
      );
      if (existing) {
        return { status: 'refund_queued', intentId: intent.id, reason: existing.reason.replace(/^deposit_/, ''), lamports: big(existing.lamports).toString() };
      }
      if (await this.signatureKnown(q, signature, intent.id)) {
        throw new SolError('conflict', 'this transaction signature was already used');
      }
      await q.query(
        `INSERT INTO uod_payout_jobs (id, kind, reason, intent_id, round_id, user_key, to_wallet, lamports, reference, source_signature, created_ms)
         VALUES ($1,'refund',$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [jobId, `deposit_${reason}`, intent.id, intent.round_id, intent.user_key, intent.wallet, lamports.toString(), intentReferenceKey(jobId), signature, this.deps.now()],
      );
      await q.query(
        `UPDATE uod_intents SET status = 'refund_queued', failure_reason = $2 WHERE id = $1 AND status IN ('created','expired')`,
        [intent.id, reason],
      );
      return { status: 'refund_queued', intentId: intent.id, reason, lamports: lamports.toString() };
    });
  }

  // ------------------------------------------------------------ worker

  // ------------------------------------------------------------ reconciliation sweep

  /**
   * Observable sweep backlog: intents still ahead of each durable cursor in
   * the current pass (pending = created/expired deposits to reconcile,
   * recovery = resolved intents not yet re-scanned for unreported repeats).
   */
  async sweepBacklog(): Promise<{ pending: number; recovery: number }> {
    const count = async (scope: string, statuses: string[]): Promise<number> => {
      const cur = await this.loadSweepCursor(scope);
      const r = await this.db.query<{ n: unknown }>(
        `SELECT count(*) AS n FROM uod_intents
          WHERE status IN (${statuses.map((_, i) => `$${i + 3}`).join(',')})
            AND (created_ms > $1 OR (created_ms = $1 AND id > $2))`,
        [cur.ms, cur.id, ...statuses],
      );
      return Number(big(r.rows[0]!.n));
    };
    return {
      pending: await count(SWEEP_SCOPE_PENDING, ['created', 'expired']),
      recovery: await count(SWEEP_SCOPE_RECOVERY, ['accepted', 'refund_queued', 'failed']),
    };
  }

  private async loadSweepCursor(scope: string): Promise<{ ms: number; id: string }> {
    const r = await this.db.query<{ cursor_created_ms: unknown; cursor_id: string }>(
      `SELECT cursor_created_ms, cursor_id FROM uod_sweep_cursors WHERE scope = $1`,
      [scope],
    );
    const row = r.rows[0];
    return row ? { ms: Number(big(row.cursor_created_ms)), id: row.cursor_id } : { ms: 0, id: '' };
  }

  private async saveSweepCursor(scope: string, ms: number, id: string): Promise<void> {
    await this.db.query(
      `INSERT INTO uod_sweep_cursors (scope, cursor_created_ms, cursor_id) VALUES ($1,$2,$3)
       ON CONFLICT (scope) DO UPDATE SET cursor_created_ms = EXCLUDED.cursor_created_ms, cursor_id = EXCLUDED.cursor_id`,
      [scope, ms, id],
    );
  }

  /**
   * One intent's sweep step: reference lookup, then process every new
   * signature. Returns null when the reference lookup itself failed (RPC
   * interruption) — the caller must not advance the cursor past this intent.
   */
  private async sweepOneIntent(intent: IntentRow, recovery: boolean): Promise<number | null> {
    let found = 0;
    let sigs;
    try {
      sigs = await this.deps.rpc.getSignaturesForAddress(intent.reference, recovery ? 25 : 10);
    } catch {
      return null;
    }
    if (recovery) {
      // Skip signatures already recorded for this intent — only NEW ones can
      // be an unreported repeat deposit.
      const known = new Set<string>();
      if (intent.signature) known.add(intent.signature);
      const jobs = await this.db.query<{ source_signature: string | null }>(
        `SELECT source_signature FROM uod_payout_jobs WHERE intent_id = $1 AND source_signature IS NOT NULL`,
        [intent.id],
      );
      for (const j of jobs.rows) if (j.source_signature) known.add(j.source_signature);
      sigs = sigs.filter((s) => !known.has(s.signature));
    }
    for (const s of sigs) {
      if (s.err) continue;
      try {
        const res = await this.processPayment((await this.loadIntent(this.db, intent.id))!, s.signature);
        if (res.status !== 'failed') found += 1;
      } catch {
        /* pending / unavailable: next sweep */
      }
    }
    if (!recovery && sigs.length === 0 && Number(big(intent.expires_ms)) + 120_000 < this.deps.now()) {
      await this.db.query(`UPDATE uod_intents SET status = 'expired' WHERE id = $1 AND status = 'created'`, [intent.id]);
    }
    return found;
  }

  /**
   * Keyset-paginate ALL intents of one sweep scope, page by page — no batch
   * cap, so a large backlog can never starve newer deposits. With a durable
   * cursor (global sweeps) progress survives restarts and RPC interruptions:
   * the cursor advances only past intents whose reference lookup completed,
   * and wraps to the start when the pass is exhausted. Round-scoped sweeps
   * (pre-settlement) always scan the whole round with a local cursor.
   */
  private async sweepScope(opts: { scope: string | null; statuses: string[]; recovery: boolean; roundId?: string }): Promise<number> {
    let cursor = opts.scope ? await this.loadSweepCursor(opts.scope) : { ms: 0, id: '' };
    let found = 0;
    for (;;) {
      const params: unknown[] = [cursor.ms, cursor.id, ...opts.statuses];
      let sql = `SELECT * FROM uod_intents
                  WHERE status IN (${opts.statuses.map((_, i) => `$${i + 3}`).join(',')})
                    AND (created_ms > $1 OR (created_ms = $1 AND id > $2))`;
      if (opts.roundId) {
        params.push(opts.roundId);
        sql += ` AND round_id = $${params.length}`;
      }
      sql += ` ORDER BY created_ms, id LIMIT ${SWEEP_PAGE}`;
      const rows = await this.db.query<IntentRow>(sql, params);
      if (rows.rows.length === 0) {
        if (opts.scope) await this.saveSweepCursor(opts.scope, 0, '');
        break;
      }
      for (const intent of rows.rows) {
        const n = await this.sweepOneIntent(intent, opts.recovery);
        if (n === null) return found; // RPC interrupted: cursor stays on this intent
        found += n;
        cursor = { ms: Number(big(intent.created_ms)), id: intent.id };
        if (opts.scope) await this.saveSweepCursor(opts.scope, cursor.ms, cursor.id);
      }
      if (rows.rows.length < SWEEP_PAGE) {
        if (opts.scope) await this.saveSweepCursor(opts.scope, 0, '');
        break;
      }
    }
    return found;
  }

  /**
   * Find payments whose client never confirmed (Solana Pay reference lookup):
   * pending intents first, then a recovery pass over resolved intents so a
   * repeat deposit the client never reported is still refunded, never kept.
   */
  async sweepIntents(roundId?: string): Promise<number> {
    if (roundId) {
      return this.sweepScope({ scope: null, statuses: ['created', 'expired'], recovery: false, roundId });
    }
    let found = await this.sweepScope({ scope: SWEEP_SCOPE_PENDING, statuses: ['created', 'expired'], recovery: false });
    found += await this.sweepScope({ scope: SWEEP_SCOPE_RECOVERY, statuses: ['accepted', 'refund_queued', 'failed'], recovery: true });
    const backlog = await this.sweepBacklog();
    if (backlog.pending > 0 || backlog.recovery > 0) {
      console.log(`[uod-sol] sweep backlog: pending=${backlog.pending} recovery=${backlog.recovery}`);
    }
    return found;
  }

  /** Settle every round past end + grace. Idempotent (status flip WHERE status = 'open'). */
  async settleDue(): Promise<string[]> {
    const now = this.deps.now();
    const due = await this.db.query<{ round_id: string; asset: string; lock_ms: unknown; end_ms: unknown }>(
      `SELECT round_id, asset, lock_ms, end_ms FROM uod_rounds WHERE status = 'open' AND end_ms + $1 <= $2 ORDER BY end_ms`,
      [this.cfg.settleGraceSec * 1000, now],
    );
    const done: string[] = [];
    for (const r of due.rows) {
      await this.sweepIntents(r.round_id);
      const asset = r.asset as Asset;
      const feed = PAIRS[asset] ? this.deps.prices.feedFor(asset) : undefined;
      const lockSec = Math.floor(Number(big(r.lock_ms)) / 1000);
      const endSec = Math.floor(Number(big(r.end_ms)) / 1000);
      let lockP: PythPrint | null = null;
      let endP: PythPrint | null = null;
      let outcome: Outcome;
      let reason: string | null = null;
      try {
        if (!feed) throw new Error('no feed');
        lockP = await this.deps.prices.priceAt(feed, lockSec);
        endP = await this.deps.prices.priceAt(feed, endSec);
        const gates = { maxStaleSec: this.cfg.priceMaxStaleSec, maxConfBps: this.cfg.priceMaxConfBps, maxSpreadBps: this.cfg.priceMaxSpreadBps };
        const a = checkPrint(lockP, lockSec, gates);
        const b = checkPrint(endP, endSec, gates);
        if (!a.ok || !b.ok) {
          outcome = 'void';
          reason = `price_${!a.ok ? `lock_${a.reason}` : `settle_${(b as { reason: string }).reason}`}`;
        } else {
          const c = comparePrices(b.print, a.print);
          outcome = c > 0 ? 'up' : c < 0 ? 'down' : 'tie';
        }
      } catch {
        if (now < Number(big(r.end_ms)) + this.cfg.settleGraceSec * 1000 + HERMES_RETRY_WINDOW_MS) continue; // retry later
        outcome = 'void';
        reason = 'price_unavailable';
      }
      await this.settleRound(r.round_id, outcome, reason, lockP, endP);
      done.push(r.round_id);
    }
    return done;
  }

  /** Also used by an operator to cancel a round (outcome 'void' → everyone refunded). */
  async settleRound(roundId: string, outcome: Outcome, reason: string | null, lockP: PythPrint | null, endP: PythPrint | null) {
    await this.db.tx(async (q) => {
      const cur = await q.query<{ status: string }>(`SELECT status FROM uod_rounds WHERE round_id = $1 FOR UPDATE`, [roundId]);
      if (cur.rows[0]?.status !== 'open') return;
      const bets = await q.query<{ id: string; user_key: string; wallet: string; side: Side; lamports: unknown; signature: string }>(
        `SELECT id, user_key, wallet, side, lamports, signature FROM uod_bets WHERE round_id = $1 ORDER BY id`,
        [roundId],
      );
      const pool: PoolBet[] = bets.rows.map((b) => ({ betId: b.id, userKey: b.user_key, side: b.side, lamports: big(b.lamports) }));
      const s = settlePool(pool, outcome, {
        feeBps: this.cfg.feeBps,
        tiePolicy: this.cfg.tiePolicy,
        minPlayers: this.cfg.minPlayers,
        winnerNeverLoses: this.cfg.winnerNeverLoses,
      });
      const byId = new Map(bets.rows.map((b) => [b.id, b]));
      const now = this.deps.now();
      for (const res of s.results) {
        if (res.kind === 'lost' || res.lamports === 0n) continue;
        const b = byId.get(res.betId)!;
        const jobId = `${res.kind}:${res.betId}`;
        await q.query(
          `INSERT INTO uod_payout_jobs (id, kind, reason, intent_id, round_id, user_key, to_wallet, lamports, reference, source_signature, created_ms)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [jobId, res.kind, reason ?? s.reason, b.id, roundId, b.user_key, b.wallet, res.lamports.toString(), intentReferenceKey(jobId), res.kind === 'refund' ? b.signature : null, now],
        );
      }
      await q.query(
        `UPDATE uod_rounds SET status = $2, outcome = $3, reason = $4, total_pool = $5, house_take = $6, settled_at = now(),
           lock_price = $7, lock_expo = $8, lock_publish = $9, settle_price = $10, settle_expo = $11, settle_publish = $12,
           lock_trade_id = $13, lock_sampled_ms = $14, settle_trade_id = $15, settle_sampled_ms = $16
         WHERE round_id = $1 AND status = 'open'`,
        [
          roundId,
          s.reason === 'settled' || s.reason === 'tie_house' ? 'settled' : 'void',
          outcome,
          reason ?? s.reason,
          s.totalPool.toString(),
          s.houseTake.toString(),
          lockP?.price.toString() ?? null,
          lockP?.expo ?? null,
          lockP?.publishTime ?? null,
          endP?.price.toString() ?? null,
          endP?.expo ?? null,
          endP?.publishTime ?? null,
          // Settlement proof for sampled prints: the exact Coinbase trade
          // and server sample time behind each price (null for Hermes).
          lockP?.tradeId ?? null,
          lockP?.sampledAtMs ?? null,
          endP?.tradeId ?? null,
          endP?.sampledAtMs ?? null,
        ],
      );
    });
  }

  // ------------------------------------------------------------ payout signer API (internal)

  async listJobs(status: 'queued' | 'prepared' | 'manual_review' = 'queued', limit = 50) {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT id, kind, reason, to_wallet, lamports, status, prepared_ms FROM uod_payout_jobs WHERE status = $1 ORDER BY created_ms LIMIT $2`,
      [status, limit],
    );
    return r.rows.map((j) => ({ ...j, lamports: big(j.lamports).toString() }));
  }

  /**
   * Unsigned payout/refund transaction (treasury → player) for the external
   * signer. Before re-preparing a job it checks the chain for an earlier
   * broadcast carrying the job's reference, so a signer crash between send
   * and report can never produce a second payment.
   */
  async preparePayout(jobId: string) {
    const r = await this.db.query<Record<string, unknown>>(`SELECT * FROM uod_payout_jobs WHERE id = $1`, [jobId]);
    const job = r.rows[0];
    if (!job) throw new SolError('not_found', 'job not found');
    if (job.status === 'confirmed' || job.status === 'manual_review') throw new SolError('conflict', `job is ${String(job.status)}`);
    const now = this.deps.now();
    if (job.status === 'prepared' && now - Number(big(job.prepared_ms)) < PAYOUT_REPREPARE_MS) {
      throw new SolError('conflict', 'job was prepared recently; report its signature or wait for blockhash expiry');
    }
    // A finalized scan after expiry proves an earlier prepared transaction cannot still land.
    const horizon = job.status === 'prepared' ? await this.deps.rpc.getFinalizedHeight() : null;
    if (horizon && (!Number.isSafeInteger(horizon.blockHeight) || !Number.isSafeInteger(horizon.absoluteSlot)
        || horizon.blockHeight < 0 || horizon.absoluteSlot < 0)) {
      throw new SolError('unavailable', 'finalized Solana height is unavailable');
    }
    const expiry = job.last_valid_block_height == null ? null : big(job.last_valid_block_height);
    if (horizon && expiry !== null && BigInt(horizon.blockHeight) <= expiry) {
      throw new SolError('conflict', 'previous payout blockhash has not expired on the finalized chain');
    }
    const earlier = await this.deps.rpc.getSignaturesForAddress(String(job.reference), 10, horizon?.absoluteSlot);
    for (const s of earlier) {
      if (s.err) continue;
      try {
        await this.confirmPayout(jobId, s.signature);
        return { alreadyPaid: true as const, signature: s.signature };
      } catch (e) {
        if (!(e instanceof SolError) || e.code !== 'bad_request') throw e;
        // A definitive mismatch needs an operator. RPC failures leave the job retryable.
        await this.db.query(
          `UPDATE uod_payout_jobs SET status = 'manual_review'
           WHERE id = $1 AND status = $2 AND prepared_ms IS NOT DISTINCT FROM $3::bigint`,
          [jobId, job.status, job.prepared_ms],
        );
        throw new SolError('conflict', 'unexpected transaction on job reference; manual review');
      }
    }
    if (horizon && expiry === null) {
      throw new SolError('conflict', 'previous payout blockhash expiry was not recorded; manual review required');
    }
    const bh = await this.deps.rpc.getLatestBlockhash();
    const tx = buildTransferTransaction({
      from: this.cfg.treasury,
      to: String(job.to_wallet),
      references: [String(job.reference)],
      lamports: big(job.lamports),
      blockhash: bh.blockhash,
      memo: `uod:pay:${jobId}`,
    });
    if (!Number.isSafeInteger(bh.lastValidBlockHeight) || bh.lastValidBlockHeight <= 0) {
      throw new SolError('unavailable', 'payout blockhash expiry is unavailable');
    }
    const upd = await this.db.query(
      `UPDATE uod_payout_jobs SET status = 'prepared', prepared_ms = $2, last_valid_block_height = $3
       WHERE id = $1 AND status = $4 AND prepared_ms IS NOT DISTINCT FROM $5::bigint`,
      [jobId, this.deps.now(), bh.lastValidBlockHeight, job.status, job.prepared_ms],
    );
    if (upd.rowCount !== 1) throw new SolError('conflict', 'job state changed');
    return { alreadyPaid: false as const, jobId, transaction: tx, lastValidBlockHeight: bh.lastValidBlockHeight, lamports: big(job.lamports).toString(), to: job.to_wallet };
  }

  async confirmPayout(jobId: string, signature: unknown) {
    if (!isSignatureShape(signature)) throw new SolError('bad_request', 'invalid signature');
    const r = await this.db.query<Record<string, unknown>>(`SELECT * FROM uod_payout_jobs WHERE id = $1`, [jobId]);
    const job = r.rows[0];
    if (!job) throw new SolError('not_found', 'job not found');
    if (job.status === 'confirmed') {
      if (job.signature === signature) return { status: 'confirmed' as const, replayed: true };
      throw new SolError('conflict', 'job already confirmed with another signature');
    }
    const used = await this.db.query<{ n: unknown }>(
      `SELECT ((SELECT count(*) FROM uod_intents WHERE signature = $1) + (SELECT count(*) FROM uod_payout_jobs WHERE (signature = $1 OR source_signature = $1) AND id <> $2)) AS n`,
      [signature, jobId],
    );
    if (big(used.rows[0]!.n) > 0n) throw new SolError('conflict', 'signature already used');
    const tx = await this.deps.rpc.getTransaction(signature, 'finalized');
    const check = checkTransfer(tx, {
      from: this.cfg.treasury,
      to: String(job.to_wallet),
      lamports: big(job.lamports),
      references: [String(job.reference)],
      memo: `uod:pay:${jobId}`,
      notBefore: Math.floor(Number(big(job.created_ms)) / 1000) - 30,
      notAfter: Math.floor(this.deps.now() / 1000) + 60,
    });
    if (!check.ok) {
      if (check.retryable) throw new SolError('pending', `payout not verifiable yet (${check.reason})`);
      throw new SolError('bad_request', `payout transaction does not match job (${check.reason})`);
    }
    const upd = await this.db.query(
      `UPDATE uod_payout_jobs SET status = 'confirmed', signature = $2 WHERE id = $1 AND status IN ('queued','prepared')`,
      [jobId, signature],
    );
    if (upd.rowCount !== 1) {
      const fresh = await this.db.query<{ signature: string }>(
        `SELECT signature FROM uod_payout_jobs WHERE id = $1 AND status = 'confirmed'`, [jobId],
      );
      if (fresh.rows[0]?.signature === signature) return { status: 'confirmed' as const, replayed: true };
      throw new SolError('conflict', 'job state changed');
    }
    return { status: 'confirmed' as const, replayed: false };
  }
}
