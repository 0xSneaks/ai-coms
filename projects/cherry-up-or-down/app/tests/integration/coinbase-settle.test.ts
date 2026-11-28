import { describe, it, expect, beforeEach } from 'vitest';
import { SolGame } from '../../server/sol/service';
import { CoinbasePriceSource, DbPricePrintStore } from '../../server/sol/coinbase';
import { addr, FakeChain, testConfig, testDb } from '../support/harness';
import type { Database } from '../../server/sol/db';

const T0 = 1_800_000_000_000;
const LOCK = T0 + 20 * 60_000;
const END = T0 + 30 * 60_000;
const SOL = 1_000_000_000n;

let db: Database, chain: FakeChain, game: SolGame, now: number;
let src: CoinbasePriceSource;
let tradeId = 0;
let ticker = { price: '100.00', bid: '99.99', ask: '100.01' };
const cfg = testConfig();
const user = (n: number) => ({ userKey: `cherry-${n}`, wallet: addr() });

beforeEach(async () => {
  db = await testDb();
  chain = new FakeChain();
  now = T0 + 60_000;
  tradeId = 0;
  ticker = { price: '100.00', bid: '99.99', ask: '100.01' };
  const fetchFn = (): Promise<Response> => Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ ...ticker, trade_id: ++tradeId, time: new Date(now).toISOString() }),
  } as Response);
  src = new CoinbasePriceSource(new DbPricePrintStore(db), { fetchFn, now: () => now });
  game = new SolGame(db, cfg, { rpc: chain, prices: src, now: () => now });
});

async function stake(u: { userKey: string; wallet: string }, side: 'up' | 'down') {
  const intent = await game.createIntent(u, 'BTC', 'BTC', side, String(SOL));
  const sig = chain.land(intent.transaction, { blockTime: Math.floor(now / 1000) });
  expect((await game.confirmIntent(u, intent.intentId, sig)).status).toBe('accepted');
}
async function jobs() {
  return (await db.query<{ kind: string; lamports: unknown; to_wallet: string }>(`SELECT kind, lamports, to_wallet FROM uod_payout_jobs ORDER BY id`)).rows
    .map((j) => ({ ...j, lamports: BigInt(String(j.lamports)) }));
}

describe('Coinbase settlement (sampled + stored prints)', () => {
  it('strike at lock and settle at end both come from stored Coinbase prints', async () => {
    const a = user(1), b = user(2);
    await stake(a, 'up');
    await stake(b, 'down');
    now = LOCK;
    await src.sampleOnce('BTC-USD'); // strike print: $100.00, trade 1
    now = END;
    ticker = { price: '101.00', bid: '100.99', ask: '101.01' };
    await src.sampleOnce('BTC-USD'); // settle print: $101.00, trade 2
    now = END + 61_000;
    expect(await game.settleDue()).toEqual([`BTC:${T0}`]);
    const r = await db.query<Record<string, unknown>>(`SELECT status, outcome, lock_price, settle_price, lock_trade_id, settle_trade_id, lock_sampled_ms, settle_sampled_ms FROM uod_rounds`);
    expect(r.rows[0]).toMatchObject({
      status: 'settled',
      outcome: 'up',
      lock_price: '10000000000',
      settle_price: '10100000000',
      lock_trade_id: '1',
      settle_trade_id: '2',
    });
    expect(String(r.rows[0]!.lock_sampled_ms)).toBe(String(LOCK));
    expect(String(r.rows[0]!.settle_sampled_ms)).toBe(String(END));
    const j = await jobs();
    expect(j).toHaveLength(1);
    expect(j[0]).toMatchObject({ kind: 'payout', to_wallet: a.wallet, lamports: 1_900_000_000n });
  });

  it('missing end print → round voids and everyone is refunded (fail-closed)', async () => {
    await stake(user(1), 'up');
    await stake(user(2), 'down');
    now = LOCK;
    await src.sampleOnce('BTC-USD'); // only the strike is ever sampled
    now = END + 61_000;
    await game.settleDue();
    const r = await db.query<{ status: string; reason: string }>(`SELECT status, reason FROM uod_rounds`);
    expect(r.rows[0]).toMatchObject({ status: 'void', reason: 'price_settle_missing' });
    const j = await jobs();
    expect(j).toHaveLength(2);
    expect(j.every((x) => x.kind === 'refund' && x.lamports === SOL)).toBe(true);
  });

  it('wide bid/ask spread at lock → round voids with price_lock_wide_spread', async () => {
    await stake(user(1), 'up');
    await stake(user(2), 'down');
    now = LOCK;
    ticker = { price: '100.00', bid: '99.00', ask: '101.00' }; // ~200bps spread > 50bps gate
    await src.sampleOnce('BTC-USD');
    now = END;
    ticker = { price: '101.00', bid: '100.99', ask: '101.01' };
    await src.sampleOnce('BTC-USD');
    now = END + 61_000;
    await game.settleDue();
    const r = await db.query<{ status: string; reason: string }>(`SELECT status, reason FROM uod_rounds`);
    expect(r.rows[0]).toMatchObject({ status: 'void', reason: 'price_lock_wide_spread' });
    expect((await jobs()).every((x) => x.kind === 'refund')).toBe(true);
  });
});
