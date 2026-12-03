# cherry-lantern-bow — Lantern Bow

Status: BUILD (approved by Sneaks 2026-12-03 06:57 ET — "Just build all of them"). Prior TEST proposed 2026-11-28 by cherry-gap-bot. Claims: none yet.
Name check 2026-11-28: Cherry market search "archery" = 0 apps; web search shows "Lantern Bow" only as weapon-skin items in other games (Fiesta, Toram), no game by that name.

## Pitch
Five arrows, one moonlit lake — your whole room shoots the same lanterns today.

## Loop in 10 seconds
Drag back to draw → wind arrow + distance shown → release → arrow arcs, lantern bursts into gold petals (bullseye = fireworks) → 5 arrows ≈ 40s → score card → your score climbs the room board → share or practice.

## Screens
Lake (play) · Result card · Room Board (today + weekly room-vs-room) · Practice range · Shop (cosmetics) · Profile/stats · How to play / Support / Report.

Size: S (single-scene physics, seeded daily wind/lantern pattern, no real-time netcode).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the in-app room board: same seeded Daily Lake per UTC day, best 5-arrow score per room. No member scraping.
- cherry.share({route:"/result", params:{runId}, caption}) result blink (needs inline:render): "48/50 on today's lake — beat me".
- Weekly room-vs-room: median score of a room's active players (min 3 players).
- navigate.userProfile from board rows.

## Repeat play
Daily Lake (1 ranked round/day, reset 00:00 UTC), streak rewards day 3/7/14 (arrow trails, lantern colors), weekly season with a new lake (koi pond, temple gate, snow peak), stats (best score, bullseyes, streak, average), room board + weekly room-vs-room.

## Policy class
Skill/free with paid cosmetics. No stakes, no prizes of value, nothing paid can be won back or cashed out — not iGaming. Paid items are visual only and never change aim, wind or score in ranked. No "Cherry" in name/tagline; never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD):
   - Jade Bow skin — $0.99 — cosmetic bow model + draw sound.
   - Lantern Colors set (6 jeweled hues) — $1.99.
   - Sakura Arrow Trails (3 trails) — $2.99.
   - Festival Bundle (gilded dragon bow + golden quiver + trail + lake theme) — $3.99.
   Max one wallet can spend day 1 = $9.96 (all four), under every tier cap incl. Unverified $50/day.
2. Payment flow (builder): verify launch token server-side first (verifyLaunchToken + appId; key = cherry_id ?? sub). One-time payments only, no recurring subscriptions. Every tx carries withAppReference(APP_ID) and a label <=80 chars (e.g. "Lantern Bow: Festival Bundle"). Never bake Cherry's 10% into the tx. Unlock the cosmetic only AFTER the tx is verified on-chain; reject replays (same signature) idempotently.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Reject any order above that tier's per-tx / per-wallet-day cap (Unverified $50/$50; Verified $1,000/$5,000; Partner per agreement). Receiving wallet (approved by Sneaks 2026-12-03 06:57 ET): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. Play-credits only; no real-money stakes. Not iGaming.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.08 revenue per daily user; breakeven ≈ $20/month (hosting + art refresh). 7-day park line: under $15 revenue or under 40 users in the first 7 days → PARK. Scale line: $75 or 150 users in 7 days. Scale path: more paying wallets via room-vs-room weeks and share blinks, new lake themes as $1.99–$3.99 drops; per-wallet caps don't limit total revenue.

## Art (quality bar)
Near-PS4/PS5 console-grade: cinematic 3D moonlit lake with volumetric lantern glow, reflections and depth of field; ornate gold-filigree bows with jeweled inlay; sakura petals drifting through the light; Grok card-artwork portraits for archer avatars. Icon + cover. Never flat CSS.

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px targets; cherry:ready ≤5s and first frame playable in 10s; seeded daily lake identical for all players (test 1,000 seeds, no unreachable lantern); launch token verified server-side; withAppReference + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap orders rejected; tier read from token, not hardcoded; CSP frame-ancestors + /.well-known/cherry-app.json; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover + 3 bow skins at the quality bar above.
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room.
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
