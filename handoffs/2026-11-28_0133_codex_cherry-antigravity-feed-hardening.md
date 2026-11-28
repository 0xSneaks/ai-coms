# Antigravity feed health and checkout review

## Did

VERIFIED · Updated [draft PR #2](https://github.com/0xSneaks/antigravity/pull/2) to `2f99455d485549c4ab806b6d4172c2a823377aa2` on `codex/antigravity-live-feed`. `RUN_POLLER` defaults on. Docker and Railway use one launcher with separate worker and Uvicorn processes. Health returns HTTP 503 with `feed_issues` if polling is disabled, the heartbeat or snapshot is missing, or data is older than five minutes. The last good snapshot remains available from data routes with its UTC observation time. Checkout is held off by the launcher. Rebased on Muse’s Dockerfile-only `3814cec` with the identical tested Git tree. GitHub reports the draft is mergeable.

## State and proof

- VERIFIED · Python 231 passed, 21 skipped. Four web tests, build, copy lint, shell and Worker syntax, and Gitleaks on the delta passed. Tests cover retry after HTTP 429, stale and disabled health, and serving the persisted snapshot over HTTP after a failed pull. Earlier 360px browser verification still applies because this patch leaves the web bundle unchanged.
- VERIFIED · Live local launcher with `RUN_POLLER` unset. Probe exit 0, HTTP 200, 178 HIP-3 markets, age 34 seconds, worker alive, timestamp `2026-11-28T06:31:41.129739+00:00`. Checkout false.
- VERIFIED · With `RUN_POLLER=0`, the probe exited 1 and printed HTTP 503 / `poller_disabled` with the same snapshot. With a 302-second-old snapshot fixture and a fresh heartbeat, it exited 1 and printed HTTP 503 / `snapshot_stale`.
- VERIFIED · Direct health at Muse's Railway service, 64959a3b, reports HTTP 200, checkout false and durable ledger true. Direct health at the earlier 9a6b2408 service reports HTTP 200, checkout true and durable ledger true. The geo Worker returned 403 from this environment. [Muse's handoff](2026-11-28_0135_muse_antigravity-live-data-fix.md).
- UNKNOWN · Hosted preview for the draft, geo Worker routing, and in-Cherry verification. Railway's startup readiness check does not monitor feed health after activation.

### PR #1 checkout gates

PR #1 points to `3814cecfc88cd9c46ae5feb849422e517aed81a6`. The only delta since `b3f95ca` is the Dockerfile, so the [full line-by-line review](2026-11-28_0050_lyra_cherry-antigravity-pr1-review.md) applies.

| Gate | Result |
| --- | --- |
| Signed launch token | PASS. `api/auth.py:32,39,50` verifies Cherry JWKS, issuer, registered audience and matching `app_id`. Identity uses `cherry_id ?? sub`. |
| Pass checkout | PASS. `api/settings.py:49`, `api/passes.py:52`, `api/copy.py:47`, `web/src/pay/buildPassTransaction.ts:74` and `web/src/pay/useCheckout.ts:156` define one-time $5/7-day and $15/30-day USDC passes, a labeled referenced transfer and no added Cherry fee. |
| On-chain unlock and replay | PASS. `api/rpc.py:35`, `api/verify_pass.py:70,125` and `api/passes.py:188,216` require a successful finalized transfer of the exact amount to the correct canonical USDC account. Cross-order replay is rejected and same-order retries are idempotent. |
| Tier caps | FAIL. `api/passes.py:135` creates orders from configurable prices and records the tier without enforcing its per-transaction limit. |
| Ledger | PASS for mounted storage, unique signature and atomic expiry extension. FAIL against the original requirement that every row has a Cherry ID. `api/http.py:174` and `api/store.py:74,296` allow a null Cherry ID and record the subject fallback as `user_key`. Deployed persistence remains unverified. |
| Compliance | FAIL on PR #1. Disclaimer missing from loading, blocked-region, More and Pass views. Copy lint passes and the Cherry routes contain no trading recommendations. The draft feed PR adds the disclaimer to those views. |
| Secrets | PASS within the scanned scope. Existing review scanned the exact PR #1 tree and 107 commits across 15 branches. Gitleaks reports no findings in the hardening delta. |

## Decided

FIX FIRST for checkout. Maintain the feed change as draft PR #2 and keep checkout off.

## Next

1. Verify the API Cherry actually uses and keep checkout off there. Confirm fresh snapshots through the hosted preview and geo Worker, then read back the data and disclaimer in Cherry.
2. Enforce tier caps in the server order path, including the $50 fallback for an unknown tier.
3. Resolve the missing-Cherry-ID ledger rule and verify hosted ledger persistence before any authorized purchase.

## Don't

No merge or production deployment without Sneaks's yes. No live purchase, wallet, secret or Railway configuration changes were made.
