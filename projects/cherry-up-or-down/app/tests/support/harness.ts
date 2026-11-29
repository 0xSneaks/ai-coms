import { randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { SCHEMA, type Database, type Queryable } from '../../server/sol/db';
import { decodeBase58, encodeBase58 } from '../../server/sol/base58';
import {
  MEMO_PROGRAM_ID,
  SYSTEM_PROGRAM_ID,
  type ParsedInstruction,
  type ParsedTransaction,
  type SignatureInfo,
  type SignatureStatus,
  type SolanaRpc,
} from '../../server/sol/solana';
import { PYTH_FEED_IDS, type PriceSource, type PythPrint } from '../../server/sol/pyth';
import type { SolConfig } from '../../server/sol/config';

/** A random 32-byte address. Test-only; nothing here is a key pair. */
export const addr = (): string => encodeBase58(new Uint8Array(randomBytes(32)));

export async function testDb(): Promise<Database> {
  const pg = new PGlite();
  await pg.exec(SCHEMA);
  const wrap = (x: { query: PGlite['query'] }): Queryable => ({
    async query(sql, params) {
      const r = await x.query(sql, (params ?? []) as unknown[]);
      return { rows: r.rows as never[], rowCount: r.affectedRows ?? r.rows.length };
    },
  });
  return {
    ...wrap(pg),
    tx: (fn) => pg.transaction((t) => fn(wrap(t as unknown as { query: PGlite['query'] }))),
    close: () => pg.close(),
  };
}

function shortvec(b: Uint8Array, o: { i: number }): number {
  let v = 0, s = 0;
  for (;;) {
    const x = b[o.i++]!;
    v |= (x & 0x7f) << s;
    if (!(x & 0x80)) return v;
    s += 7;
  }
}

export type Decoded = { keys: string[]; blockhash: string; ixs: { program: string; accounts: string[]; data: Uint8Array }[] };

export function decodeTx(b64: string): Decoded {
  const b = new Uint8Array(Buffer.from(b64, 'base64'));
  const o = { i: 0 };
  const nsig = shortvec(b, o);
  o.i += 64 * nsig;
  o.i += 3;
  const nkeys = shortvec(b, o);
  const keys: string[] = [];
  for (let k = 0; k < nkeys; k++) {
    keys.push(encodeBase58(b.slice(o.i, o.i + 32)));
    o.i += 32;
  }
  const blockhash = encodeBase58(b.slice(o.i, o.i + 32));
  o.i += 32;
  const nix = shortvec(b, o);
  const ixs = [];
  for (let k = 0; k < nix; k++) {
    const p = b[o.i++]!;
    const na = shortvec(b, o);
    const accounts = Array.from(b.slice(o.i, o.i + na)).map((x) => keys[x]!);
    o.i += na;
    const nd = shortvec(b, o);
    const data = b.slice(o.i, o.i + nd);
    o.i += nd;
    ixs.push({ program: keys[p]!, accounts, data });
  }
  return { keys, blockhash, ixs };
}

function readU64(d: Uint8Array, off: number): bigint {
  let v = 0n;
  for (let i = 7; i >= 0; i--) v = (v << 8n) | BigInt(d[off + i]!);
  return v;
}

/** Turn a decoded tx into the RPC's jsonParsed view, as a validator would. */
export function toParsed(d: Decoded, slot: number, blockTime: number | null, balances: Map<string, bigint>): ParsedTransaction {
  const instructions: ParsedInstruction[] = d.ixs.map((ix) => {
    if (ix.program === SYSTEM_PROGRAM_ID && ix.data[0] === 2) {
      return {
        program: 'system',
        programId: SYSTEM_PROGRAM_ID,
        parsed: { type: 'transfer', info: { source: ix.accounts[0], destination: ix.accounts[1], lamports: Number(readU64(ix.data, 4)) } },
        accounts: ix.accounts,
      };
    }
    if (ix.program === MEMO_PROGRAM_ID) {
      return { program: 'spl-memo', programId: MEMO_PROGRAM_ID, parsed: new TextDecoder().decode(ix.data), accounts: ix.accounts };
    }
    return { program: 'unknown', programId: ix.program, accounts: ix.accounts };
  });
  const pre = d.keys.map((k) => balances.get(k) ?? 10_000_000_000n);
  const post = [...pre];
  for (const ix of instructions) {
    if (typeof ix.parsed === 'object' && ix.parsed?.type === 'transfer') {
      const amt = BigInt(ix.parsed.info.lamports as number);
      post[d.keys.indexOf(ix.parsed.info.source as string)]! -= amt;
      post[d.keys.indexOf(ix.parsed.info.destination as string)]! += amt;
    }
  }
  d.keys.forEach((k, i) => balances.set(k, post[i]!));
  return {
    slot,
    blockTime,
    err: null,
    accountKeys: d.keys,
    instructions,
    innerInstructionCount: 0,
    preBalances: pre.map(Number),
    postBalances: post.map(Number),
  };
}

/** In-memory chain: tests "sign" by landing a server-built (or tampered) tx. */
export class FakeChain implements SolanaRpc {
  txs = new Map<string, { tx: ParsedTransaction; status: SignatureStatus['confirmationStatus'] }>();
  balances = new Map<string, bigint>();
  slot = 1000;
  down = false;
  blockhash = addr();

  land(b64: string, opts: { blockTime: number; status?: SignatureStatus['confirmationStatus']; mutate?: (d: Decoded) => void; err?: unknown }): string {
    const d = decodeTx(b64);
    opts.mutate?.(d);
    const tx = toParsed(d, ++this.slot, opts.blockTime, this.balances);
    if (opts.err) tx.err = opts.err;
    const sig = encodeBase58(new Uint8Array(randomBytes(64)));
    this.txs.set(sig, { tx, status: opts.status ?? 'finalized' });
    return sig;
  }
  landParsed(tx: ParsedTransaction, status: SignatureStatus['confirmationStatus'] = 'finalized'): string {
    const sig = encodeBase58(new Uint8Array(randomBytes(64)));
    this.txs.set(sig, { tx, status });
    return sig;
  }
  async getLatestBlockhash() {
    if (this.down) throw new Error('rpc down');
    return { blockhash: this.blockhash, lastValidBlockHeight: this.slot + 150 };
  }
  async getSignatureStatus(sig: string): Promise<SignatureStatus | null> {
    if (this.down) throw new Error('rpc down');
    const t = this.txs.get(sig);
    return t ? { confirmationStatus: t.status, err: t.tx.err, slot: t.tx.slot } : null;
  }
  async getTransaction(sig: string, commitment: 'confirmed' | 'finalized' = 'finalized') {
    if (this.down) throw new Error('rpc down');
    const t = this.txs.get(sig);
    if (!t) return null;
    if (commitment === 'finalized' && t.status !== 'finalized') return null;
    return structuredClone(t.tx);
  }
  async getFinalizedHeight() {
    if (this.down) throw new Error('rpc down');
    return { blockHeight: this.slot, absoluteSlot: this.slot };
  }
  async getSignaturesForAddress(address: string): Promise<SignatureInfo[]> {
    if (this.down) throw new Error('rpc down');
    const out: SignatureInfo[] = [];
    for (const [signature, t] of this.txs) {
      if (t.status !== 'finalized') continue;
      if (t.tx.instructions.some((i) => (i.accounts ?? []).includes(address))) out.push({ signature, err: t.tx.err, blockTime: t.tx.blockTime });
    }
    return out;
  }
}

export class FakePrices implements PriceSource {
  prints = new Map<string, PythPrint>();
  down = false;
  feedFor(asset: Parameters<PriceSource['feedFor']>[0]): string {
    return PYTH_FEED_IDS[asset];
  }
  set(feed: string, sec: number, price: bigint, opts: Partial<PythPrint> = {}) {
    this.prints.set(`${feed}:${sec}`, { price, conf: price / 10_000n, expo: -8, publishTime: sec, ...opts });
  }
  async priceAt(feed: string, sec: number) {
    if (this.down) throw new Error('hermes down');
    return this.prints.get(`${feed}:${sec}`) ?? null;
  }
  async latest(feedIds: string[]) {
    const out: Record<string, PythPrint> = {};
    for (const f of feedIds) {
      let best: PythPrint | undefined;
      for (const [key, p] of this.prints) {
        if (key.startsWith(`${f}:`) && (!best || p.publishTime > best.publishTime)) best = p;
      }
      if (best) out[f] = best;
    }
    return out;
  }
}

export function testConfig(over: Partial<SolConfig> = {}): SolConfig {
  return {
    enabled: true,
    cluster: 'devnet',
    rpcUrl: 'https://api.devnet.solana.com',
    treasury: addr(),
    appIds: { hub: 'app-hub', BTC: 'app-btc', ETH: 'app-eth' },
    assets: ['BTC', 'ETH'],
    priceSource: 'coinbase',
    pythApiKey: null,
    databaseUrl: null,
    feeBps: 500,
    tiePolicy: 'refund',
    minPlayers: 2,
    winnerNeverLoses: true,
    minBetLamports: 10_000_000n,
    maxBetLamports: 1_000_000_000n,
    dailyCapLamports: 5_000_000_000n,
    // Tier clamp off in the shared test config; usd-clamp.test.ts enables it.
    tierUsdTxCapCents: 0n,
    tierUsdDailyCapCents: 0n,
    roundPoolCapLamports: 250_000_000_000n,
    roundMs: 30 * 60_000,
    betMs: 20 * 60_000,
    intentTtlSec: 90,
    lockGuardSec: 15,
    priceMaxStaleSec: 5,
    priceMaxConfBps: 50,
    priceMaxSpreadBps: 50,
    priceSampleMs: 1_000,
    settleGraceSec: 60,
    ...over,
  };
}

export { decodeBase58 };
