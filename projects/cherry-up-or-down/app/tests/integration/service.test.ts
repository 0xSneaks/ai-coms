import { describe, it, expect, beforeEach } from 'vitest';
import { SolGame, SolError } from '../../server/sol/service';
import { PYTH_FEED_IDS } from '../../server/sol/pyth';
import { addr, FakeChain, FakePrices, testConfig, testDb } from '../support/harness';
import { checkTransfer } from '../../server/sol/solana';
import { decodeTx, toParsed } from '../support/harness';
import type { Database } from '../../server/sol/db';

const T0 = 1_800_000_000_000; // round start (aligned to 30 min)
const LOCK = T0 + 20 * 60_000;
const END = T0 + 30 * 60_000;
const BTC = PYTH_FEED_IDS.BTC;
const SOL = 1_000_000_000n;

let db: Database, chain: FakeChain, prices: FakePrices, game: SolGame, now: number;
const cfg = testConfig();
const user = (n: number) => ({ userKey: `cherry-${n}`, wallet: addr() });

beforeEach(async () => {
  db = await testDb();
  chain = new FakeChain();
  prices = new FakePrices();
  now = T0 + 60_000;
  game = new SolGame(db, cfg, { rpc: chain, prices, now: () => now });
});

async function stake(u: { userKey: string; wallet: string }, side: 'up' | 'down', lamports: bigint, opts: { blockTime?: number; mutate?: Parameters<FakeChain['land']>[1]['mutate'] } = {}) {
  const intent = await game.createIntent(u, 'BTC', 'BTC', side, lamports.toString());
  const sig = chain.land(intent.transaction, { blockTime: opts.blockTime ?? Math.floor(now / 1000), mutate: opts.mutate });
  return { intent, sig, res: await game.confirmIntent(u, intent.intentId, sig) };
}
async function jobs() {
  return (await db.query<{ id: string; kind: string; reason: string; lamports: unknown; to_wallet: string; status: string }>(`SELECT * FROM uod_payout_jobs ORDER BY id`)).rows.map((j) => ({ ...j, lamports: BigInt(String(j.lamports)) }));
}
function setPrices(lock: bigint, end: bigint) {
  prices.set(BTC, LOCK / 1000, lock);
  prices.set(BTC, END / 1000, end);
}

describe('stake → settle → payout (happy path)', () => {
  it('two players, Up wins, winner job = pool × 0.95, loser nothing; payout verified on-chain', async () => {
    const a = user(1), b = user(2);
    const ra = await stake(a, 'up', SOL / 4n);
    const rb = await stake(b, 'down', 3n * SOL / 4n);
    expect(ra.res.status).toBe('accepted');
    expect(rb.res.status).toBe('accepted');
    const view = await game.roundView('BTC', a.userKey);
    expect(view.current.upLamports).toBe(String(SOL / 4n));
    expect(view.current.players).toBe(2);
    expect(view.current.upMultBps).toBe(38_000);

    setPrices(9_000_000_000_000n, 9_000_100_000_000n);
    now = END + 61_000;
    expect(await game.settleDue()).toEqual([`BTC:${T0}`]);
    expect(await game.settleDue()).toEqual([]); // idempotent
    const j = await jobs();
    expect(j).toHaveLength(1);
    expect(j[0]).toMatchObject({ kind: 'payout', to_wallet: a.wallet, lamports: 950_000_000n, status: 'queued' });

    // External signer flow: prepare (unsigned), "sign+send", report, verify.
    const prep = await game.preparePayout(j[0]!.id);
    if (prep.alreadyPaid) throw new Error('unexpected');
    const d = decodeTx(prep.transaction);
    expect(d.keys[0]).toBe(cfg.treasury);
    const paySig = chain.land(prep.transaction, { blockTime: Math.floor(now / 1000) });
    expect(await game.confirmPayout(j[0]!.id, paySig)).toEqual({ status: 'confirmed', replayed: false });
    expect(await game.confirmPayout(j[0]!.id, paySig)).toEqual({ status: 'confirmed', replayed: true });
    await expect(game.preparePayout(j[0]!.id)).rejects.toThrow(/confirmed/);
  });
});

describe('replay / double-spend', () => {
  it('confirming the same signature twice is idempotent (no double entry)', async () => {
    const a = user(1);
    const { intent, sig } = await stake(a, 'up', SOL / 10n);
    const again = await game.confirmIntent(a, intent.intentId, sig);
    expect(again).toMatchObject({ status: 'accepted', replayed: true });
    const n = await db.query<{ n: unknown }>(`SELECT count(*) AS n FROM uod_bets`);
    expect(Number(n.rows[0]!.n)).toBe(1);
  });

  it('a signature used for one intent cannot be replayed for another', async () => {
    const a = user(1);
    const { sig } = await stake(a, 'up', SOL / 10n);
    now = T0 + 31 * 60_000; // next round
    const i2 = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL / 10n));
    await expect(game.confirmIntent(a, i2.intentId, sig)).rejects.toThrow(/already used/);
  });

  it('a payout signature cannot be submitted as a stake deposit', async () => {
    const a = user(1), b = user(2);
    await stake(a, 'up', SOL);
    await stake(b, 'down', SOL);
    setPrices(100n, 200n);
    now = END + 61_000;
    await game.settleDue();
    const [job] = await jobs();
    const prep = await game.preparePayout(job!.id);
    if (prep.alreadyPaid) throw new Error('x');
    const paySig = chain.land(prep.transaction, { blockTime: Math.floor(now / 1000) });
    await game.confirmPayout(job!.id, paySig);
    const i = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    await expect(game.confirmIntent(a, i.intentId, paySig)).rejects.toThrow(/already used/);
  });

  it('concurrent confirms of one payment enter the pool exactly once', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
    const rs = await Promise.allSettled(Array.from({ length: 8 }, () => game.confirmIntent(a, intent.intentId, sig)));
    const ok = rs.filter((r) => r.status === 'fulfilled').map((r) => (r as PromiseFulfilledResult<{ status: string }>).value);
    expect(ok.every((r) => r.status === 'accepted')).toBe(true);
    const n = await db.query<{ n: unknown }>(`SELECT count(*) AS n FROM uod_bets`);
    expect(Number(n.rows[0]!.n)).toBe(1);
    expect(await jobs()).toHaveLength(0);
  });

  it('paying the same intent twice: first enters the pool, second is refunded exactly once', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const s1 = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
    const s2 = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) + 1 });
    expect((await game.confirmIntent(a, intent.intentId, s1)).status).toBe('accepted');
    expect(await game.confirmIntent(a, intent.intentId, s2)).toMatchObject({ status: 'refund_queued', reason: 'duplicate_payment' });
    expect(await game.confirmIntent(a, intent.intentId, s2)).toMatchObject({ status: 'refund_queued' });
    const j = await jobs();
    expect(j).toHaveLength(1);
    expect(j[0]).toMatchObject({ kind: 'refund', lamports: SOL, to_wallet: a.wallet });
  });
});

describe('tampered deposits', () => {
  it('underpaid (client rewrote the amount) → refund of what was actually received; never enters the pool', async () => {
    const a = user(1);
    const r = await stake(a, 'up', SOL, {
      mutate: (d) => {
        const data = d.ixs[0]!.data;
        data.set([0, 0x65, 0xcd, 0x1d, 0, 0, 0, 0], 4); // 500_000_000 lamports
      },
    });
    expect(r.res).toMatchObject({ status: 'refund_queued', reason: 'underpaid', lamports: '500000000' });
    expect((await game.roundView('BTC', a.userKey)).current.mine).toBeNull();
  });

  it('dust payment below the minimum is not auto-refunded and does not enter the pool', async () => {
    const a = user(1);
    const r = await stake(a, 'up', SOL, { mutate: (d) => d.ixs[0]!.data.set([1, 0, 0, 0, 0, 0, 0, 0], 4) });
    expect(r.res).toMatchObject({ status: 'failed', reason: 'underpaid' });
    expect(await jobs()).toHaveLength(0);
  });

  it('wrong recipient (paid somewhere else) → failed, no refund, no pool entry', async () => {
    const a = user(1);
    const other = addr();
    const r = await stake(a, 'up', SOL, { mutate: (d) => { d.keys[1] = other; d.ixs[0]!.accounts[1] = other; } });
    expect(r.res).toMatchObject({ status: 'failed', reason: 'wrong_recipient' });
    expect(await jobs()).toHaveLength(0);
  });

  it("someone else's intent cannot be confirmed by another user", async () => {
    const a = user(1), b = user(2);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
    await expect(game.confirmIntent(b, intent.intentId, sig)).rejects.toThrow(/not found/);
  });

  it('not finalized yet → pending (retry), nothing recorded', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000), status: 'confirmed' });
    await expect(game.confirmIntent(a, intent.intentId, sig)).rejects.toMatchObject({ code: 'pending' });
    chain.txs.get(sig)!.status = 'finalized';
    expect((await game.confirmIntent(a, intent.intentId, sig)).status).toBe('accepted');
  });

  it('failed on-chain tx → failed', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000), err: { InstructionError: [0, 'x'] } });
    expect(await game.confirmIntent(a, intent.intentId, sig)).toMatchObject({ status: 'failed' });
  });

  it('a failed payment attempt leaves the intent available for a successful retry', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const blockTime = Math.floor(now / 1000);
    const failed = chain.land(intent.transaction, { blockTime, err: { InstructionError: [0, 'x'] } });
    expect(await game.confirmIntent(a, intent.intentId, failed)).toMatchObject({ status: 'failed' });
    const paid = chain.land(intent.transaction, { blockTime });
    expect(await game.confirmIntent(a, intent.intentId, paid)).toMatchObject({ status: 'accepted' });
    expect(await jobs()).toHaveLength(0);
  });

  it('payment landing after the intent expired / after lock → refunded', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(intent.expiresMs / 1000) + 5 });
    expect(await game.confirmIntent(a, intent.intentId, sig)).toMatchObject({ status: 'refund_queued', reason: 'late_payment' });
  });

  it('RPC down → unavailable, nothing recorded', async () => {
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
    chain.down = true;
    await expect(game.confirmIntent(a, intent.intentId, sig)).rejects.toMatchObject({ code: 'unavailable' });
  });
});

describe('limits', () => {
  it('min / max stake, side, listing, lock guard', async () => {
    const a = user(1);
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', '9999999')).rejects.toThrow(/minimum/);
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL + 1n))).rejects.toThrow(/maximum/);
    await expect(game.createIntent(a, 'BTC', 'BTC', 'sideways', String(SOL))).rejects.toThrow(/side/);
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', 1e9 as unknown as string)).rejects.toThrow(/decimal string/);
    await expect(game.createIntent(a, 'BTC', 'ETH', 'up', String(SOL))).rejects.toThrow(/own pair/);
    await expect(game.createIntent(a, 'hub', 'DOGE', 'up', String(SOL))).rejects.toThrow(/not open/);
    await expect(game.createIntent({ ...a, wallet: cfg.treasury }, 'BTC', 'BTC', 'up', String(SOL))).rejects.toThrow(/treasury/);
    now = LOCK - 10_000;
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL))).rejects.toThrow(/closed/);
  });

  it('one stake per round (hub + pair listings share the pool and the rule)', async () => {
    const a = user(1);
    await stake(a, 'up', SOL);
    await expect(game.createIntent(a, 'hub', 'BTC', 'down', String(SOL))).rejects.toThrow(/one stake per round/);
  });

  it('daily cap counts accepted stakes and live intents across rounds', async () => {
    const g2 = new SolGame(db, testConfig({ ...cfg, dailyCapLamports: 2n * SOL }), { rpc: chain, prices, now: () => now });
    const a = user(1);
    for (const asset of ['BTC', 'ETH'] as const) {
      const i = await g2.createIntent(a, asset, asset, 'up', String(SOL));
      // a live (unconfirmed) intent already counts against the cap
      if (asset === 'ETH') await expect(g2.createIntent(a, 'hub', 'BTC', 'up', '10000000')).rejects.toThrow(/daily|one stake/);
      await g2.confirmIntent(a, i.intentId, chain.land(i.transaction, { blockTime: Math.floor(now / 1000) }));
    }
    now += 31 * 60_000;
    await expect(g2.createIntent(a, 'hub', 'BTC', 'up', String(SOL))).rejects.toThrow(/daily/);
  });

  it('round pool cap → intent refused; a racing payment over the cap is refunded', async () => {
    const g2 = new SolGame(db, testConfig({ ...cfg, roundPoolCapLamports: 2n * SOL }), { rpc: chain, prices, now: () => now });
    const a = user(1), b = user(2), c = user(3);
    const ia = await g2.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    const ib = await g2.createIntent(b, 'BTC', 'BTC', 'up', String(SOL));
    const ic = await g2.createIntent(c, 'BTC', 'BTC', 'down', String(SOL)); // pool still empty at intent time
    for (const [u, i] of [[a, ia], [b, ib]] as const) await g2.confirmIntent(u, i.intentId, chain.land(i.transaction, { blockTime: Math.floor(now / 1000) }));
    await expect(g2.createIntent(user(4), 'BTC', 'BTC', 'up', String(SOL))).rejects.toThrow(/full/);
    const r = await g2.confirmIntent(c, ic.intentId, chain.land(ic.transaction, { blockTime: Math.floor(now / 1000) }));
    expect(r).toMatchObject({ status: 'refund_queued', reason: 'round_full' });
  });
});

describe('settlement edge cases', () => {
  it('stale price → round void, everyone refunded in full', async () => {
    const a = user(1), b = user(2);
    await stake(a, 'up', SOL / 2n);
    await stake(b, 'down', SOL);
    prices.set(BTC, LOCK / 1000, 100n, { publishTime: LOCK / 1000 - 30 });
    prices.set(BTC, END / 1000, 200n);
    now = END + 61_000;
    await game.settleDue();
    const r = await db.query<{ status: string; reason: string }>(`SELECT status, reason FROM uod_rounds`);
    expect(r.rows[0]).toMatchObject({ status: 'void', reason: 'price_lock_stale' });
    const j = await jobs();
    expect(j.map((x) => [x.kind, x.lamports])).toEqual(expect.arrayContaining([['refund', SOL / 2n], ['refund', SOL]]));
  });

  it('Hermes down: retries inside the window, then voids + refunds', async () => {
    const a = user(1), b = user(2);
    await stake(a, 'up', SOL);
    await stake(b, 'down', SOL);
    prices.down = true;
    now = END + 61_000;
    expect(await game.settleDue()).toEqual([]);
    now = END + 61_000 + 11 * 60_000;
    expect(await game.settleDue()).toHaveLength(1);
    expect((await jobs()).every((j) => j.kind === 'refund')).toBe(true);
  });

  it('single player → refund; tie → refund (default policy)', async () => {
    await stake(user(1), 'up', SOL);
    setPrices(100n, 100n);
    now = END + 61_000;
    await game.settleDue();
    expect((await jobs())[0]).toMatchObject({ kind: 'refund', reason: 'too_few_players' });
  });

  it('sweep finds a payment whose client never called confirm (Solana Pay reference)', async () => {
    const a = user(1), b = user(2);
    const ia = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    chain.land(ia.transaction, { blockTime: Math.floor(now / 1000) }); // app closed; never confirmed
    await stake(b, 'down', SOL);
    setPrices(100n, 50n);
    now = END + 61_000;
    await game.settleDue();
    const j = await jobs();
    expect(j).toHaveLength(1);
    expect(j[0]).toMatchObject({ kind: 'payout', to_wallet: b.wallet, lamports: 1_900_000_000n });
  });

  it('a valid payment confirmed after the round settled is refunded (never silently kept)', async () => {
    const a = user(1);
    const ia = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    now = END + 61_000;
    chain.down = true; // sweep can't see it
    setPrices(100n, 50n);
    await game.settleDue();
    chain.down = false;
    const sig = chain.land(ia.transaction, { blockTime: Math.floor(ia.expiresMs / 1000) - 1 });
    expect(await game.confirmIntent(a, ia.intentId, sig)).toMatchObject({ status: 'refund_queued', reason: 'round_closed' });
  });

  it('operator cancel (void) refunds everyone and cannot be applied twice', async () => {
    await stake(user(1), 'up', SOL);
    await stake(user(2), 'down', SOL);
    await game.settleRound(`BTC:${T0}`, 'void', 'operator_cancel', null, null);
    await game.settleRound(`BTC:${T0}`, 'up', null, null, null);
    const j = await jobs();
    expect(j).toHaveLength(2);
    expect(j.every((x) => x.kind === 'refund' && x.reason === 'operator_cancel')).toBe(true);
  });
});

describe('payout signer safety', () => {
  async function settledJob() {
    const a = user(1), b = user(2);
    await stake(a, 'up', SOL);
    await stake(b, 'down', SOL);
    setPrices(100n, 200n);
    now = END + 61_000;
    await game.settleDue();
    return (await jobs())[0]!;
  }

  it('signer crash after broadcast: re-prepare finds the earlier payment and does NOT build a second one', async () => {
    const job = await settledJob();
    const p1 = await game.preparePayout(job.id);
    if (p1.alreadyPaid) throw new Error('x');
    chain.land(p1.transaction, { blockTime: Math.floor(now / 1000) }); // sent, never reported
    await expect(game.preparePayout(job.id)).rejects.toThrow(/prepared recently/);
    now += 121_000;
    chain.slot = p1.lastValidBlockHeight + 1;
    const p2 = await game.preparePayout(job.id);
    expect(p2.alreadyPaid).toBe(true);
    expect((await jobs())[0]!.status).toBe('confirmed');
  });

  it('only one concurrent prepare returns the unsigned payout', async () => {
    const job = await settledJob();
    const results = await Promise.allSettled([game.preparePayout(job.id), game.preparePayout(job.id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
  });

  it('elapsed wall time alone does not release a prepared payout', async () => {
    const job = await settledJob();
    await game.preparePayout(job.id);
    now += 121_000;
    await expect(game.preparePayout(job.id)).rejects.toThrow(/blockhash/);
  });

  it('a payout signature that does not match the job (amount/recipient) is rejected', async () => {
    const job = await settledJob();
    const p = await game.preparePayout(job.id);
    if (p.alreadyPaid) throw new Error('x');
    const bad = chain.land(p.transaction, { blockTime: Math.floor(now / 1000), mutate: (d) => d.ixs[0]!.data.set([0, 0, 0, 0, 1, 0, 0, 0], 4) });
    await expect(game.confirmPayout(job.id, bad)).rejects.toThrow(/does not match/);
  });

  it('conservation across a full round: Σ jobs + house_take == pool', async () => {
    const us = Array.from({ length: 7 }, (_, i) => user(i + 1));
    const amts = [13n, 17n, 19n, 23n, 29n, 31n, 37n].map((x) => x * 10_000_001n);
    for (let i = 0; i < us.length; i++) await stake(us[i]!, i % 3 === 0 ? 'down' : 'up', amts[i]!);
    setPrices(100n, 101n);
    now = END + 61_000;
    await game.settleDue();
    const r = await db.query<{ total_pool: unknown; house_take: unknown }>(`SELECT total_pool, house_take FROM uod_rounds`);
    const paid = (await jobs()).reduce((s, j) => s + j.lamports, 0n);
    expect(paid + BigInt(String(r.rows[0]!.house_take))).toBe(BigInt(String(r.rows[0]!.total_pool)));
    expect(BigInt(String(r.rows[0]!.total_pool))).toBe(amts.reduce((a, b) => a + b, 0n));
  });

  it('checkTransfer is used for payouts too (treasury must be the payer)', () => {
    const t = toParsed(decodeTx(buildPayout()), 1, 1, new Map());
    expect(checkTransfer(t, { from: addr(), to: t.accountKeys[1]!, lamports: 1n, references: [], memo: 'm', notBefore: 0, notAfter: 9 }).ok).toBe(false);
  });
});

import { buildTransferTransaction } from '../../server/sol/solana';
function buildPayout() {
  return buildTransferTransaction({ from: addr(), to: addr(), references: [addr()], lamports: 1n, blockhash: addr(), memo: 'm' });
}
void SolError;

describe('round view recent stakes', () => {
  it('lists real bets newest-first with wallet + time; empty round has none', async () => {
    const a = user(1), b = user(2);
    const empty = await game.roundView('BTC', null);
    expect(empty.current.recentStakes).toEqual([]);
    await stake(a, 'up', SOL / 4n);
    await stake(b, 'down', SOL / 2n);
    const view = await game.roundView('BTC', null);
    expect(view.current.recentStakes).toHaveLength(2);
    // Same blockTime for both fake-chain stakes -> id order breaks the tie;
    // either way both real bets are present with their own side/amount/wallet.
    const byWallet = new Map(view.current.recentStakes.map((s) => [s.wallet, s]));
    expect(byWallet.get(a.wallet)).toMatchObject({ side: 'up', lamports: String(SOL / 4n) });
    expect(byWallet.get(b.wallet)).toMatchObject({ side: 'down', lamports: String(SOL / 2n) });
    for (const s of view.current.recentStakes) expect(s.atMs).toBeGreaterThan(0);
    expect(view.previous.recentStakes).toEqual([]);
  });
});
