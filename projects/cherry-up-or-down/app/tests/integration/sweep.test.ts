import { describe, it, expect, beforeEach } from 'vitest';
import { SolGame } from '../../server/sol/service';
import { addr, FakeChain, FakePrices, testConfig, testDb } from '../support/harness';
import { appReferenceKey, buildTransferTransaction, intentReferenceKey, type SolanaRpc } from '../../server/sol/solana';
import type { Database } from '../../server/sol/db';

const T0 = 1_800_000_000_000; // round start (aligned to 30 min)
const SOL = 1_000_000_000n;

let db: Database, chain: FakeChain, game: SolGame, now: number;
const cfg = testConfig();
const user = (n: number) => ({ userKey: `cherry-${n}`, wallet: addr() });

beforeEach(async () => {
  db = await testDb();
  chain = new FakeChain();
  now = T0 + 60_000;
  game = new SolGame(db, cfg, { rpc: chain, prices: new FakePrices(), now: () => now });
});

async function betsCount(): Promise<number> {
  const n = await db.query<{ n: unknown }>(`SELECT count(*) AS n FROM uod_bets`);
  return Number(n.rows[0]!.n);
}

/** Insert an intent row directly (fixture for large backlogs) and return its payment tx. */
async function insertIntent(n: number, wallet: string) {
  const id = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const reference = intentReferenceKey(id);
  const lamports = SOL / 10n;
  await db.query(
    `INSERT INTO uod_rounds (round_id, asset, start_ms, lock_ms, end_ms) VALUES ($1,'BTC',$2,$3,$4) ON CONFLICT (round_id) DO NOTHING`,
    [`BTC:${T0}`, T0, T0 + 20 * 60_000, T0 + 30 * 60_000],
  );
  await db.query(
    `INSERT INTO uod_intents (id, user_key, wallet, listing, app_id, round_id, side, lamports, reference, memo, created_ms, expires_ms)
     VALUES ($1,$2,$3,'BTC','app-btc',$4,'up',$5,$6,$7,$8,$9)`,
    [id, `bulk-${n}`, wallet, `BTC:${T0}`, lamports.toString(), reference, `uod:stake:${id}`, T0 + n, T0 + 90_000],
  );
  const tx = buildTransferTransaction({
    from: wallet,
    to: cfg.treasury,
    references: [reference, appReferenceKey('app-btc')],
    lamports,
    blockhash: chain.blockhash,
    memo: `uod:stake:${id}`,
  });
  return { id, tx };
}

describe('reconciliation sweep', () => {
  it('pages through a backlog larger than one batch (250 intents) — no starvation past #200', async () => {
    const paidIdx = [0, 149, 249];
    for (let n = 0; n < 250; n++) {
      const { tx } = await insertIntent(n, addr());
      if (paidIdx.includes(n)) chain.land(tx, { blockTime: Math.floor(now / 1000) });
    }
    expect(await game.sweepBacklog()).toEqual({ pending: 250, recovery: 0 });
    const found = await game.sweepIntents();
    expect(found).toBe(3);
    expect(await betsCount()).toBe(3); // including intent #249, beyond the old LIMIT 200
    const acc = await db.query<{ n: unknown }>(`SELECT count(*) AS n FROM uod_intents WHERE status = 'accepted'`);
    expect(Number(acc.rows[0]!.n)).toBe(3);
    // A second sweep is a no-op for value: nothing double-credited.
    await game.sweepIntents();
    expect(await betsCount()).toBe(3);
    expect((await game.sweepBacklog()).pending).toBe(247);
  });

  it('RPC interruption mid-sweep: durable cursor resumes without double-crediting', async () => {
    class FlakyRpc implements SolanaRpc {
      lookups = 0;
      failAfter = Number.POSITIVE_INFINITY;
      constructor(private readonly inner: FakeChain) {}
      async getSignaturesForAddress(a: string, l?: number, m?: number) {
        this.lookups += 1;
        if (this.lookups > this.failAfter) throw new Error('rpc interrupted');
        return this.inner.getSignaturesForAddress(a);
      }
      getLatestBlockhash() { return this.inner.getLatestBlockhash(); }
      getSignatureStatus(s: string) { return this.inner.getSignatureStatus(s); }
      getTransaction(s: string, c?: 'confirmed' | 'finalized') { return this.inner.getTransaction(s, c); }
      getFinalizedHeight() { return this.inner.getFinalizedHeight(); }
    }
    const flaky = new FlakyRpc(chain);
    const g = new SolGame(db, cfg, { rpc: flaky, prices: new FakePrices(), now: () => now });
    for (let n = 1; n <= 5; n++) {
      const u = user(n);
      const intent = await g.createIntent(u, 'BTC', 'BTC', 'up', String(SOL / 10n));
      chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) }); // never confirmed by client
    }
    flaky.failAfter = 2; // two intents reconcile, then the RPC drops
    await g.sweepIntents();
    expect(await betsCount()).toBe(2);
    // The cursor is durable state in the DB, positioned mid-backlog.
    const cur = await db.query<{ cursor_id: string }>(`SELECT cursor_id FROM uod_sweep_cursors WHERE scope = 'pending'`);
    expect(cur.rows).toHaveLength(1);
    expect(cur.rows[0]!.cursor_id).not.toBe('');
    flaky.failAfter = Number.POSITIVE_INFINITY; // RPC recovers
    await g.sweepIntents();
    expect(await betsCount()).toBe(5);
    await g.sweepIntents(); // replay-safe
    expect(await betsCount()).toBe(5);
  });

  it('recovers an unreported repeat deposit on a resolved intent — refunded exactly once', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const s1 = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
    expect((await game.confirmIntent(a, intent.intentId, s1)).status).toBe('accepted');
    // The wallet pays the same intent a second time; the client never reports it.
    chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) + 1 });
    await game.sweepIntents();
    const jobs = await db.query<{ kind: string; reason: string; lamports: unknown }>(`SELECT kind, reason, lamports FROM uod_payout_jobs`);
    expect(jobs.rows).toHaveLength(1);
    expect(jobs.rows[0]).toMatchObject({ kind: 'refund', reason: 'deposit_duplicate_payment' });
    expect(BigInt(String(jobs.rows[0]!.lamports))).toBe(SOL);
    expect(await betsCount()).toBe(1);
    await game.sweepIntents(); // recovery is idempotent
    const again = await db.query<{ n: unknown }>(`SELECT count(*) AS n FROM uod_payout_jobs`);
    expect(Number(again.rows[0]!.n)).toBe(1);
  });
});
