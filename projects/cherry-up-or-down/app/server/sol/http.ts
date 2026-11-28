/**
 * Framework-free HTTP layer for SOL stakes (node:http). Every player route
 * requires `Authorization: Bearer <Cherry launch token>` plus
 * `X-Uod-Listing: <hub|BTC|…>`; the token is verified against THAT
 * listing's appId from server config (never from the client). Identity is
 * `cherry_id ?? sub`; the paying wallet is `payment_wallet ?? sub` from the
 * VERIFIED claims — a body-supplied wallet or user id is never read.
 *
 * The payout-signer routes live under /internal/ and require
 * `Authorization: Bearer $UOD_SIGNER_TOKEN` (constant-time compare). Bind
 * them to a private network in production (see docs/PAYOUT-SIGNER.md).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { timingSafeEqual, createHash } from 'node:crypto';
import { verifyCherryUser, CherryAuthError, type VerifiedCherryUser } from '../auth';
import { isValidSolanaPublicKey } from './base58';
import { LISTING_IDS, type ListingId } from './config';
import { SolError, type SolGame, type SolUser } from './service';

export type Verifier = (token: string, appId: string) => Promise<VerifiedCherryUser>;

type Bucket = { tokens: number; at: number };
const buckets = new Map<string, Bucket>();
export function rateLimit(key: string, nowMs: number, perMinute = 30): boolean {
  const b = buckets.get(key) ?? { tokens: perMinute, at: nowMs };
  b.tokens = Math.min(perMinute, b.tokens + ((nowMs - b.at) / 60_000) * perMinute);
  b.at = nowMs;
  if (b.tokens < 1) {
    buckets.set(key, b);
    return false;
  }
  b.tokens -= 1;
  buckets.set(key, b);
  return true;
}
export function resetRateLimits(): void {
  buckets.clear();
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)));
}

async function readJson(req: IncomingMessage, max = 8_192): Promise<Record<string, unknown>> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > max) throw new SolError('bad_request', 'body too large');
    chunks.push(c as Buffer);
  }
  if (!chunks.length) return {};
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('x');
    return v as Record<string, unknown>;
  } catch {
    throw new SolError('bad_request', 'invalid JSON');
  }
}

const STATUS: Record<SolError['code'], number> = {
  bad_request: 400,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  pending: 202,
  unavailable: 503,
};

function safeEq(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function createHandler(opts: {
  game: SolGame | null;
  verify?: Verifier;
  signerToken?: string;
  allowedOrigins?: string[];
  now?: () => number;
  /** Static health info used when SOL is disabled (no game/config exists). */
  health?: { cluster: string | null; assets: string[]; priceSource: string | null };
}) {
  const verify: Verifier = opts.verify ?? ((t, a) => verifyCherryUser(t, a, { requireAudience: true }));
  const now = opts.now ?? Date.now;
  const origins = opts.allowedOrigins ?? [];

  async function authed(req: IncomingMessage): Promise<{ user: SolUser; listing: ListingId }> {
    const game = opts.game!;
    const listingRaw = String(req.headers['x-uod-listing'] ?? '');
    if (!(LISTING_IDS as readonly string[]).includes(listingRaw)) throw new SolError('bad_request', 'unknown listing');
    const listing = listingRaw as ListingId;
    const appId = game.appIdFor(listing);
    const h = req.headers.authorization ?? '';
    const token = h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : '';
    if (!token) throw new CherryAuthError('TOKEN_INVALID', 'missing launch token');
    const u = await verify(token, appId);
    // Keep the audience requirement at the money routes, including custom verifiers.
    const aud = u.claims.aud;
    if (aud !== appId && !(Array.isArray(aud) && aud.includes(appId))) {
      throw new CherryAuthError('TOKEN_INVALID', 'missing or invalid listing audience');
    }
    const wallet = u.claims.payment_wallet ?? u.sub;
    if (typeof wallet !== 'string' || !isValidSolanaPublicKey(wallet)) {
      throw new CherryAuthError('TOKEN_INVALID', 'invalid payment wallet');
    }
    return { user: { userKey: u.userKey, wallet }, listing };
  }

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    const url = new URL(req.url ?? '/', 'http://local');
    const path = url.pathname;
    // Health is answered even with SOL stakes OFF, so host healthchecks and
    // deploy verification work in play-credits mode too.
    if (req.method === 'GET' && path === '/api/health') {
      const g = opts.game;
      send(res, 200, {
        ok: true,
        solEnabled: !!g,
        cluster: g?.cfg.cluster ?? opts.health?.cluster ?? null,
        assets: g?.cfg.assets ?? opts.health?.assets ?? [],
        priceSource: g?.cfg.priceSource ?? opts.health?.priceSource ?? null,
        ...(g ? { sweepBacklog: await g.sweepBacklog() } : {}),
      });
      return true;
    }
    if (!path.startsWith('/api/sol/') && !path.startsWith('/internal/sol/')) return false;

    const origin = String(req.headers.origin ?? '');
    if (origin && origins.includes(origin)) {
      res.setHeader('access-control-allow-origin', origin);
      res.setHeader('vary', 'origin');
      res.setHeader('access-control-allow-headers', 'authorization, content-type, x-uod-listing');
      res.setHeader('access-control-allow-methods', 'GET, POST');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return true;
    }
    try {
      if (!opts.game) throw new SolError('not_found', 'SOL stakes are off');
      const game = opts.game;

      if (path.startsWith('/internal/sol/')) {
        const tok = opts.signerToken ?? '';
        const h = req.headers.authorization ?? '';
        if (tok.length < 32 || !h.startsWith('Bearer ') || !safeEq(h.slice(7), tok)) throw new SolError('forbidden', 'forbidden');
        if (req.method === 'GET' && path === '/internal/sol/jobs') {
          const status = url.searchParams.get('status') ?? 'queued';
          if (status !== 'queued' && status !== 'prepared' && status !== 'manual_review') {
            throw new SolError('bad_request', 'unknown payout job status');
          }
          send(res, 200, { jobs: await game.listJobs(status) });
        } else if (req.method === 'POST' && path === '/internal/sol/jobs/prepare') {
          const b = await readJson(req);
          send(res, 200, await game.preparePayout(String(b.jobId ?? '')));
        } else if (req.method === 'POST' && path === '/internal/sol/jobs/confirm') {
          const b = await readJson(req);
          send(res, 200, await game.confirmPayout(String(b.jobId ?? ''), b.signature));
        } else throw new SolError('not_found', 'not found');
        return true;
      }

      if (req.method === 'GET' && path === '/api/sol/config') {
        send(res, 200, game.publicConfig());
        return true;
      }
      const { user, listing } = await authed(req);
      if (!rateLimit(`u:${user.userKey}`, now())) {
        send(res, 429, { error: 'rate_limited', message: 'slow down' });
        return true;
      }
      if (req.method === 'GET' && path === '/api/sol/round') {
        send(res, 200, await game.roundView(String(url.searchParams.get('asset') ?? ''), user.userKey));
      } else if (req.method === 'GET' && path === '/api/sol/me') {
        send(res, 200, { wallet: user.wallet, ...(await game.history(user.userKey)) });
      } else if (req.method === 'POST' && path === '/api/sol/intent') {
        const b = await readJson(req);
        send(res, 200, await game.createIntent(user, listing, String(b.asset ?? ''), String(b.side ?? ''), b.lamports));
      } else if (req.method === 'POST' && path === '/api/sol/confirm') {
        const b = await readJson(req);
        send(res, 200, await game.confirmIntent(user, b.intentId, b.signature));
      } else {
        throw new SolError('not_found', 'not found');
      }
    } catch (e) {
      if (e instanceof SolError) send(res, STATUS[e.code], { error: e.code, message: e.message });
      else if (e instanceof CherryAuthError) send(res, 401, { error: 'unauthenticated', message: 'Cherry session could not be verified' });
      else {
        console.error('[uod-sol] internal error', e instanceof Error ? e.message : e);
        send(res, 500, { error: 'internal', message: 'internal error' });
      }
    }
    return true;
  };
}
