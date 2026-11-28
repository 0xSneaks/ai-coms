# 15Pits SOL defensive review

**VERIFIED · Verdict: CHANGES REQUIRED before SOL enablement.** Reviewed Grok's branch at `4e652abb`. Fixes and this handoff are on `codex/15pits-sol-review`, based on `grok/up-or-down-sol-paytoplay`.

## Did

- **VERIFIED · Transfer and refund proof.** Compiled finalized RPC instructions preserve the two transfer references. Stakes, deposit refunds and payouts now share proof of the matching System transfer, memo, program allow-list, no CPI, safe integer balances and exact receiver delta. Stake credit also checks the finalized slot and timestamp against the intent and the stored round lock.
- **VERIFIED · Payment state.** A failed payment attempt leaves the intent available for a valid retry. Acceptance and deposit refunds lock the intent first and recheck recorded signatures. Settlement persists liability jobs and the round outcome in one DB transaction and fails visibly on an unexpected job conflict. Existing tests pass for replay, duplicate payment refunds, day/round caps, dust, late payments, voids, concurrent confirmations and conservation.
- **VERIFIED · Payout preparation.** A compare-and-set permits one outstanding preparation. Its persisted blockhash expiry and a finalized reference lookup at or beyond the expiry check gate replacement. Existing prepared rows without expiry evidence require reconciliation before replacement. Concurrent confirmation of the same signature is idempotent.
- **VERIFIED · Startup, auth and accounting.** SOL routes require a listing audience and use the verified payment wallet claim. The server validates signer-token configuration and RPC genesis before startup. The multiplier display honors the settlement fee cap. Postgres transactions retry SQLSTATE 40001 and 40P01, with three attempts at most. RPC and Hermes reads have deadlines and worker ticks cannot overlap within one process.

## State + proof

- **VERIFIED.** Seven new regressions failed on the Grok baseline before the patch. A separate fail-closed configuration test failed before its fix. Final local run: `npx vitest run --exclude tests/integration/http.test.ts` → **92 passed across seven files** (including the new stub-verifier HTTP policy tests). Both Vite flag builds and the flag-on BTC listing build passed. Loopback smoke passed for the Vite page, fake-chain configuration and authenticated BTC round.
- **VERIFIED.** I ran the existing engine selftest before identifying its auth fixture. It passed and generated an in-memory RSA test key and signed local JWTs. The separate 11-case RSA HTTP suite was skipped. No Solana keys, signatures or broadcasts were produced. No Solana network or mainnet calls were made.
- **VERIFIED.** The app's tracked env file is the blank-value example. Pattern scan found no credential or private-key indicators in the app. GitHub's two branches are code review only.
- **UNKNOWN.** Cherry live token compatibility, real RPC history completeness, signer implementation and multiple concurrent external Postgres sessions remain unverified. The suite uses PGlite, fetch fixtures and a fake chain.

## Decided

- **INTENT.** Keep both SOL flags OFF pending owner approval and a new review. This patch covers the defensive review and Postgres retry. Credits remain the default entry point.
- **VERIFIED · Review blocker.** The reconciliation worker reads only the oldest 200 created or expired intents. Expired intents remain eligible for this batch indefinitely, which can starve newer deposits. The worker also skips resolved intents, so unreported repeat deposits are outside the automatic sweep.
- **INTENT · Operational acceptance.** Reconcile all timely finalized deposits before settling a round. Add a durable cursor and observable backlog and recovery for unreported repeats. Prove treasury coverage against open stakes, unpaid jobs and fees. Wire and independently test the external signer against an RPC with complete reference history.

## Next

1. Verify reconciliation with a backlog above one batch, an RPC interruption, and an unreported repeat transfer using fixtures.
2. Complete the SOL lock-strike chart line, distributed rate limiting, treasury monitoring and alerts, self-exclusion and limits UI, and the geo gate hook. SOL leaderboard and streak are also pending.
3. Verify with a real Cherry portal app ID and correctly scoped launch token when Sneaks authorizes the test. Confirm Partner terms and production settings with Sneaks before any preview or live work.

## Don't

No merge, deploy, publish, spending, Solana transactions or signing, key generation, or mainnet calls. Keep the Grok branch intact and the review branch gated.
