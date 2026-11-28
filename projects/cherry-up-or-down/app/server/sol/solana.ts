/**
 * Solana plumbing for SOL stakes — PORTED from Cherry Royale's payment rail
 * (0xSneaks/cherry-royale src/payments/solana.ts, branch
 * claude/cherry-royale-slots-mvp-qugokt @ 99da616c), with three changes:
 *
 *  1. The transfer also carries the listing's Cherry app reference key
 *     (sha256("cherry:app:" + appId), per portal docs "Attribution") next to
 *     the per-intent reference key, so Cherry attributes volume to the app.
 *  2. `getTransaction` reads at a caller-chosen commitment (stakes are only
 *     accepted at `finalized`, so a rolled-back fork can never enter a pool)
 *     and also returns pre/post balances for a balance-delta cross-check.
 *  3. `getSignaturesForAddress` (Solana Pay reference lookup) so the worker
 *     can reconcile a stake whose client never called confirm.
 *
 * Plain JSON-RPC over fetch plus a hand-rolled legacy-transaction builder:
 * the server needs no wallet library and holds NO keys. The transaction the
 * server builds is the trust boundary (recipient, amount, references, memo
 * are fixed here); the Cherry host wallet only signs it.
 */
import { createHash } from 'node:crypto';
import { decodeBase58, encodeBase58 } from './base58';

export const SYSTEM_PROGRAM_ID = '11111111111111111111111111111111';
export const MEMO_PROGRAM_ID = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const COMPUTE_BUDGET_PROGRAM_ID = 'ComputeBudget111111111111111111111111111111';

export type Commitment = 'confirmed' | 'finalized';

export interface ParsedInstruction {
  program: string;
  programId: string;
  /** jsonParsed payload: an object for parsed programs, a string for memo. */
  parsed?: { type: string; info: Record<string, unknown> } | string;
  /** Account pubkeys the instruction references, in message order. */
  accounts?: string[];
}

export interface ParsedTransaction {
  slot: number;
  blockTime: number | null;
  err: unknown;
  /** Account pubkeys in message order; index 0 is the fee payer. */
  accountKeys: string[];
  instructions: ParsedInstruction[];
  /** Count of inner (CPI) instructions; a stake/payout tx must have none. */
  innerInstructionCount: number;
  preBalances: number[];
  postBalances: number[];
}

export interface SignatureStatus {
  confirmationStatus: 'processed' | 'confirmed' | 'finalized' | null;
  err: unknown;
  slot: number;
}

export interface SignatureInfo {
  signature: string;
  err: unknown;
  blockTime: number | null;
  confirmationStatus?: string | null;
}

export interface SolanaRpc {
  getLatestBlockhash(): Promise<{ blockhash: string; lastValidBlockHeight: number }>;
  getSignatureStatus(signature: string): Promise<SignatureStatus | null>;
  getTransaction(signature: string, commitment?: Commitment): Promise<ParsedTransaction | null>;
  getSignaturesForAddress(address: string, limit?: number): Promise<SignatureInfo[]>;
}

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export class HttpSolanaRpc implements SolanaRpc {
  constructor(
    private readonly url: string,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  private async call<T>(method: string, params: unknown[]): Promise<T> {
    const res = await this.fetchFn(this.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
    if (!res.ok) throw new Error(`solana rpc ${method}: http ${res.status}`);
    const body = (await res.json()) as { result?: T; error?: { message?: string } };
    if (body.error) throw new Error(`solana rpc ${method}: ${body.error.message ?? 'rpc error'}`);
    return body.result as T;
  }

  async getLatestBlockhash(): Promise<{ blockhash: string; lastValidBlockHeight: number }> {
    const r = await this.call<{ value: { blockhash: string; lastValidBlockHeight: number } }>('getLatestBlockhash', [
      { commitment: 'finalized' },
    ]);
    return r.value;
  }

  async getSignatureStatus(signature: string): Promise<SignatureStatus | null> {
    const r = await this.call<{ value: (SignatureStatus | null)[] }>('getSignatureStatuses', [
      [signature],
      { searchTransactionHistory: true },
    ]);
    return r.value[0] ?? null;
  }

  async getTransaction(signature: string, commitment: Commitment = 'finalized'): Promise<ParsedTransaction | null> {
    const r = await this.call<{
      slot: number;
      blockTime: number | null;
      meta: {
        err: unknown;
        preBalances?: number[];
        postBalances?: number[];
        innerInstructions?: { instructions: unknown[] }[] | null;
      } | null;
      transaction: {
        message: {
          accountKeys: { pubkey: string }[];
          instructions: { program: string; programId: string; parsed?: ParsedInstruction['parsed']; accounts?: string[] }[];
        };
      };
    } | null>('getTransaction', [
      signature,
      { encoding: 'jsonParsed', commitment, maxSupportedTransactionVersion: 0 },
    ]);
    if (!r) return null;
    return {
      slot: r.slot,
      blockTime: r.blockTime,
      err: r.meta?.err ?? null,
      accountKeys: r.transaction.message.accountKeys.map((k) => k.pubkey),
      instructions: r.transaction.message.instructions.map((i) => ({
        program: i.program,
        programId: i.programId,
        parsed: i.parsed,
        accounts: i.accounts ?? [],
      })),
      innerInstructionCount: (r.meta?.innerInstructions ?? []).reduce((n, x) => n + (x.instructions?.length ?? 0), 0),
      preBalances: r.meta?.preBalances ?? [],
      postBalances: r.meta?.postBalances ?? [],
    };
  }

  async getSignaturesForAddress(address: string, limit = 20): Promise<SignatureInfo[]> {
    return this.call<SignatureInfo[]>('getSignaturesForAddress', [address, { limit, commitment: 'finalized' }]);
  }
}

// ----------------------------------------------------------- references

/** Cherry app reference key: base58(sha256("cherry:app:" + appId)). */
export function appReferenceKey(appId: string): string {
  return encodeBase58(new Uint8Array(createHash('sha256').update(`cherry:app:${appId}`, 'utf8').digest()));
}

/** Per-intent reference key: base58(sha256("uod:intent:" + id)). */
export function intentReferenceKey(intentId: string): string {
  return encodeBase58(new Uint8Array(createHash('sha256').update(`uod:intent:${intentId}`, 'utf8').digest()));
}

// ------------------------------------------------------- transaction build

function shortvec(n: number): number[] {
  const out: number[] = [];
  let v = n;
  for (;;) {
    const byte = v & 0x7f;
    v >>= 7;
    if (v === 0) {
      out.push(byte);
      return out;
    }
    out.push(byte | 0x80);
  }
}

function u64le(n: bigint): Uint8Array {
  const out = new Uint8Array(8);
  let v = n;
  for (let i = 0; i < 8; i += 1) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

function mustKey(base58: string, what: string): Uint8Array {
  const bytes = decodeBase58(base58);
  if (!bytes || bytes.length !== 32) throw new Error(`${what} is not a 32-byte public key`);
  return bytes;
}

const MAX_LAMPORTS = 2n ** 63n - 1n;

/**
 * Unsigned legacy transaction: ONE system transfer of exactly `lamports`
 * from `from` to `to`, whose account list also carries the read-only
 * `references` (intent reference + Cherry app reference), plus ONE memo.
 * Serialized base64 with an empty signature slot for `from`.
 *
 * Used for stakes (from = player, signed by the Cherry host wallet) and —
 * by the separate payout signer service only — for payouts/refunds
 * (from = treasury). This module never signs anything.
 */
export function buildTransferTransaction(args: {
  from: string;
  to: string;
  references: string[];
  lamports: bigint;
  blockhash: string;
  memo: string;
}): string {
  const from = mustKey(args.from, 'payer');
  const to = mustKey(args.to, 'receiver');
  if (args.from === args.to) throw new Error('payer and receiver must differ');
  const refs = args.references.map((r, i) => mustKey(r, `reference ${i}`));
  if (new Set(args.references).size !== args.references.length) throw new Error('duplicate reference');
  const system = mustKey(SYSTEM_PROGRAM_ID, 'system program');
  const memoProgram = mustKey(MEMO_PROGRAM_ID, 'memo program');
  const blockhash = mustKey(args.blockhash, 'blockhash');
  if (typeof args.lamports !== 'bigint' || args.lamports <= 0n || args.lamports > MAX_LAMPORTS) {
    throw new Error('invalid lamports');
  }
  const memoData = new TextEncoder().encode(args.memo);
  if (memoData.length === 0 || memoData.length > 200) throw new Error('invalid memo');

  // Key order: writable signer (from), writable (to), then read-only
  // unsigned keys (references…, system program, memo program).
  const keys = [from, to, ...refs, system, memoProgram];
  const header = [1, 0, refs.length + 2];
  const systemIdx = 2 + refs.length;
  const memoIdx = systemIdx + 1;

  const transferData = new Uint8Array(12);
  transferData.set([2, 0, 0, 0], 0); // SystemInstruction::Transfer (u32 LE = 2)
  transferData.set(u64le(args.lamports), 4);

  const instruction = (programIdIndex: number, accountIdxs: number[], data: Uint8Array): number[] => [
    programIdIndex,
    ...shortvec(accountIdxs.length),
    ...accountIdxs,
    ...shortvec(data.length),
    ...data,
  ];

  const message = new Uint8Array([
    ...header,
    ...shortvec(keys.length),
    ...keys.flatMap((k) => [...k]),
    ...blockhash,
    ...shortvec(2),
    ...instruction(systemIdx, [0, 1, ...refs.map((_, i) => 2 + i)], transferData),
    ...instruction(memoIdx, [], memoData),
  ]);

  const tx = new Uint8Array([...shortvec(1), ...new Uint8Array(64), ...message]);
  return Buffer.from(tx).toString('base64');
}

/** True when v is base58 decoding to exactly 64 bytes — a Solana signature. */
export function isSignatureShape(v: unknown): v is string {
  if (typeof v !== 'string' || v.length < 64 || v.length > 90) return false;
  const bytes = decodeBase58(v);
  return bytes !== null && bytes.length === 64;
}

// ---------------------------------------------------------- verification

export type TransferExpectation = {
  from: string;
  to: string;
  lamports: bigint;
  /** Every one of these must sit on the transfer instruction's own account list. */
  references: string[];
  memo: string;
  /** Unix seconds; blockTime must be within [notBefore, notAfter]. */
  notBefore: number;
  notAfter: number;
};

export type TransferCheck =
  | { ok: true; paidLamports: bigint; blockTime: number; slot: number }
  | { ok: false; retryable: boolean; reason: string };

/**
 * Strict shape check (Royale's DeepSeek-reviewed rule, tightened): the
 * transaction is EXACTLY the server-built one — one system transfer
 * from→to of exactly `lamports` (no over/underpay: a parimutuel pool must
 * hold exactly the staked amount) carrying every reference, one memo equal
 * to `memo`, optional ComputeBudget instructions, nothing else, no CPI, the
 * receiver's balance rose by at least `lamports`, and blockTime inside the
 * intent window. Pure: no I/O, so it is unit- and property-testable.
 */
export function checkTransfer(tx: ParsedTransaction | null, exp: TransferExpectation): TransferCheck {
  if (!tx) return { ok: false, retryable: true, reason: 'not_found' };
  if (tx.err !== null && tx.err !== undefined) return { ok: false, retryable: false, reason: 'transaction_error' };
  if (tx.accountKeys[0] !== exp.from) return { ok: false, retryable: false, reason: 'payer_mismatch' };
  if (tx.innerInstructionCount !== 0) return { ok: false, retryable: false, reason: 'unexpected_cpi' };
  for (const ix of tx.instructions) {
    const known =
      ix.programId === SYSTEM_PROGRAM_ID || ix.programId === MEMO_PROGRAM_ID || ix.programId === COMPUTE_BUDGET_PROGRAM_ID;
    if (!known) return { ok: false, retryable: false, reason: 'unexpected_program' };
  }
  const systemIxs = tx.instructions.filter((i) => i.programId === SYSTEM_PROGRAM_ID);
  if (systemIxs.length !== 1) return { ok: false, retryable: false, reason: 'unexpected_shape' };
  const t = systemIxs[0]!;
  if (typeof t.parsed !== 'object' || t.parsed === null || t.parsed.type !== 'transfer') {
    return { ok: false, retryable: false, reason: 'unexpected_shape' };
  }
  const info = t.parsed.info;
  if (info.source !== exp.from) return { ok: false, retryable: false, reason: 'payer_mismatch' };
  if (info.destination !== exp.to) return { ok: false, retryable: false, reason: 'wrong_recipient' };
  let paid: bigint;
  try {
    const raw = info.lamports;
    if (typeof raw !== 'number' && typeof raw !== 'string') throw new Error('x');
    if (typeof raw === 'number' && !Number.isSafeInteger(raw)) throw new Error('x');
    paid = BigInt(raw);
  } catch {
    return { ok: false, retryable: false, reason: 'bad_amount' };
  }
  if (paid !== exp.lamports) return { ok: false, retryable: false, reason: paid < exp.lamports ? 'underpaid' : 'overpaid' };
  const accs = t.accounts ?? [];
  for (const r of exp.references) {
    if (!accs.includes(r)) return { ok: false, retryable: false, reason: 'missing_reference' };
  }
  const memos = tx.instructions.filter((i) => i.programId === MEMO_PROGRAM_ID).map((i) => i.parsed);
  if (memos.length !== 1 || memos[0] !== exp.memo) return { ok: false, retryable: false, reason: 'memo_mismatch' };
  const toIdx = tx.accountKeys.indexOf(exp.to);
  if (toIdx < 0 || tx.preBalances[toIdx] == null || tx.postBalances[toIdx] == null) {
    return { ok: false, retryable: false, reason: 'balance_unreadable' };
  }
  if (BigInt(tx.postBalances[toIdx]!) - BigInt(tx.preBalances[toIdx]!) < exp.lamports) {
    return { ok: false, retryable: false, reason: 'balance_delta_mismatch' };
  }
  if (tx.blockTime === null) return { ok: false, retryable: true, reason: 'no_block_time' };
  if (tx.blockTime < exp.notBefore) return { ok: false, retryable: false, reason: 'predated_payment' };
  if (tx.blockTime > exp.notAfter) return { ok: false, retryable: false, reason: 'late_payment' };
  return { ok: true, paidLamports: paid, blockTime: tx.blockTime, slot: tx.slot };
}
