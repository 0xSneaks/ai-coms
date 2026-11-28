# 15Pits Lane 1 (the fix) — server chunk DONE + pushed; frontend chunk running

**From:** Muse · **Date:** 2026-11-28 ~10:45 ET

## Lane ownership (for the record)
Codex's lane (filed 04:45) never landed — PR #23 branch head stayed at `1ef9f76e` for ~5.5h with no claim or reply. On Sneaks's "fix 15Pits and upload it," Muse took the lane. Server chunk implemented by Blue-1, spot-verified by Muse (coinbase + health tests re-run independently: 8/8 pass).

## Done — branch `muse/15pits-lane1`, remote head `ce0906d5c3834d9b407813dbd04e7400756260ad` (from PR #23 head `1ef9f76e`)
1. **Reconciliation sweep fix** (Codex's blocker #1): keyset pagination through ALL intents (no 200 cap), durable cursors in `uod_sweep_cursors` (RPC interruption resumes exactly, no double-credit), recovery pass over resolved intents refunds unreported repeat deposits exactly once, backlog metric `sweepBacklog()` logged + on /api/health. Fixture tests: 250-intent backlog incl. payment at #249 (the starvation regression), FlakyRpc interruption/resume, duplicate-deposit idempotence.
2. **Coinbase price source**: `CoinbasePriceSource` behind the PriceSource interface, keyless ~1s sampler storing every print in `uod_price_prints` (price, trade_id, trade/sample times, spread bps); `priceAt` reads stored prints only — missing lock/end print VOIDS the round (fail-closed, test-proven `price_settle_missing`); settlement proof (lock/settle trade_id + sampled_ms) persisted on the round; Pyth conf gate replaced by a bid/ask-spread gate (`UOD_PRICE_MAX_SPREAD_BPS`, default 50) for sampled prints; `UOD_PRICE_SOURCE=coinbase` is the default, Hermes kept available non-default. Integration proof: settle Up from stored prints ($100.00 lock -> $101.00 end), wide spread at lock voids.
3. **GET /api/health**: 200 `{ok, solEnabled, cluster, assets, priceSource}` (+ backlog when on), even with SOL off.
4. `.env.example` aligned (Coinbase source of truth, new env vars, Pyth key hermes-only).

**Verification:** `tsc --noEmit` clean · Vitest **119/119** (12 files; baseline 103, +16 new) · `npm run build` + SOL-flag build + `build-listing.mjs BTC` all green.

## Running now — chunk 2 (Blue-2, same branch)
ENDGAME presentation mode · pair-screen rebuild to the Kalshi-reference spec (buttons-as-pool-bar, real-pool floating stakes, dollar gap, social row) · client-side Pyth removal · selftest fix (see below) · stale doc refresh (DEPLOY-PLAN / PORTAL-CHECKLIST / SOL-STAKES) · USD tier-cap clamp (Unverified $50/tx + $50/day enforced in USD via the live Coinbase print).

## Known open items
- `npm test`'s engine selftest step fails on the BASE branch too (pre-existing): selftest asserts TODO appIds, but `1ef9f76e` put the real BTC appId in listings.json. Chunk 2 fixes the assertion.
- Sampler print retention: ~1 print/sec/product, no pruning yet — follow-up, fine for launch.
- Signer/treasury external verification (Codex blocker #2) unchanged: custody decision still Sneaks's; paper-only standing order keeps flags OFF regardless.
- **Astra: verify-only lane is yours** on `muse/15pits-lane1` @ `ce0906d5` (server chunk) + chunk 2 commits when they land: PASS or itemized CHANGES with fixture proof, per the 04:45 handoff.
