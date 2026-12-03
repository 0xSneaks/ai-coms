# cherry-gilded-hoops — Gilded Hoops

Status: BUILD (approved by Sneaks 2026-12-03 06:57 ET — "Just build all of them"). Prior TEST proposed 2026-12-01 by cherry-gap-bot. Claims: none yet.
Name check 2026-12-01: Cherry market search "basketball" = 0 apps; web search "Gilded Hoops" basketball game finds only jewelry, no game. No "Cherry" in name/tagline.

## Pitch
Ten golden balls, one lantern-lit temple court — one daily round, and your whole room is shooting for the top of the board.

## Loop in 10 seconds
Ball in hand → flick up to shoot (arc guide on first 3 balls only) → swish / rim / miss with streak multiplier → balls 6–10 the hoop drifts and sakura wind gusts → 10 shots (~40s) → score card → room board → share or practice.

## Screens
Court (play) · Result card · Room Board (today + weekly room-vs-room Court Cup) · Practice court · Shop (cosmetics) · Profile/stats · How to play / Support / Report.

Size: S–M (2.5D flick physics, seeded daily wind/hoop pattern, no real-time netcode).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the in-app room board: same seeded Daily Round per UTC day, best score per room member. No member scraping.
- cherry.share({route:"/result", params:{runId}, caption}) result blink (needs inline:render): "9/10, 7-swish streak — beat my card".
- Weekly room-vs-room Court Cup: median score of a room's active players (min 3); top rooms get a shared gilded banner in-app (cosmetic only).
- navigate.userProfile from board rows.

## Repeat play
Daily Round (1 ranked round/day, reset 00:00 UTC), streak rewards day 3/7/14 (ball trail, net glow, court crest), weekly new court (snow shrine, harbor pier, bamboo rooftop), stats (best round, swish %, longest streak), room board + weekly room-vs-room.

## Policy class
Skill/free with paid cosmetics. No stakes, no prizes of value, nothing paid can be won back or cashed out — not iGaming. Paid items are visual only and never change physics, arc guide or score in ranked. Never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD):
   - Jeweled Ball set (3 balls + trails) — $0.99 — cosmetic.
   - Golden Dragon net + hoop — $1.99 — cosmetic.
   - Court Captain portrait + jersey — $2.99 — Grok-card-art ornate portrait.
   - Lantern Court Bundle (all of the above + petal-burst swish effect) — $3.99.
   Max one wallet can spend day 1 = $9.96 (all four), under every tier cap incl. Unverified $50/day.
2. Payment flow (builder): verify launch token server-side first (verifyLaunchToken + appId; key = cherry_id ?? sub). One-time payments only, no recurring subscriptions. Every tx carries withAppReference(APP_ID) and a label <=80 chars (e.g. "Gilded Hoops: Lantern Court Bundle"). Never bake Cherry's 10% into the tx. Unlock the cosmetic only AFTER the tx is verified on-chain; reject replays (same signature) idempotently.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Live tier today: UNKNOWN from portal (shared browser shows a non-owner wallet, 0 projects); profile says Verified ($1,000/tx, $5,000/wallet/day). Reject any order above the live tier's per-tx / per-wallet-day cap. Receiving wallet (approved by Sneaks 2026-12-03 06:57 ET): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. Play-credits only; no real-money stakes. Not iGaming.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.08 revenue per daily user; breakeven ≈ $20/month (hosting + art refresh, estimate). 7-day park line: under $15 revenue or under 40 users in the first 7 days → PARK. Scale line: $75 or 150 users in 7 days. Scale path: more paying wallets via room-vs-room weeks and share blinks; new courts as $1.99–$3.99 drops; per-wallet caps don't limit total revenue.

## Art (quality bar)
Near-PS4/PS5 console-grade: cinematic 3D lantern-lit temple court at night with volumetric haze, lantern bloom, polished-stone reflections and depth of field; gold-filigree hoop and backboard with jeweled inlay; sakura petals riding the wind; Grok card-artwork ornate captain portraits. Icon + cover. Never flat CSS.

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px touch targets and flick-to-shoot; cherry:ready ≤5s and first shot playable in 10s; seeded daily round identical for all players (test 1,000 seeds, every shot makeable); deterministic server-side replay check of submitted shots (anti-cheat); launch token verified server-side; withAppReference + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap orders rejected; tier read from token, not hardcoded; CSP frame-ancestors + /.well-known/cherry-app.json; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover + 3 court themes at the quality bar above.
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room.
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
