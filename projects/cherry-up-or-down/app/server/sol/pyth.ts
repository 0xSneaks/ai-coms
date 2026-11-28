/**
 * Server-side Pyth Hermes reads for settlement. The API key comes from the
 * host environment only (PYTH_API_KEY, or VITE_PYTH_API_KEY as a fallback
 * so one secret can serve both); it is never committed and never logged.
 *
 * Stale-price breaker: a print is usable only if its publish_time is within
 * `maxStaleSec` of the target instant AND conf/|price| ≤ maxConfBps. Any
 * failure → the caller VOIDS the round and refunds everyone. We never invent
 * or interpolate a price.
 */
export type PythPrint = { price: bigint; conf: bigint; expo: number; publishTime: number };
export type PriceCheck = { ok: true; print: PythPrint } | { ok: false; reason: string };

export interface PriceSource {
  /** First print at or after `unixSec` for the feed (Hermes /v2/updates/price/{t}). */
  priceAt(feedId: string, unixSec: number): Promise<PythPrint | null>;
  latest(feedIds: string[]): Promise<Record<string, PythPrint>>;
}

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

export function checkPrint(
  print: PythPrint | null,
  targetSec: number,
  maxStaleSec: number,
  maxConfBps: number,
): PriceCheck {
  if (!print) return { ok: false, reason: 'missing' };
  if (print.price <= 0n) return { ok: false, reason: 'non_positive' };
  if (Math.abs(print.publishTime - targetSec) > maxStaleSec) return { ok: false, reason: 'stale' };
  if (print.conf * 10_000n > print.price * BigInt(maxConfBps)) return { ok: false, reason: 'wide_confidence' };
  return { ok: true, print };
}

export function readPythServerKey(env: Record<string, string | undefined>): string | undefined {
  const k = env.PYTH_API_KEY?.trim() || env.VITE_PYTH_API_KEY?.trim();
  return k || undefined;
}
