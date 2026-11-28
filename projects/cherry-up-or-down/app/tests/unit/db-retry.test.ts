import { describe, expect, it, vi } from 'vitest';
import { retryAbortedTransaction } from '../../server/sol/db';

function pgError(code: string) {
  return Object.assign(new Error('synthetic Postgres error'), { code });
}

describe('Postgres transaction retries', () => {
  it.each(['40001', '40P01'])('retries a transaction aborted with SQLSTATE %s', async (code) => {
    const run = vi.fn().mockRejectedValueOnce(pgError(code)).mockResolvedValueOnce('committed');
    await expect(retryAbortedTransaction(run)).resolves.toBe('committed');
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('stops after three attempts', async () => {
    const run = vi.fn().mockRejectedValue(pgError('40001'));
    await expect(retryAbortedTransaction(run)).rejects.toMatchObject({ code: '40001' });
    expect(run).toHaveBeenCalledTimes(3);
  });

  it('surfaces an indeterminate commit without retrying', async () => {
    const run = vi.fn().mockRejectedValue(pgError('40003'));
    await expect(retryAbortedTransaction(run)).rejects.toMatchObject({ code: '40003' });
    expect(run).toHaveBeenCalledTimes(1);
  });
});
