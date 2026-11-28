/**
 * Coinbase Exchange price source — the settlement source of truth.
 *
 * Coinbase's public API is keyless and has NO historical price lookup, so
 * this source works differently from Hermes: a background sampler polls the
 * ticker for every open product (~1s) and STORES each print in Postgres as
 * it occurs (price, trade_id, trade time, sampled_at, bid/ask spread).
 * Settlement reads the stored lock/end prints back — the stored print IS
 * the settlement proof. If no stored print exists for lock or end, the
 * caller voids the round (fail-closed); a price is never reconstructed
 * after the fact.
 *
 * Coinbase has no confidence interval: the sanity gate is the ticker's
 * bid/ask spread in bps (see checkPrint in pyth.ts, UOD_PRICE_MAX_SPREAD_BPS).
 */
import type { Asset } from '../../src/config/pairs';
import { big, type Database } from './db';
import type { PriceSource, PythPrint } from './pyth';

export const COINBASE_PRODUCTS: Record<Asset, string> = {
  BTC: 'BTC-USD',
  ETH: 'ETH-USD',
  SOL: 'SOL-USD',
  ZEC: 'ZEC-USD',
  XRP: 'XRP-USD',
  NEAR: 'NEAR-USD',
  HYPE: 'HYPE-USD',
  DOGE: 'DOGE-USD',
  BNB: 'BNB-USD',
};

export type StoredPrint = {
  product: string;
  tradeId: string;
  price: bigint;
  expo: number;
  spreadBps: number;
  tradeTimeSec: number;
  sampledAtMs: number;
};

export interface PricePrintStore {
  put(p: StoredPrint): Promise<void>;
  /** First stored print with trade_time >= unixSec (the print that proves that instant). */
  atOrAfter(product: string, unixSec: number): Promise<StoredPrint | null>;
  latest(product: string): Promise<StoredPrint | null>;
}

/** Postgres-backed print store (uod_price_prints). */
export class DbPricePrintStore implements PricePrintStore {
  constructor(private readonly db: Database) {}

  async put(p: StoredPrint): Promise<void> {
    await this.db.query(
      `INSERT INTO uod_price_prints (product, trade_id, price, expo, spread_bps, trade_time, sampled_ms)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (product, trade_id) DO NOTHING`,
      [p.product, p.tradeId, p.price.toString(), p.expo, p.spreadBps, p.tradeTimeSec, p.sampledAtMs],
    );
  }

  private row(r: Record<string, unknown>): StoredPrint {
    return {
      product: String(r.product),
      tradeId: String(r.trade_id),
      price: big(r.price),
      expo: Number(r.expo),
      spreadBps: Number(r.spread_bps),
      tradeTimeSec: Number(big(r.trade_time)),
      sampledAtMs: Number(big(r.sampled_ms)),
    };
  }

  async atOrAfter(product: string, unixSec: number): Promise<StoredPrint | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM uod_price_prints WHERE product = $1 AND trade_time >= $2 ORDER BY trade_time, sampled_ms LIMIT 1`,
      [product, unixSec],
    );
    return r.rows[0] ? this.row(r.rows[0]) : null;
  }

  async latest(product: string): Promise<StoredPrint | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM uod_price_prints WHERE product = $1 ORDER BY trade_time DESC, sampled_ms DESC LIMIT 1`,
      [product],
    );
    return r.rows[0] ? this.row(r.rows[0]) : null;
  }
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
const COINBASE = 'https://api.exchange.coinbase.com';
/** Prices are stored scaled by 10^8, like the Pyth prints they replace. */
const EXPO = -8;

type Ticker = { trade_id?: unknown; price?: unknown; bid?: unknown; ask?: unknown; time?: unknown };

/** Parse a decimal string to a bigint scaled by 10^-EXPO (truncating, never rounding). */
export function parseScaledDecimal(v: unknown): bigint | null {
  if (typeof v !== 'string' || !/^\d+(\.\d+)?$/.test(v)) return null;
  const [w, f = ''] = v.split('.');
  const scale = -EXPO;
  return BigInt(w!) * 10n ** BigInt(scale) + BigInt((f + '0'.repeat(scale)).slice(0, scale) || '0');
}

/** Ticker JSON → stored print, or null when the ticker is unusable. */
export function tickerToPrint(product: string, t: Ticker, sampledAtMs: number): StoredPrint | null {
  const price = parseScaledDecimal(t.price);
  const bid = parseScaledDecimal(t.bid);
  const ask = parseScaledDecimal(t.ask);
  const tradeTimeSec = typeof t.time === 'string' ? Math.floor(Date.parse(t.time) / 1000) : NaN;
  if (price === null || bid === null || ask === null || price <= 0n || ask < bid) return null;
  if (t.trade_id === undefined || t.trade_id === null || !Number.isInteger(tradeTimeSec)) return null;
  const mid = (bid + ask) / 2n;
  if (mid <= 0n) return null;
  const spreadBps = Number(((ask - bid) * 10_000n) / mid);
  return { product, tradeId: String(t.trade_id), price, expo: EXPO, spreadBps, tradeTimeSec, sampledAtMs };
}

function toPrint(p: StoredPrint): PythPrint {
  return {
    price: p.price,
    conf: 0n, // sampled prints are gated on spread, not conf (see checkPrint)
    expo: p.expo,
    publishTime: p.tradeTimeSec,
    spreadBps: p.spreadBps,
    tradeId: p.tradeId,
    sampledAtMs: p.sampledAtMs,
  };
}

export class CoinbasePriceSource implements PriceSource {
  private timer: ReturnType<typeof setInterval> | null = null;
  private sampling = false;

  constructor(
    private readonly store: PricePrintStore,
    private readonly opts: {
      fetchFn?: FetchFn;
      base?: string;
      now?: () => number;
      sampleMs?: number;
      onError?: (e: unknown) => void;
    } = {},
  ) {}

  feedFor(asset: Asset): string {
    return COINBASE_PRODUCTS[asset];
  }

  private async fetchTicker(product: string): Promise<StoredPrint | null> {
    const fetchFn = this.opts.fetchFn ?? fetch;
    const res = await fetchFn(`${this.opts.base ?? COINBASE}/products/${product}/ticker`, {
      headers: { accept: 'application/json', 'user-agent': 'uod-sol/1.0' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`coinbase http ${res.status}`);
    const body = (await res.json()) as Ticker;
    return tickerToPrint(product, body, (this.opts.now ?? Date.now)());
  }

  /** Sample one product once and store the print. Returns the stored print. */
  async sampleOnce(product: string): Promise<StoredPrint | null> {
    const print = await this.fetchTicker(product);
    if (print) await this.store.put(print);
    return print;
  }

  /** Background sampler: poll every product on an interval until stop(). */
  start(products: string[]): void {
    if (this.timer) return;
    const tick = async () => {
      if (this.sampling) return;
      this.sampling = true;
      try {
        for (const p of products) {
          try {
            await this.sampleOnce(p);
          } catch (e) {
            this.opts.onError?.(e);
          }
        }
      } finally {
        this.sampling = false;
      }
    };
    void tick();
    this.timer = setInterval(tick, this.opts.sampleMs ?? 1_000);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async priceAt(product: string, unixSec: number): Promise<PythPrint | null> {
    const p = await this.store.atOrAfter(product, unixSec);
    return p ? toPrint(p) : null;
  }

  async latest(products: string[]): Promise<Record<string, PythPrint>> {
    const out: Record<string, PythPrint> = {};
    for (const product of products) {
      const p = await this.store.latest(product);
      if (p) out[product] = toPrint(p);
    }
    return out;
  }
}
