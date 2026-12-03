# cherry-jade-links — Jade Links

Status: BUILD (approved by Sneaks 2026-12-03 06:57 ET — "Just build all of them"). Prior TEST proposed 2026-11-30 by cherry-gap-bot. Claims: none yet.
Name check 2026-11-30: Cherry market search "golf" = 0 apps; web search for "Jade Links" mini golf finds no game by that name. No "Cherry" in name/tagline.

## Pitch
Three moonlit holes through a gilded jade garden — one daily course, and your whole room is putting for the top of the board.

## Loop in 10 seconds
Ball on the tee → drag back to aim + set power (dotted guide, 1 bounce preview) → release → ball rolls over koi bridge / pagoda ramp, sakura wind nudges it → sink it → strokes tally → hole 2, hole 3 (~60s total) → score card → room board → share or practice.

## Screens
Course (play) · Result card · Room Board (today + weekly room-vs-room Links Cup) · Practice green · Shop (cosmetics) · Profile/stats · How to play / Support / Report.

Size: M (2.5D physics putting, 3 seeded holes/day from a hole library, no real-time netcode).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the in-app room board: same seeded Daily Course per UTC day, best strokes per room member. No member scraping.
- cherry.share({route:"/result", params:{runId}, caption}) result blink (needs inline:render): "3 holes, 5 strokes, hole-in-one on the pagoda — beat my card".
- Weekly room-vs-room Links Cup: median score of a room's active players (min 3); top rooms get a shared jade banner in-app (cosmetic only).
- navigate.userProfile from board rows.

## Repeat play
Daily Course (1 ranked round/day, reset 00:00 UTC), streak rewards day 3/7/14 (ball trail, flag, putter glint), weekly new garden (snow temple, lantern harbor, bamboo canyon), stats (best round, aces, streak, average strokes), room board + weekly room-vs-room.

## Policy class
Skill/free with paid cosmetics. No stakes, no prizes of value, nothing paid can be won back or cashed out — not iGaming. Paid items are visual only and never change physics, aim guides or score in ranked. Never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD):
   - Jeweled Ball set (3 balls + trails) — $0.99 — cosmetic.
   - Golden Pagoda flag + hole cup — $1.99 — cosmetic.
   - Ornate Putter + Caddie portrait — $2.99 — Grok-card-art caddie portrait.
   - Moon Garden Bundle (all of the above + petal-burst hole-in-one) — $3.99.
   Max one wallet can spend day 1 = $9.96 (all four), under every tier cap incl. Unverified $50/day.
2. Payment flow (builder): verify launch token server-side first (verifyLaunchToken + appId; key = cherry_id ?? sub). One-time payments only, no recurring subscriptions. Every tx carries withAppReference(APP_ID) and a label <=80 chars (e.g. "Jade Links: Moon Garden Bundle"). Never bake Cherry's 10% into the tx. Unlock the cosmetic only AFTER the tx is verified on-chain; reject replays (same signature) idempotently.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Live tier today: UNKNOWN from portal (shared browser shows a non-owner wallet); profile says Verified ($1,000/tx, $5,000/wallet/day). Reject any order above the live tier's per-tx / per-wallet-day cap. Receiving wallet (approved by Sneaks 2026-12-03 06:57 ET): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. Play-credits only; no real-money stakes. Not iGaming.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.08 revenue per daily user; breakeven ≈ $20/month (hosting + art refresh, estimate). 7-day park line: under $15 revenue or under 40 users in the first 7 days → PARK. Scale line: $75 or 150 users in 7 days. Scale path: more paying wallets via room-vs-room weeks and share blinks; new gardens as $1.99–$3.99 drops; per-wallet caps don't limit total revenue.

## Art (quality bar)
Near-PS4/PS5 console-grade: cinematic 3D moonlit jade garden with volumetric mist, lantern bloom, water reflections under koi bridges and depth of field; gold-filigree pagoda ramps with jeweled inlay; sakura petals riding the wind; Grok card-artwork ornate caddie portraits. Icon + cover. Never flat CSS.

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px touch targets and drag-to-aim; cherry:ready ≤5s and first putt playable in 10s; seeded daily course identical for all players (test 1,000 seeds, every hole solvable in ≤4 strokes); deterministic server-side replay check of submitted strokes (anti-cheat); launch token verified server-side; withAppReference + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap orders rejected; tier read from token, not hardcoded; CSP frame-ancestors + /.well-known/cherry-app.json; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover + 3 garden themes at the quality bar above.
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room.
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
