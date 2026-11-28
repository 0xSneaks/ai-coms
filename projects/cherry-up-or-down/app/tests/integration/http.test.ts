import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { generateKeyPair, exportJWK, SignJWT, type KeyLike } from 'jose';
import { createHandler, resetRateLimits } from '../../server/sol/http';
import { verifyCherryUser } from '../../server/auth';
import { SolGame } from '../../server/sol/service';
import { addr, FakeChain, FakePrices, testConfig, testDb } from '../support/harness';

const T0 = 1_800_000_000_000;
let priv: KeyLike, jwks: { keys: unknown[] }, otherPriv: KeyLike;
let server: Server, base: string, chain: FakeChain, game: SolGame;
const cfg = testConfig({ appIds: { hub: 'app-hub', BTC: 'app-btc' } });
const SIGNER = 's'.repeat(40);
const wallet = addr();

async function token(claims: Record<string, unknown> = {}, key: KeyLike = priv, exp = 300) {
  return new SignJWT({ iss: 'https://chat.cherry.fun', sub: wallet, app_id: 'app-btc', aud: 'app-btc', room_id: 'r', jti: Math.random().toString(), cherry_id: 'cid-1', ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + exp)
    .sign(key);
}
async function call(path: string, opts: { token?: string; listing?: string; body?: unknown; auth?: string } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.auth) headers.authorization = opts.auth;
  if (opts.listing) headers['x-uod-listing'] = opts.listing;
  const r = await fetch(base + path, { method: opts.body ? 'POST' : 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  return { status: r.status, body: (await r.json().catch(() => null)) as Record<string, unknown> };
}

beforeAll(async () => {
  const kp = await generateKeyPair('RS256');
  priv = kp.privateKey;
  otherPriv = (await generateKeyPair('RS256')).privateKey;
  const jwk = await exportJWK(kp.publicKey);
  jwks = { keys: [{ ...jwk, kid: 'k1', alg: 'RS256' }] };
  chain = new FakeChain();
  game = new SolGame(await testDb(), cfg, { rpc: chain, prices: new FakePrices(), now: () => T0 + 60_000 });
  const handle = createHandler({ game, signerToken: SIGNER, verify: (t, a) => verifyCherryUser(t, a, { jwks: jwks as never }), now: () => T0 });
  server = createServer((req, res) => void handle(req, res).then((h) => { if (!h) { res.writeHead(404); res.end('{}'); } }));
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
beforeEach(() => resetRateLimits());
afterAll(() => server.close());

describe('auth on SOL routes', () => {
  it('valid token → wallet comes from verified claims (payment_wallet ?? sub)', async () => {
    const r = await call('/api/sol/me', { token: await token(), listing: 'BTC' });
    expect(r.status).toBe(200);
    expect(r.body.wallet).toBe(wallet);
    const pw = addr();
    const r2 = await call('/api/sol/me', { token: await token({ payment_wallet: pw }), listing: 'BTC' });
    expect(r2.body.wallet).toBe(pw);
  });
  it('tampered token (payload edited, signature kept) → 401', async () => {
    const t = await token();
    const [h, p, s] = t.split('.');
    const payload = JSON.parse(Buffer.from(p!, 'base64url').toString());
    payload.cherry_id = 'someone-else';
    const forged = `${h}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${s}`;
    expect((await call('/api/sol/me', { token: forged, listing: 'BTC' })).status).toBe(401);
  });
  it('token signed by an unknown key → 401', async () => {
    expect((await call('/api/sol/me', { token: await token({}, otherPriv), listing: 'BTC' })).status).toBe(401);
  });
  it('token for another app (aud mismatch) → 401', async () => {
    expect((await call('/api/sol/me', { token: await token({ aud: 'app-eth', app_id: 'app-eth' }), listing: 'BTC' })).status).toBe(401);
  });
  it('expired token → 401; missing token → 401', async () => {
    expect((await call('/api/sol/me', { token: await token({}, priv, -60), listing: 'BTC' })).status).toBe(401);
    expect((await call('/api/sol/me', { listing: 'BTC' })).status).toBe(401);
  });
  it('unknown / unconfigured listing → 400 / 404', async () => {
    expect((await call('/api/sol/me', { token: await token(), listing: 'nope' })).status).toBe(400);
    expect((await call('/api/sol/me', { token: await token(), listing: 'ETH' })).status).toBe(404);
  });
  it('body-supplied identity/wallet is ignored: intent is built for the verified wallet', async () => {
    const r = await call('/api/sol/intent', { token: await token(), listing: 'BTC', body: { asset: 'BTC', side: 'up', lamports: '50000000', wallet: addr(), userKey: 'evil' } });
    expect(r.status).toBe(200);
    const { decodeTx } = await import('../support/harness');
    expect(decodeTx(String(r.body.transaction)).keys[0]).toBe(wallet);
  });
  it('confirm with a garbage signature → 400; oversized body → 400', async () => {
    const t = await token();
    expect((await call('/api/sol/confirm', { token: t, listing: 'BTC', body: { intentId: '00000000-0000-4000-8000-000000000000', signature: 'x' } })).status).toBe(400);
    expect((await call('/api/sol/intent', { token: t, listing: 'BTC', body: { pad: 'x'.repeat(10_000) } })).status).toBe(400);
  });
  it('rate limit → 429', async () => {
    const t = await token();
    let last = 0;
    for (let i = 0; i < 40; i++) last = (await call('/api/sol/me', { token: t, listing: 'BTC' })).status;
    expect(last).toBe(429);
  });
});

describe('internal payout-signer routes', () => {
  it('require the signer bearer token', async () => {
    expect((await call('/internal/sol/jobs')).status).toBe(403);
    expect((await call('/internal/sol/jobs', { auth: 'Bearer wrong' })).status).toBe(403);
    expect((await call('/internal/sol/jobs', { token: await token() })).status).toBe(403);
    expect((await call('/internal/sol/jobs', { auth: `Bearer ${SIGNER}` })).status).toBe(200);
  });
});

describe('feature flag off', () => {
  it('every SOL route is 404 when the game is not configured', async () => {
    const h = createHandler({ game: null });
    const s = createServer((req, res) => void h(req, res));
    await new Promise<void>((r) => s.listen(0, r));
    const r = await fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}/api/sol/config`);
    expect(r.status).toBe(404);
    s.close();
  });
});
