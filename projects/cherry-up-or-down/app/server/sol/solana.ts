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
import type { SolConfig } from './config';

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
  getFinalizedHeight(): Promise<{ blockHeight: number; absoluteSlot: number }>;
  getSignaturesForAddress(address: string, limit?: number, minContextSlot?: number): Promise<SignatureInfo[]>;
}

// Public cluster identities from the Solana Labs cluster configuration.
const GENESIS_HASH: Record<SolConfig['cluster'], string> = {
  devnet: 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',
  'mainnet-beta': '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',
};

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
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`solana rpc ${method}: http ${res.status}`);
    const body = (await res.json()) as { result?: T; error?: { message?: string } };
    if (body.error) throw new Error(`solana rpc ${method}: ${body.error.message ?? 'rpc error'}`);
    return body.result as T;
  }

  async assertCluster(cluster: SolConfig['cluster']): Promise<void> {
    if (await this.call<string>('getGenesisHash', []) !== GENESIS_HASH[cluster]) {
      throw new Error('Solana RPC genesis hash does not match SOLANA_CLUSTER');
    }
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
    const result = await this.call<CompiledTransaction | null>('getTransaction', [
      signature,
      { encoding: 'json', commitment, maxSupportedTransactionVersion: 0 },
    ]);
    if (!result || !result.meta || !('err' in result.meta) || result.transaction.signatures[0] !== signature) return null;
    const { meta, transaction: { message } } = result;
    const accountKeys = [
      ...message.accountKeys,
      ...(meta.loadedAddresses?.writable ?? []),
      ...(meta.loadedAddresses?.readonly ?? []),
    ];
    const key = (i: number) => {
      const address = Number.isInteger(i) ? accountKeys[i] : undefined;
      if (!address) throw new Error('invalid Solana instruction account index');
      return address;
    };
    return {
      slot: result.slot,
      blockTime: result.blockTime,
      err: meta.err,
      accountKeys,
      instructions: message.instructions.map((ix) =>
        decodeInstruction(key(ix.programIdIndex), ix.accounts.map(key), ix.data),
      ),
      innerInstructionCount: Array.isArray(meta.innerInstructions)
        ? meta.innerInstructions.reduce((n, x) => n + x.instructions.length, 0)
        : -1,
      preBalances: meta.preBalances,
      postBalances: meta.postBalances,
    };
  }

  async getFinalizedHeight(): Promise<{ blockHeight: number; absoluteSlot: number }> {
    return this.call('getEpochInfo', [{ commitment: 'finalized' }]);
  }

  async getSignaturesForAddress(address: string, limit = 20, minContextSlot?: number): Promise<SignatureInfo[]> {
    return this.call<SignatureInfo[]>('getSignaturesForAddress', [
      address, { limit, commitment: 'finalized', minContextSlot },
    ]);
  }
}

type CompiledTransaction = {
  slot: number;
  blockTime: number | null;
  meta: {
    err: unknown;
    preBalances: number[];
    postBalances: number[];
    innerInstructions?: { instructions: unknown[] }[] | null;
    loadedAddresses?: { writable: string[]; readonly: string[] };
  } | null;
  transaction: {
    signatures: string[];
    message: {
      accountKeys: string[];
      instructions: { programIdIndex: number; accounts: number[]; data: string }[];
    };
  };
};

/** Decode the two supported instruction payloads without dropping account references. */
function decodeInstruction(programId: string, accounts: string[], encoded: string): ParsedInstruction {
  const ix: ParsedInstruction = { program: programId, programId, accounts };
  if (programId === SYSTEM_PROGRAM_ID) {
    const bytes = decodeBase58(encoded);
    if (bytes?.length === 12 && Buffer.from(bytes).readUInt32LE() === 2) {
      ix.parsed = {
        type: 'transfer',
        info: { source: accounts[0], destination: accounts[1], lamports: Buffer.from(bytes).readBigUInt64LE(4).toString() },
      };
    }
  } else if (programId === MEMO_PROGRAM_ID) {
    const bytes = decodeBase58(encoded);
    if (bytes) ix.parsed = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  }
  return ix;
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
 * receiver's balance rose by exactly `lamports`, and blockTime inside the
 * intent window. Pure: no I/O, so it is unit- and property-testable.
 */
export function checkTransfer(tx: ParsedTransaction | null, exp: TransferExpectation): TransferCheck {
  const received = checkReceivedTransfer(tx, exp);
  if (!received.ok) return received;
  if (received.paidLamports !== exp.lamports) {
    return { ok: false, retryable: false, reason: received.paidLamports < exp.lamports ? 'underpaid' : 'overpaid' };
  }
  if (received.blockTime < exp.notBefore) return { ok: false, retryable: false, reason: 'predated_payment' };
  if (received.blockTime > exp.notAfter) return { ok: false, retryable: false, reason: 'late_payment' };
  return received;
}

/** Shared proof of received funds for stakes, deposit refunds and payouts. */
export function checkReceivedTransfer(
  tx: ParsedTransaction | null,
  exp: Pick<TransferExpectation, 'from' | 'to' | 'references' | 'memo'>,
): TransferCheck {
  if (!tx) return { ok: false, retryable: true, reason: 'not_found' };
  if (tx.err !== null) return { ok: false, retryable: false, reason: 'transaction_error' };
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
  const raw = info.lamports;
  if (!((typeof raw === 'number' && Number.isSafeInteger(raw)) || (typeof raw === 'string' && /^\d{1,20}$/.test(raw)))) {
    return { ok: false, retryable: false, reason: 'bad_amount' };
  }
  const paid = BigInt(raw);
  if (paid <= 0n || paid > MAX_LAMPORTS) return { ok: false, retryable: false, reason: 'bad_amount' };
  const accs = t.accounts ?? [];
  if (exp.references.some((ref) => !accs.includes(ref))) {
    return { ok: false, retryable: false, reason: 'missing_reference' };
  }
  if (accs[0] !== exp.from || accs[1] !== exp.to || accs.length !== exp.references.length + 2) {
    return { ok: false, retryable: false, reason: 'unexpected_shape' };
  }
  const memos = tx.instructions.filter((i) => i.programId === MEMO_PROGRAM_ID).map((i) => i.parsed);
  if (memos.length !== 1 || memos[0] !== exp.memo) return { ok: false, retryable: false, reason: 'memo_mismatch' };
  const toIdx = tx.accountKeys.indexOf(exp.to);
  const pre = tx.preBalances[toIdx], post = tx.postBalances[toIdx];
  if (pre === undefined || post === undefined ||
      !Number.isSafeInteger(pre) || !Number.isSafeInteger(post) || pre < 0 || post < 0) {
    return { ok: false, retryable: false, reason: 'balance_unreadable' };
  }
  if (BigInt(post) - BigInt(pre) !== paid) {
    return { ok: false, retryable: false, reason: 'balance_delta_mismatch' };
  }
  if (tx.blockTime === null || !Number.isSafeInteger(tx.blockTime) || tx.blockTime < 0 ||
      tx.blockTime > Math.floor(Number.MAX_SAFE_INTEGER / 1000) || !Number.isSafeInteger(tx.slot) || tx.slot < 0) {
    return { ok: false, retryable: true, reason: 'no_block_time' };
  }
  return { ok: true, paidLamports: paid, blockTime: tx.blockTime, slot: tx.slot };
}
