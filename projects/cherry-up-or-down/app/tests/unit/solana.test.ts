import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { getAppReferenceKey } from '@cherrydotfun/miniapp-sdk/solana';
import {
  appReferenceKey,
  buildTransferTransaction,
  checkTransfer,
  intentReferenceKey,
  HttpSolanaRpc,
  isSignatureShape,
  type TransferExpectation,
} from '../../server/sol/solana';
import { addr, decodeTx, toParsed } from '../support/harness';
import { isValidSolanaPublicKey, decodeBase58, encodeBase58 } from '../../server/sol/base58';

function fixture(lamports = 50_000_000n) {
  const from = addr(), to = addr(), ref = addr(), app = appReferenceKey('app-btc');
  const memo = 'uod:stake:00000000-0000-4000-8000-000000000000';
  const b64 = buildTransferTransaction({ from, to, references: [ref, app], lamports, blockhash: addr(), memo });
  const exp: TransferExpectation = { from, to, lamports, references: [ref, app], memo, notBefore: 1000, notAfter: 2000 };
  return { b64, exp, from, to, ref, app, memo };
}
const parsed = (b64: string, blockTime: number | null = 1500) => toParsed(decodeTx(b64), 1, blockTime, new Map());

describe('Cherry attribution', () => {
  it('server appReferenceKey equals the SDK getAppReferenceKey (sha256("cherry:app:"+appId))', () => {
    for (const id of ['app-btc', '7d1c2f9e-1111-4111-8111-111111111111', 'x']) {
      expect(appReferenceKey(id)).toBe(getAppReferenceKey(id).toBase58());
    }
  });
  it('intent references are distinct per intent and valid pubkeys', () => {
    expect(intentReferenceKey('a')).not.toBe(intentReferenceKey('b'));
    expect(isValidSolanaPublicKey(intentReferenceKey('a'))).toBe(true);
  });
});

describe('buildTransferTransaction', () => {
  it('round-trips: one transfer (from→to, exact lamports, both references) + one memo, empty signature slot', () => {
    const f = fixture(123_456_789n);
    const d = decodeTx(f.b64);
    expect(d.keys[0]).toBe(f.from);
    expect(d.ixs).toHaveLength(2);
    expect(d.ixs[0]!.accounts).toEqual([f.from, f.to, f.ref, f.app]);
    expect(checkTransfer(parsed(f.b64), { ...f.exp, lamports: 123_456_789n })).toMatchObject({ ok: true, paidLamports: 123_456_789n });
    expect(Buffer.from(f.b64, 'base64').subarray(1, 65).every((x) => x === 0)).toBe(true);
  });
  it('refuses bad inputs', () => {
    const a = addr();
    expect(() => buildTransferTransaction({ from: a, to: a, references: [], lamports: 1n, blockhash: addr(), memo: 'm' })).toThrow();
    expect(() => buildTransferTransaction({ from: addr(), to: addr(), references: [], lamports: 0n, blockhash: addr(), memo: 'm' })).toThrow();
    expect(() => buildTransferTransaction({ from: 'nope', to: addr(), references: [], lamports: 1n, blockhash: addr(), memo: 'm' })).toThrow();
    expect(() => buildTransferTransaction({ from: addr(), to: addr(), references: [], lamports: 1n, blockhash: addr(), memo: '' })).toThrow();
    const r = addr();
    expect(() => buildTransferTransaction({ from: addr(), to: addr(), references: [r, r], lamports: 1n, blockhash: addr(), memo: 'm' })).toThrow();
  });
  it('base58 round-trip and signature shape', () => {
    fc.assert(fc.property(fc.uint8Array({ minLength: 32, maxLength: 32 }), (b) => encodeBase58(decodeBase58(encodeBase58(b))!) === encodeBase58(b)));
    expect(isSignatureShape(encodeBase58(new Uint8Array(64).fill(7)))).toBe(true);
    expect(isSignatureShape(encodeBase58(new Uint8Array(32).fill(7)))).toBe(false);
    expect(isSignatureShape(123)).toBe(false);
  });
});

describe('checkTransfer — tampering matrix (every case credits nothing)', () => {
  const cases: [string, (t: ReturnType<typeof parsed>, f: ReturnType<typeof fixture>) => void, string][] = [
    ['failed tx', (t) => { t.err = { InstructionError: [0, 'x'] }; }, 'transaction_error'],
    ['other fee payer', (t) => { t.accountKeys[0] = addr(); }, 'payer_mismatch'],
    ['CPI present', (t) => { t.innerInstructionCount = 1; }, 'unexpected_cpi'],
    ['extra unknown program', (t) => { t.instructions.push({ program: 'x', programId: addr() }); }, 'unexpected_program'],
    ['second transfer', (t) => { t.instructions.push(structuredClone(t.instructions[0]!)); }, 'unexpected_shape'],
    ['source swapped', (t) => { (t.instructions[0]!.parsed as { info: Record<string, unknown> }).info.source = addr(); }, 'payer_mismatch'],
    ['wrong recipient', (t) => { (t.instructions[0]!.parsed as { info: Record<string, unknown> }).info.destination = addr(); }, 'wrong_recipient'],
    ['underpaid by 1', (t, f) => { (t.instructions[0]!.parsed as { info: Record<string, unknown> }).info.lamports = Number(f.exp.lamports) - 1; t.postBalances[1]! -= 1; }, 'underpaid'],
    ['overpaid by 1', (t, f) => { (t.instructions[0]!.parsed as { info: Record<string, unknown> }).info.lamports = Number(f.exp.lamports) + 1; t.postBalances[1]! += 1; }, 'overpaid'],
    ['float lamports', (t) => { (t.instructions[0]!.parsed as { info: Record<string, unknown> }).info.lamports = 1.5; }, 'bad_amount'],
    ['intent reference stripped', (t, f) => { t.instructions[0]!.accounts = t.instructions[0]!.accounts!.filter((a) => a !== f.ref); }, 'missing_reference'],
    ['app reference stripped', (t, f) => { t.instructions[0]!.accounts = t.instructions[0]!.accounts!.filter((a) => a !== f.app); }, 'missing_reference'],
    ['memo for another intent', (t) => { t.instructions[1]!.parsed = 'uod:stake:other'; }, 'memo_mismatch'],
    ['two memos', (t) => { t.instructions.push(structuredClone(t.instructions[1]!)); }, 'memo_mismatch'],
    ['receiver balance unreadable', (t) => { t.postBalances[1] = Number.MAX_SAFE_INTEGER + 1; }, 'balance_unreadable'],
    ['receiver delta is inconsistent', (t) => { t.postBalances[1]! += 1; }, 'balance_delta_mismatch'],
    ['invalid block time', (t) => { t.blockTime = 1500.5; }, 'no_block_time'],
    ['balance did not move', (t) => { t.postBalances = [...t.preBalances]; }, 'balance_delta_mismatch'],
    ['predated', (t) => { t.blockTime = 999; }, 'predated_payment'],
    ['after expiry/lock', (t) => { t.blockTime = 2001; }, 'late_payment'],
  ];
  for (const [name, mut, reason] of cases) {
    it(name, () => {
      const f = fixture();
      const t = parsed(f.b64);
      mut(t, f);
      const r = checkTransfer(t, f.exp);
      expect(r.ok).toBe(false);
      expect((r as { reason: string }).reason).toBe(reason);
    });
  }
  it('missing tx and missing blockTime are retryable (pending), never credited', () => {
    const f = fixture();
    expect(checkTransfer(null, f.exp)).toMatchObject({ ok: false, retryable: true });
    expect(checkTransfer(parsed(f.b64, null), f.exp)).toMatchObject({ ok: false, retryable: true, reason: 'no_block_time' });
  });
  it('ComputeBudget instructions are tolerated', () => {
    const f = fixture();
    const t = parsed(f.b64);
    t.instructions.unshift({ program: 'compute-budget', programId: 'ComputeBudget111111111111111111111111111111' });
    expect(checkTransfer(t, f.exp).ok).toBe(true);
  });
  it('property: any random lamport amount other than the quoted one is rejected', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 1n, max: 2n ** 53n - 1n }), (amt) => {
        const f = fixture();
        const t = parsed(f.b64);
        (t.instructions[0]!.parsed as { info: Record<string, unknown> }).info.lamports = Number(amt);
        return checkTransfer(t, f.exp).ok === (amt === f.exp.lamports);
      }),
      { numRuns: 500 },
    );
  });
});

describe('finalized RPC decoding', () => {
  it('checks the configured cluster before serving money routes', async () => {
    const rpc = new HttpSolanaRpc('https://unused.invalid', async (_url, init) => {
      expect(JSON.parse(String(init.body)).method).toBe('getGenesisHash');
      return Response.json({ result: 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG' });
    });
    await expect(rpc.assertCluster('devnet')).resolves.toBeUndefined();
    await expect(rpc.assertCluster('mainnet-beta')).rejects.toThrow(/SOLANA_CLUSTER/);
  });

  it('verifies transfer references from the documented compiled instruction accounts', async () => {
    const f = fixture();
    const d = decodeTx(f.b64);
    const t = parsed(f.b64);
    const signature = encodeBase58(new Uint8Array(64).fill(42));
    const rpc = new HttpSolanaRpc('https://unused.invalid', async (_url, init) => {
      const request = JSON.parse(String(init.body));
      expect(request.params[1]).toMatchObject({ encoding: 'json', commitment: 'finalized' });
      return Response.json({ result: {
        slot: t.slot,
        blockTime: t.blockTime,
        meta: { err: null, preBalances: t.preBalances, postBalances: t.postBalances, innerInstructions: [] },
        transaction: {
          signatures: [signature],
          message: {
            accountKeys: d.keys,
            instructions: d.ixs.map((ix) => ({
              programIdIndex: d.keys.indexOf(ix.program),
              accounts: ix.accounts.map((a) => d.keys.indexOf(a)),
              data: encodeBase58(ix.data),
            })),
          },
        },
      } });
    });
    expect(checkTransfer(await rpc.getTransaction(signature), f.exp)).toMatchObject({ ok: true });
  });
});
