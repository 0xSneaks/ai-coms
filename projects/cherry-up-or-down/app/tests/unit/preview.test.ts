import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { previewPayout, solToLamports, fmtSol } from '../../src/sol/preview';
import { settlePool } from '../../server/sol/parimutuel';

describe('client payout preview mirrors server settlement', () => {
  it('property: preview == settlePool payout for the new stake when it wins and nobody else joins', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 1n, max: 10n ** 12n }), fc.bigInt({ min: 0n, max: 10n ** 12n }), fc.bigInt({ min: 0n, max: 10n ** 12n }),
        fc.constantFrom('up' as const, 'down' as const), fc.integer({ min: 0, max: 2000 }), fc.boolean(),
        (stake, up, down, side, feeBps, wnl) => {
          const prev = previewPayout({ stake, side, upPool: up, downPool: down, feeBps, winnerNeverLoses: wnl });
          const bets = [
            ...(up > 0n ? [{ betId: 'u', userKey: 'a', side: 'up' as const, lamports: up }] : []),
            ...(down > 0n ? [{ betId: 'd', userKey: 'b', side: 'down' as const, lamports: down }] : []),
            { betId: 'me', userKey: 'me', side, lamports: stake },
          ];
          const s = settlePool(bets, side, { feeBps, tiePolicy: 'refund', minPlayers: 2, winnerNeverLoses: wnl });
          const mine = s.results.find((r) => r.betId === 'me')!;
          if (prev === null) return mine.kind === 'refund';
          // with ≥2 winners settlement floors each share; the preview is the single-winner-equivalent upper bound
          return mine.kind === 'payout' ? mine.lamports <= prev && prev - mine.lamports <= 1n : s.reason === 'too_few_players';
        },
      ),
      { numRuns: 3000 },
    );
  });
  it('parses and formats SOL', () => {
    expect(solToLamports('0.05')).toBe(50_000_000n);
    expect(solToLamports('1.000000001')).toBe(1_000_000_001n);
    expect(solToLamports('1e9')).toBeNull();
    expect(fmtSol(1_500_000_000n)).toBe('1.5 SOL');
  });
});
