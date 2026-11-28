import { setTimeout as delay } from 'node:timers/promises';

/**
 * Minimal Postgres access (same `Queryable` / `tx` shape as Cherry Royale's
 * src/db). Production: node-postgres Pool via DATABASE_URL. Tests: PGlite
 * (real Postgres semantics in-process). All money columns are BIGINT
 * lamports; JS reads them back as bigint via `big()`.
 */
export interface QueryResult<R> {
  rows: R[];
  rowCount: number;
}
export interface Queryable {
  query<R = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<R>>;
}
export interface Database extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function big(v: unknown): bigint {
  if (typeof v === 'bigint') return v;
  if (typeof v === 'number' && Number.isSafeInteger(v)) return BigInt(v);
  if (typeof v === 'string' && /^-?\d+$/.test(v)) return BigInt(v);
  if (v === null || v === undefined) return 0n;
  throw new Error(`not an integer: ${String(v)}`);
}

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS uod_rounds (
  round_id      TEXT PRIMARY KEY,
  asset         TEXT NOT NULL,
  start_ms      BIGINT NOT NULL,
  lock_ms       BIGINT NOT NULL,
  end_ms        BIGINT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','settled','void')),
  lock_price    TEXT, lock_expo INT, lock_publish BIGINT,
  settle_price  TEXT, settle_expo INT, settle_publish BIGINT,
  outcome       TEXT, reason TEXT,
  total_pool    BIGINT NOT NULL DEFAULT 0,
  house_take    BIGINT NOT NULL DEFAULT 0,
  settled_at    TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS uod_intents (
  id            TEXT PRIMARY KEY,
  user_key      TEXT NOT NULL,
  wallet        TEXT NOT NULL,
  listing       TEXT NOT NULL,
  app_id        TEXT NOT NULL,
  round_id      TEXT NOT NULL REFERENCES uod_rounds(round_id),
  side          TEXT NOT NULL CHECK (side IN ('up','down')),
  lamports      BIGINT NOT NULL CHECK (lamports > 0),
  reference     TEXT NOT NULL UNIQUE,
  memo          TEXT NOT NULL UNIQUE,
  status        TEXT NOT NULL DEFAULT 'created'
                CHECK (status IN ('created','accepted','refund_queued','failed','expired')),
  signature     TEXT UNIQUE,
  paid_lamports BIGINT,
  failure_reason TEXT,
  created_ms    BIGINT NOT NULL,
  expires_ms    BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS uod_intents_user_round ON uod_intents(user_key, round_id);
CREATE INDEX IF NOT EXISTS uod_intents_status ON uod_intents(status, round_id);
CREATE INDEX IF NOT EXISTS uod_intents_created_id ON uod_intents(created_ms, id);
-- Durable reconciliation-sweep cursors (one row per sweep scope). The sweep
-- resumes from the cursor after a restart or an RPC interruption instead of
-- restarting at the oldest intent every tick (which starved newer deposits).
CREATE TABLE IF NOT EXISTS uod_sweep_cursors (
  scope           TEXT PRIMARY KEY,
  cursor_created_ms BIGINT NOT NULL DEFAULT 0,
  cursor_id       TEXT NOT NULL DEFAULT ''
);
-- Server-sampled Coinbase prints. Coinbase has no historical lookup, so the
-- sampler stores every print as it occurs; settlement reads lock/end prints
-- back from here. A missing print voids the round (fail-closed).
CREATE TABLE IF NOT EXISTS uod_price_prints (
  product     TEXT NOT NULL,
  trade_id    TEXT NOT NULL,
  price       TEXT NOT NULL,
  expo        INT NOT NULL,
  spread_bps  INT NOT NULL,
  trade_time  BIGINT NOT NULL,
  sampled_ms  BIGINT NOT NULL,
  PRIMARY KEY (product, trade_id)
);
CREATE INDEX IF NOT EXISTS uod_price_prints_product_time ON uod_price_prints(product, trade_time);
-- Settlement proof for sampled (Coinbase) prints: which trade proved the
-- lock/settle price, and when the server sampled it.
ALTER TABLE uod_rounds ADD COLUMN IF NOT EXISTS lock_trade_id TEXT;
ALTER TABLE uod_rounds ADD COLUMN IF NOT EXISTS lock_sampled_ms BIGINT;
ALTER TABLE uod_rounds ADD COLUMN IF NOT EXISTS settle_trade_id TEXT;
ALTER TABLE uod_rounds ADD COLUMN IF NOT EXISTS settle_sampled_ms BIGINT;
CREATE TABLE IF NOT EXISTS uod_bets (
  id            TEXT PRIMARY KEY REFERENCES uod_intents(id),
  round_id      TEXT NOT NULL REFERENCES uod_rounds(round_id),
  user_key      TEXT NOT NULL,
  wallet        TEXT NOT NULL,
  side          TEXT NOT NULL CHECK (side IN ('up','down')),
  lamports      BIGINT NOT NULL CHECK (lamports > 0),
  signature     TEXT NOT NULL UNIQUE,
  block_time    BIGINT NOT NULL,
  utc_day       TEXT NOT NULL,
  UNIQUE (round_id, user_key)
);
CREATE INDEX IF NOT EXISTS uod_bets_user_day ON uod_bets(user_key, utc_day);
CREATE TABLE IF NOT EXISTS uod_payout_jobs (
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('payout','refund')),
  reason        TEXT NOT NULL,
  intent_id     TEXT NOT NULL REFERENCES uod_intents(id),
  round_id      TEXT NOT NULL,
  user_key      TEXT NOT NULL,
  to_wallet     TEXT NOT NULL,
  lamports      BIGINT NOT NULL CHECK (lamports > 0),
  reference     TEXT NOT NULL UNIQUE,
  status        TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','prepared','confirmed','manual_review')),
  source_signature TEXT UNIQUE,
  prepared_ms   BIGINT,
  signature     TEXT UNIQUE,
  created_ms    BIGINT NOT NULL
);
ALTER TABLE uod_payout_jobs ADD COLUMN IF NOT EXISTS last_valid_block_height BIGINT;
CREATE INDEX IF NOT EXISTS uod_jobs_status ON uod_payout_jobs(status);
`;

/** Retry only Postgres failures that guarantee the transaction was aborted. */
export async function retryAbortedTransaction<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (attempt >= 3 || (code !== '40001' && code !== '40P01')) throw error;
      await delay(15 * attempt + Math.floor(Math.random() * 15));
    }
  }
}

/** node-postgres adapter (production). BIGINT comes back as string → use big(). */
export async function openPg(databaseUrl: string): Promise<Database> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
  const db: Database = {
    async query(sql, params) {
      const r = await pool.query(sql, params as unknown[]);
      return { rows: r.rows, rowCount: r.rowCount ?? 0 };
    },
    tx(fn) {
      return retryAbortedTransaction(async () => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
          const out = await fn({
            async query(sql, params) {
              const r = await client.query(sql, params as unknown[]);
              return { rows: r.rows, rowCount: r.rowCount ?? 0 };
            },
          });
          await client.query('COMMIT');
          return out;
        } catch (e) {
          await client.query('ROLLBACK').catch(() => {});
          throw e;
        } finally {
          client.release();
        }
      });
    },
    async close() {
      await pool.end();
    },
  };
  await db.query(SCHEMA);
  return db;
}
