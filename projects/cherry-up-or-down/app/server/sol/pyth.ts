/**
 * Price sources for settlement, behind one interface. The DEFAULT source is
 * Coinbase Exchange (see coinbase.ts): keyless, sampled continuously and
 * stored server-side. Hermes (Pyth) remains available behind
 * UOD_PRICE_SOURCE=hermes; its API key comes from the host environment only
 * (PYTH_API_KEY, or VITE_PYTH_API_KEY as a fallback so one secret can serve
 * both); it is never committed and never logged.
 *
 * Stale-price breaker: a print is usable only if its publish time is within
 * `maxStaleSec` of the target instant AND it passes its sanity gate —
 * conf/|price| ≤ maxConfBps for Hermes prints, bid/ask spread ≤
 * maxSpreadBps for sampled (Coinbase) prints. Any failure → the caller
 * VOIDS the round and refunds everyone. We never invent or interpolate a
 * price.
 */
export type PythPrint = {
  price: bigint;
  conf: bigint;
  expo: number;
  publishTime: number;
  /** Sampled prints only: bid/ask spread of the source ticker, in bps. */
  spreadBps?: number;
  /** Sampled prints only: the source trade that proved this price. */
  tradeId?: string;
  /** Sampled prints only: when the server sampled the print (epoch ms). */
  sampledAtMs?: number;
};
export type PriceCheck = { ok: true; print: PythPrint } | { ok: false; reason: string };

export interface PriceSource {
  /** The feed identifier this source uses for an asset (Pyth id or Coinbase product). */
  feedFor(asset: Asset): string;
  /** First print at or after `unixSec` for the feed. */
  priceAt(feedId: string, unixSec: number): Promise<PythPrint | null>;
  latest(feedIds: string[]): Promise<Record<string, PythPrint>>;
  /** Optional background sampler lifecycle (sampled sources only). */
  start?(products: string[]): void;
  stop?(): void;
}

import { PAIRS, type Asset } from '../../src/config/pairs';

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;
const HERMES = 'https://hermes.pyth.network';

function parsePrint(p: { price: string; conf: string; expo: number; publish_time: number }): PythPrint | null {
  try {
    const price = BigInt(p.price);
    const conf = BigInt(p.conf);
    if (!Number.isInteger(p.expo) || !Number.isInteger(p.publish_time)) return null;
    return { price, conf, expo: p.expo, publishTime: p.publish_time };
  } catch {
    return null;
  }
}

export class HermesPriceSource implements PriceSource {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: FetchFn = fetch,
    private readonly base = HERMES,
  ) {
    if (!apiKey || !apiKey.trim()) throw new Error('PYTH_API_KEY is required for SOL stakes (Hermes requires a key)');
  }

  feedFor(asset: Asset): string {
    return PAIRS[asset].pythId;
  }

  private async get(path: string): Promise<{ parsed?: Array<{ id: string; price: { price: string; conf: string; expo: number; publish_time: number } }> }> {
    const res = await this.fetchFn(`${this.base}${path}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`hermes http ${res.status}`);
    return (await res.json()) as never;
  }

  async priceAt(feedId: string, unixSec: number): Promise<PythPrint | null> {
    const body = await this.get(`/v2/updates/price/${unixSec}?ids[]=${feedId}&parsed=true`);
    const item = (body.parsed ?? []).find((x) => x.id.replace(/^0x/, '') === feedId);
    return item ? parsePrint(item.price) : null;
  }

  async latest(feedIds: string[]): Promise<Record<string, PythPrint>> {
    const ids = feedIds.map((i) => `ids[]=${i}`).join('&');
    const body = await this.get(`/v2/updates/price/latest?${ids}&parsed=true`);
    const out: Record<string, PythPrint> = {};
    for (const item of body.parsed ?? []) {
      const p = parsePrint(item.price);
      if (p) out[item.id.replace(/^0x/, '')] = p;
    }
    return out;
  }
}

export type PriceGates = {
  maxStaleSec: number;
  /** Hermes prints: max conf/|price| in bps. */
  maxConfBps: number;
  /** Sampled (Coinbase) prints: max bid/ask spread in bps. */
  maxSpreadBps: number;
};

export function checkPrint(print: PythPrint | null, targetSec: number, gates: PriceGates): PriceCheck {
  if (!print) return { ok: false, reason: 'missing' };
  if (print.price <= 0n) return { ok: false, reason: 'non_positive' };
  if (Math.abs(print.publishTime - targetSec) > gates.maxStaleSec) return { ok: false, reason: 'stale' };
  if (print.spreadBps !== undefined) {
    // Sampled print: the sanity gate is the ticker's bid/ask spread, and the
    // sample must have been taken promptly after the trade (no stale cache).
    if (print.sampledAtMs !== undefined && print.sampledAtMs - print.publishTime * 1000 > gates.maxStaleSec * 1000) {
      return { ok: false, reason: 'stale' };
    }
    if (print.spreadBps > gates.maxSpreadBps) return { ok: false, reason: 'wide_spread' };
  } else if (print.conf * 10_000n > print.price * BigInt(gates.maxConfBps)) {
    return { ok: false, reason: 'wide_confidence' };
  }
  return { ok: true, print };
}

export function readPythServerKey(env: Record<string, string | undefined>): string | undefined {
  const k = env.PYTH_API_KEY?.trim() || env.VITE_PYTH_API_KEY?.trim();
  return k || undefined;
}
