/**
 * LOCAL DEMO ONLY — `npm run sol:dev`. In-memory Postgres (PGlite), a FAKE
 * chain and FAKE prices; no network, no funds, no keys. Accepts the literal
 * bearer token "dev" so the UI can be exercised outside Cherry. Never deploy
 * this file; production entry is server/sol/main.ts.
 */
import { createServer } from 'node:http';
import { SolGame } from './service';
import { createHandler } from './http';
import { addr, FakeChain, FakePrices, testConfig, testDb } from '../../tests/support/harness';
import type { VerifiedCherryUser } from '../auth';

async function main() {
  const db = await testDb();
  const chain = new FakeChain();
  const cfg = testConfig({ appIds: { hub: 'dev-hub', BTC: 'dev-btc' }, assets: ['BTC', 'ETH', 'SOL'], roundMs: 15 * 60_000, betMs: 14 * 60_000, lockGuardSec: 5 }); // dev: long betting phase so the UI can be exercised
  const game = new SolGame(db, cfg, { rpc: chain, prices: new FakePrices(), now: Date.now });
  // Seed a few simulated players into the current BTC window.
  for (const [i, side, sol] of [[1, 'up', '0.25'], [2, 'down', '0.5'], [3, 'up', '0.1'], [4, 'down', '0.05']] as const) {
    const u = { userKey: `sim-${i}`, wallet: addr() };
    try {
      const it = await game.createIntent(u, 'BTC', 'BTC', side, String(BigInt(Math.round(Number(sol) * 1e9))));
      await game.confirmIntent(u, it.intentId, chain.land(it.transaction, { blockTime: Math.floor(Date.now() / 1000) }));
    } catch (e) {
      console.warn('seed skipped:', (e as Error).message);
    }
  }
  const devWallet = addr();
  const handle = createHandler({
    game,
    allowedOrigins: ['http://127.0.0.1:5173'],
    verify: async (t, appId) => {
      if (t !== 'dev') throw new Error('dev server accepts only the "dev" token');
      return { userKey: 'dev-user', cherryId: 'dev-user', sub: devWallet, appId, roomId: 'dev', claims: { sub: devWallet, aud: appId } } as unknown as VerifiedCherryUser;
    },
  });
  createServer((req, res) => void handle(req, res).then((h) => { if (!h) { res.writeHead(404); res.end(); } })).listen(8787, '127.0.0.1');
  console.log('[uod-sol dev] fake chain on http://127.0.0.1:8787 (no funds, no keys)');
}
void main();
