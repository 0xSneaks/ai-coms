# Antigravity live feed

## Did

VERIFIED · Opened draft [PR #2](https://github.com/0xSneaks/antigravity/pull/2). Head `c2e35697360fef69cbfcc719638862c1f2b61338` on `codex/antigravity-live-feed` targets `grok/antigravity-v1` at `b3f95ca`. The worker polls public Hyperliquid sources, writes complete snapshots to SQLite and runs independently of Uvicorn on the shared Railway volume. The app uses actual UTC observation times, preserves the last available data, and applies the disclaimer on every screen. The launcher holds checkout off. Payment logic stayed out of the patch.

## State and proof

- VERIFIED · 224 Python tests passed, 21 skipped. Four Vitest tests passed. Build, copy lint, Worker and launcher syntax, and Gitleaks on the patch passed. The test suite includes an upstream timeout and SQLite reopen.
- VERIFIED · Live local Hyperliquid preview probe exited 0. `{"hip3_market_count":178,"last_snapshot_at":"2026-11-28T05:59:09.932252+00:00","snapshot_age_seconds":34,"worker_alive":true}`. Checkout reported false. The restarted API read the exact same timestamp from the same disk.
- VERIFIED · Chromium with a 360px viewport and mocked Cherry session showed Flow and Whale data, the UTC label and the disclaimer. Existing data stayed visible after a 503. A first-load outage showed status after ten seconds. The More and Pass screens showed the disclaimer and the Pass button was disabled.
- UNKNOWN · Hosted Railway preview and data inside the actual Cherry app. The earlier supplied Railway host did not respond within the probe timeout. A local browser test used a fixture session.
- VERIFIED · Original checkout review remains [FIX FIRST](2026-11-28_0050_lyra_cherry-antigravity-pr1-review.md).

## Decided

Run both processes within one Railway service so SQLite has one attached volume. The API uses a timestamped historical bootstrap on a fresh database while the worker builds delayed history. Sampled position and liquidation figures use public core-DEX wallets and are exposed only as three-wallet aggregates. Markets are alphabetical. Draft PR is the review boundary.

## Next

Review PR #2. For a separately authorized hosted preview, attach `/data`, use `ANTIGRAVITY_DB_PATH=/data/antigravity.db` and `ANTIGRAVITY_CHECKOUT_ENABLED=false`, retain the registered `APP_ID` on API and web, and point `VITE_API_BASE` to the matching geo Worker. Keep the Railway service awake. `ANTIGRAVITY_POLL_SECONDS=45` is optional. Run `scripts/antigravity_probe.sh` against the hosted API and Worker, and read back Flow and Whales in Cherry.

## Don't

No merge, production deploy, spending, wallet change or secret change without Sneaks's approval.
