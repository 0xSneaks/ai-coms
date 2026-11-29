import { describe, it, expect, beforeEach } from 'vitest';
import { SolGame } from '../../server/sol/service';
import { PYTH_FEED_IDS } from '../../server/sol/pyth';
import { addr, FakeChain, FakePrices, testConfig, testDb } from '../support/harness';
import type { Database } from '../../server/sol/db';

/**
 * Unverified-tier USD clamp (addendum 3 delta 7): stakes are valued in USD
 * at the live SOL/USD print and rejected over $50/tx or $50/wallet/day,
 * on top of the SOL caps. Fail closed when no print exists.
 */
const T0 = 1_800_000_000_000; // aligned to the 30-min test rounds
const SOL = 1_000_000_000n;
const SOL_FEED = PYTH_FEED_IDS.SOL;
const CAPS = { tierUsdTxCapCents: 5_000n, tierUsdDailyCapCents: 5_000n };

let db: Database, chain: FakeChain, prices: FakePrices, game: SolGame, now: number;
const user = (n: number) => ({ userKey: `cherry-${n}`, wallet: addr() });

/** Set the SOL/USD valuation print: dollars per SOL, stored scaled by 10^8. */
function setSolUsd(dollars: number, sec: number) {
  prices.set(SOL_FEED, sec, BigInt(dollars) * 100_000_000n);
}

beforeEach(async () => {
  db = await testDb();
  chain = new FakeChain();
  prices = new FakePrices();
  now = T0 + 60_000;
  game = new SolGame(db, testConfig(CAPS), { rpc: chain, prices, now: () => now });
});

async function stake(u: { userKey: string; wallet: string }, lamports: bigint) {
  const intent = await game.createIntent(u, 'BTC', 'BTC', 'up', lamports.toString());
  const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
  return { intent, sig, res: await game.confirmIntent(u, intent.intentId, sig) };
}

describe('tier USD clamp', () => {
  it('usdCents values lamports exactly at a print', () => {
    const p = { price: 150_00000000n, conf: 0n, expo: -8, publishTime: 0 }; // $150.00
    expect(SolGame.usdCents(SOL, p)).toBe(15_000n);
    expect(SolGame.usdCents(SOL / 2n, p)).toBe(7_500n);
    expect(SolGame.usdCents(1n, p)).toBe(0n); // 1 lamport floors to 0 cents
    const p2 = { price: 15_000n, conf: 0n, expo: -2, publishTime: 0 }; // also $150.00
    expect(SolGame.usdCents(SOL, p2)).toBe(15_000n);
  });

  it('rejects a stake worth more than $50 at intent time; exactly $50 passes', async () => {
    setSolUsd(100, Math.floor(now / 1000)); // 1 SOL = $100
    const a = user(1);
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL))).rejects.toThrow(/tier limit/);
    const ok = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL / 2n)); // $50.00 exactly
    expect(ok.intentId).toBeTruthy();
  });

  it('rejects at intent time once the day total passes $50 across rounds', async () => {
    setSolUsd(25, Math.floor(now / 1000)); // 1 SOL = $25
    const a = user(1);
    expect((await stake(a, SOL)).res.status).toBe('accepted'); // $25
    now = T0 + 31 * 60_000;
    setSolUsd(25, Math.floor(now / 1000));
    expect((await stake(a, SOL)).res.status).toBe('accepted'); // $50 total — at the cap, allowed
    now = T0 + 61 * 60_000;
    setSolUsd(25, Math.floor(now / 1000));
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL))).rejects.toThrow(/daily tier limit/); // would be $75
  });

  it('re-values at confirm: a price spike before landing refunds with usd_tx_cap', async () => {
    setSolUsd(10, Math.floor(now / 1000)); // intent at $10/SOL: 1 SOL = $10, fine
    const a = user(1);
    const intent = await game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL));
    setSolUsd(100, Math.floor(now / 1000) + 30); // spike: now worth $100
    const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
    const res = await game.confirmIntent(a, intent.intentId, sig);
    expect(res).toMatchObject({ status: 'refund_queued', reason: 'usd_tx_cap' });
    const bets = await db.query(`SELECT count(*) AS n FROM uod_bets`);
    expect(Number((bets.rows[0] as { n: unknown }).n)).toBe(0);
  });

  it('fails closed when no SOL/USD print exists', async () => {
    const a = user(1);
    await expect(game.createIntent(a, 'BTC', 'BTC', 'up', String(SOL / 10n))).rejects.toThrow(/tier cap cannot be verified/);
  });

  it('clamp disabled (caps 0) needs no print and applies no USD limit', async () => {
    const off = new SolGame(db, testConfig({ tierUsdTxCapCents: 0n, tierUsdDailyCapCents: 0n }), {
      rpc: chain,
      prices,
      now: () => now,
    });
    const ok = await off.createIntent(user(9), 'BTC', 'BTC', 'up', String(SOL));
    expect(ok.intentId).toBeTruthy();
  });

  it('publicConfig exposes the tier caps for the client', () => {
    const pub = game.publicConfig();
    expect(pub.tierUsdTxCapCents).toBe('5000');
    expect(pub.tierUsdDailyCapCents).toBe('5000');
  });
});
