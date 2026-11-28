import { describe, it, expect, afterEach } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createHandler } from '../../server/sol/http';
import { SolGame } from '../../server/sol/service';
import { FakeChain, FakePrices, testConfig, testDb } from '../support/harness';

let server: Server | null = null;
afterEach(async () => {
  await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
  server = null;
});

async function serve(handle: ReturnType<typeof createHandler>): Promise<string> {
  server = createServer((req, res) => void handle(req, res).then((h) => { if (!h) { res.writeHead(404); res.end('{}'); } }));
  await new Promise<void>((r) => server!.listen(0, r));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

describe('GET /api/health', () => {
  it('answers 200 with SOL disabled (play-credits mode)', async () => {
    const base = await serve(createHandler({
      game: null,
      health: { cluster: 'devnet', assets: ['BTC'], priceSource: 'coinbase' },
    }));
    const r = await fetch(`${base}/api/health`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, solEnabled: false, cluster: 'devnet', assets: ['BTC'], priceSource: 'coinbase' });
    // SOL routes stay off.
    const off = await fetch(`${base}/api/sol/config`);
    expect(off.status).toBe(404);
  });

  it('reports live config + sweep backlog when SOL is enabled', async () => {
    const db = await testDb();
    const game = new SolGame(db, testConfig(), { rpc: new FakeChain(), prices: new FakePrices(), now: Date.now });
    const base = await serve(createHandler({ game }));
    const r = await fetch(`${base}/api/health`);
    expect(r.status).toBe(200);
    const body = await r.json() as Record<string, unknown>;
    expect(body).toMatchObject({ ok: true, solEnabled: true, cluster: 'devnet', priceSource: 'coinbase' });
    expect(body.assets).toEqual(['BTC', 'ETH']);
    expect(body.sweepBacklog).toEqual({ pending: 0, recovery: 0 });
    await db.close();
  });
});
