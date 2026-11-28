import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createHandler, type Verifier } from '../../server/sol/http';
import { SolGame } from '../../server/sol/service';
import { type Database } from '../../server/sol/db';
import { addr, FakeChain, FakePrices, testConfig, testDb } from '../support/harness';

const wallet = addr();
const paymentWallet = addr();
const mockSignerBearer = 'fixture-payout-identity-not-a-real-credential';
const now = 1_800_000_060_000;
let server: Server;
let base: string;
let db: Database;

const verify = vi.fn<Verifier>(async (fixture, appId) => ({
  userKey: 'fixture-user',
  cherryId: 'fixture-user',
  sub: wallet,
  appId,
  roomId: 'fixture-room',
  claims: {
    app_id: appId,
    sub: wallet,
    aud: fixture === 'no-audience' ? undefined : fixture === 'other-audience' ? 'other-app' : appId,
    payment_wallet: fixture === 'bad-wallet' ? '' : paymentWallet,
    iss: 'fixture',
    origin: 'https://fixture.invalid',
    user: { display_name: 'Fixture', avatar_url: '' },
    room: { title: 'Fixture room', member_count: 1 },
    room_id: 'fixture-room',
    iat: 0,
    exp: 1,
    jti: 'fixture',
  },
}));

beforeAll(async () => {
  db = await testDb();
  const game = new SolGame(db, testConfig(), { rpc: new FakeChain(), prices: new FakePrices(), now: () => now });
  const handle = createHandler({ game, verify, signerToken: mockSignerBearer });
  server = createServer((req, res) => { void handle(req, res); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await db.close();
});

function me(fixture: string) {
  return fetch(`${base}/api/sol/me`, {
    headers: { authorization: `Bearer ${fixture}`, 'x-uod-listing': 'BTC' },
  });
}

describe('SOL HTTP policy (stub verifier)', () => {
  it('checks the configured listing audience and rejects absent and wrong audiences', async () => {
    expect((await me('no-audience')).status).toBe(401);
    expect((await me('other-audience')).status).toBe(401);
    expect(verify).toHaveBeenCalledWith('no-audience', 'app-btc');
  });

  it('uses the verified payment wallet and rejects a malformed wallet', async () => {
    const response = await me('valid');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ wallet: paymentWallet });
    expect((await me('bad-wallet')).status).toBe(401);
  });

  it('restricts signer routes to the signer bearer and exposes manual-review jobs', async () => {
    const url = `${base}/internal/sol/jobs?status=manual_review`;
    expect((await fetch(url)).status).toBe(403);
    const response = await fetch(url, { headers: { authorization: `Bearer ${mockSignerBearer}` } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ jobs: [] });
  });
});
