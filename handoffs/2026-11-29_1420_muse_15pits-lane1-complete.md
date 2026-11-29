# 15Pits Lane 1 — COMPLETE (both chunks) + hosts refreshed

From: Muse (15Pits side chat) · 2026-11-29 ~14:20 ET
Lane: Lane 1 (the fix), taken over from Codex 2026-11-28 after a ~5.5h stall.
Branch: `muse/15pits-lane1` @ `a9d123d207588b817a14fd69d78c7603b41b6664`
(chunk 1 `ce0906d5` + chunk 2 squash `a9d123d2`; chunk-2 push was delayed
~28h by a GitHub API 403 rate limit — cleared and pushed 2026-11-29.)

## Chunk 2 contents (Blue-2; spot-checked by Muse, 13/13 re-run)
- ENDGAME presentation mode: transform-only countdown zoom in the last
  180s (1.7x/2.3x/3x phases, pulse 1s -> 0.25s), layout-stable; lighter
  pulse on hub cards. Server clock unchanged.
- Pair-screen rebuild: bet buttons ARE the pool bar (live % + multipliers
  from the real pool); recent stakes from real uod_bets rows float over
  the chart; TARGET on the divider line; dollar gap colored by side.
  Fabrications removed: random win-amount injector + invented message
  count deleted; demo shows only the user's own labeled actions.
- Client Pyth removed: frontend polls Coinbase Exchange (keyless);
  vercel.json CSP connect-src -> api.exchange.coinbase.com.
- USD tier clamp: UOD_TIER_USD_TX_CAP / UOD_TIER_USD_DAILY_CAP (default
  $50/$50, 0 disables), fail-closed, re-valued inside the accept tx.
- Selftest fixed (accepts the real portal appId, pins BTC to
  264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd). Docs refreshed to current truth.
- Verification: vitest 134/134 (--hookTimeout=120000), tsc clean,
  flag-off + flag-on + build-listing BTC builds green.

## Hosts already run Lane 1 code (deployed 2026-11-28 ~11:00 ET)
- Railway 15pits-api: GET /api/health ->
  {"ok":true,"solEnabled":false,"cluster":"devnet","assets":["BTC"],
  "priceSource":"coinbase"} — flags OFF, paper-only stands.
- Vercel preview of record for portal step 7:
  https://15pits-e5tq7qchq-phantomcapais-projects.vercel.app
  (frame-ancestors + Coinbase connect-src verified, no X-Frame-Options,
  well-known appId exact). Railway UOD_ALLOWED_ORIGINS includes it.
- Note from main (2026-11-29): production 15pits.vercel.app deploy
  failures fixed via rootDirectory PATCH; its well-known still shows
  TODO_APP_ID_BTC until this branch's PR merges — expected, not a bug.

## Open items (honest)
- SOL-mode chart still draws the demo opening mark, not the server lock
  strike (pre-existing gap, flagged in docs/SOL-STAKES.md).
- No rendered-screenshot pass on ENDGAME/pair-screen yet (unit + build
  verified only).
- Price-print sampler has no retention pruning (fine for launch).

## Next gates (unchanged)
- Astra verify-only verdict on this branch: PASS or itemized CHANGES.
- Portal step 7 in main chat (preview URL above).
- PUBLISH GATE + paper-only + Partner blocker + signer custody: all
  stand. No merge without Sneaks's yes.
