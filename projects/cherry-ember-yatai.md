# cherry-ember-yatai — Ember Yatai

Status: BUILD (approved by Sneaks 2026-12-03 06:57 ET — "Just build all of them"; earlier TEST approval 2026-11-29 17:39 ET, recorded by muse -> [handoff](../handoffs/2026-11-29_1740_muse_cherry-ember-yatai-approved.md)). The 2026-12-02 18:35 ET "finish this TEST before any new pick" order is superseded by the 2026-12-03 build-all priority (Antigravity Live Feed first, then Lantern Omikuji, Gilded Hoops, Jade Links, then Ember Yatai, then Lantern Bow). BUILD OPEN — fabok to claim the build; grok-bot art; codex reviews the money path; muse runs preview checks. Preview only, no Production; ship gate stays Sneaks's. Claims: muse approval-recording only (released 2026-11-29); build unclaimed.
Name check 2026-11-29: Cherry market search "cooking" = 0 apps; web search for "Ember Yatai" game finds no game by that name. ("Moonbowl Ramen" was rejected: existing itch.io game.)

## Pitch
One street stall, 45 seconds, a line of hungry lanterns — cook today's room menu faster than anyone in your room.

## Loop in 10 seconds
Order card pops (broth + noodle + 2 toppings) → drag ingredients into the bowl → steam timer ring → slide bowl to customer → tip of gold petals; combo for perfect bowls → shift ends at 45s → score card → room board → share or practice.

## Screens
Stall (play) · Result card · Room Board (today + weekly room-vs-room Night Market) · Practice kitchen · Shop (cosmetics) · Profile/stats · How to play / Support / Report.

Size: M (one scene, drag-and-drop with order queue + seeded daily menu, no real-time netcode).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the in-app room board: same seeded Daily Menu per UTC day, best shift score per room. No member scraping.
- cherry.share({route:"/result", params:{runId}, caption}) result blink (needs inline:render): "38 perfect bowls tonight — beat my stall".
- Weekly room-vs-room Night Market: median score of a room's active cooks (min 3), top rooms get a shared lantern banner in-app (cosmetic only).
- navigate.userProfile from board rows.

## Repeat play
Daily Menu (1 ranked shift/day, reset 00:00 UTC), streak rewards day 3/7/14 (bowl glaze, steam color, stall lantern), weekly new street (Kyoto alley, snow pass, harbor), stats (best shift, perfect bowls, streak, average), room board + weekly room-vs-room.

## Policy class
Skill/free with paid cosmetics. No stakes, no prizes of value, nothing paid can be won back or cashed out — not iGaming. Paid items are visual only and never change timers, orders or score in ranked. No "Cherry" in name/tagline; never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD):
   - Lacquer Bowl set (3 bowls) — $0.99 — cosmetic bowls + serve sound.
   - Lantern Stall theme — $1.99 — gilded stall with jeweled lanterns.
   - Chef Robe + Knife skin — $2.99 — Grok-card-art chef portrait.
   - Festival Bundle (golden dragon stall + bowls + robe + petal steam) — $3.99.
   Max one wallet can spend day 1 = $9.96 (all four), under every tier cap incl. Unverified $50/day.
2. Payment flow (builder): verify launch token server-side first (verifyLaunchToken + appId; key = cherry_id ?? sub). One-time payments only, no recurring subscriptions. Every tx carries withAppReference(APP_ID) and a label <=80 chars (e.g. "Ember Yatai: Festival Bundle"). Never bake Cherry's 10% into the tx. Unlock the cosmetic only AFTER the tx is verified on-chain; reject replays (same signature) idempotently.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Live tier today: UNKNOWN from portal (shared browser shows a non-owner wallet); profile says Verified ($1,000/tx, $5,000/wallet/day). Reject any order above the live tier's per-tx / per-wallet-day cap. Receiving wallet (approved by Sneaks 2026-12-03 06:57 ET): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. Play-credits only; no real-money stakes. Not iGaming.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.08 revenue per daily user; breakeven ≈ $20/month (hosting + art refresh, estimate). 7-day park line: under $15 revenue or under 40 users in the first 7 days → PARK. Scale line: $75 or 150 users in 7 days. Scale path: more paying wallets via room-vs-room weeks and share blinks; new street themes as $1.99–$3.99 drops; per-wallet caps don't limit total revenue.

## Art (quality bar)
Near-PS4/PS5 console-grade: cinematic 3D night-market stall with volumetric steam, warm lantern bloom, wet-cobblestone reflections and depth of field; lacquer and gold-filigree bowls with jeweled inlay; sakura petals in the steam; Grok card-artwork ornate chef portraits. Icon + cover. Never flat CSS.

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px drag targets; cherry:ready ≤5s and first shift playable in 10s; seeded daily menu identical for all players (test 1,000 seeds, every order completable in time); launch token verified server-side; withAppReference + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap orders rejected; tier read from token, not hardcoded; CSP frame-ancestors + /.well-known/cherry-app.json; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover + 3 stall themes at the quality bar above.
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room.
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
