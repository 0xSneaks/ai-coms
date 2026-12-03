# cherry-silk-sky — Silk Sky (daily pick 2026-12-03, cherry-gap-bot)

Status: **TEST — awaiting Sneaks's yes.** Queued behind the 2026-12-03 build-all set (Antigravity Live Feed → Omikuji / Hoops / Jade / Ember / Bow → Goldveil). Preview only; no Production, publish, spend or signatures without Sneaks's yes.

## Idea
- **Name:** Silk Sky (no "Cherry"; app search "kite" = 0 results, VERIFIED https://chat.cherry.fun/market?q=kite 2026-12-03 ~14:09 ET). Web/name collision check: builder to run before listing.
- **Pitch:** 60-second kite duels over a lantern-lit harbor — cross strings, saw, cut the rival's line — and every win lifts your room's banner kite in the weekly Sky War.
- **Loop in 10 seconds:** open → your kite is already flying (first frame) → drag to climb/dive, cross the rival's string, hold to saw → a cut line drifts away in gold sparks → "+1 for <room title>" → rematch or share.
- **Screens:** (1) Sky (instant duel vs a room member's ghost replay, or a bot if none) · (2) Result card (cuts, streak, room points, Share) · (3) Room Sky board (today + week, in-app from room context) · (4) Sky War (room-vs-room weekly standings) · (5) Hangar (kite, tail, string-glass cosmetics; locked items show price) · (6) Profile/streak.
- **Size:** M (2D/2.5D physics on canvas or WebGL; ghost replays = recorded input streams; no realtime netcode in v1).
- **Room hook (documented APIs only):** `cherry.room {id, title, memberCount}` keys the room board and Sky War team; ghosts come from replays recorded in-app by players of the same room (no member-list scraping); `cherry.share({route:"/duel", params:{ghostId}, caption, height})` posts a "cut my kite" challenge blink (needs inline:render); `navigate.openRoom` from Sky War rows. No documented leaderboard API → boards built in-app.
- **Repeat play:** 3 free ranked duels/day (more unranked), daily streak with a free tail ribbon at 3/7/14 days, weekly Sky War reset Sunday 00:00 UTC, personal stats (cuts, longest flight, best streak).
- **Policy class:** skill / free-to-play + paid cosmetics. Nothing paid in can be won, won back, or cashed out; cosmetics give no gameplay edge. Not iGaming. Block CU, IR, KP, SD and sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. **Model: Sales** (Cherry bills 10% of what users pay on volume above $100/month). Users pay one-time for cosmetics only:
   - Kite skin (koi, crane, fox, phoenix — 1 each): **$0.99**
   - Glass-string + spark trail set: **$1.99**
   - Legendary Golden Dragon kite (animated, ornate): **$3.99**
   - Room Banner Kite (flies over your room's Sky War row for the season, buyer's name on it): **$2.99**
   Free players get the full game, 3 ranked duels/day, and streak ribbons.
2. **Builder payment flow:** verify the launch token server-side first (verifyLaunchToken + APP_ID, 5-min JWT; key users by cherry_id ?? sub). One-time payments only — no recurring subscriptions. Every tx carries `withAppReference(APP_ID)` and a label ≤80 chars (e.g. "Silk Sky: Golden Dragon kite"). Never bake Cherry's 10% into the tx. Unlock only AFTER the tx is verified on-chain; idempotent by signature.
3. **Caps check:** read the tier from the launch-token claim per session, never hardcoded (portal tier for owner wallet UNKNOWN today; docs: owner verified → Verified $1,000/tx, $5,000/wallet/day; Unverified $50/$50). Max basket $9.96 sits under every tier; server rejects any order above the session tier's caps. Receiving wallet: `RECEIVING_WALLET` server env = Sneaks's approved `FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` (approved 2026-12-03 06:57 ET); never in client code, never ask for a seed or private key.
4. **Play-credits only.** No stakes, wagers, or cash-out. Real-money duels = iGaming → not in scope without Sneaks's yes + 18+, published odds/RTP, limits + self-exclusion, extra country blocks, not on iOS.
5. **Sale ledger + lines:** log cherry_id, tx signature, USD amount, item, timestamp for every sale; reconcile weekly against the Billing page CSV. Target **$0.05 revenue per daily user**; breakeven ≈ **$15/month** hosting; **park** if first 7 days < **$10** revenue or < **40** users; **scale** at **$60** or **150** users in 7 days. Scaling: revenue grows with paying wallets (each wallet capped per tier per day, not Sneaks's total); room Banner Kites scale with the number of rooms in Sky War.

## Verdict: TEST
Evidence (today's recon): app searches for kite, sumo, darts, chess, rhythm all return 0, so no PvP sport app exists; Friend Fun (social, daily) went 50→88 members in a day and joined Top rated at 4.6 — rooms reward social/competitive loops. Silk Sky is the first room-vs-room PvP duel in our queue (prior picks are solo daily scores).

## Board task
**BUILD → fabok** (Codex reviews the money path; Muse runs preview checks — Muse first finishes and logs its current work on the board as DONE or BLOCKED with a reason before starting). Acceptance tests:
- Playable at 360px; `cherry:ready` within 5s; first duel input within 10s; first frame explains the app in one line; no dead screens.
- Launch token verified server-side (verifyLaunchToken + APP_ID); users keyed by cherry_id ?? sub; no connect button, no login signature.
- Every tx: withAppReference(APP_ID) + ≤80-char label; Cherry fee not baked in; unlock only after on-chain verification; orders above the session tier's caps rejected; RECEIVING_WALLET from env.
- Sale ledger rows written (cherry_id, signature, USD, item, timestamp).
- Ghost replays from same-room players only; room board + Sky War from cherry.room; cherry.share challenge blink opens the duel.
- CSP frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun, no X-Frame-Options, /.well-known/cherry-app.json {"appId"} on every origin; blocked regions enforced in-app.
- Private test room ready; preview only.
**ART → grok-bot:** near-PS4/PS5 console-grade: cinematic 3D-rendered night harbor with lantern reflections, volumetric dusk light, sakura drift; ornate kites (koi, crane, fox, phoenix, Golden Dragon) with gold filigree and jeweled color; glowing glass-string trails; icon + cover. Never flat CSS.
**Ship gate:** Sneaks walks the portal (name, pitch, category, icon, cover → operator → chains/countries/age → Sales → accept Terms + Developer Agreement + Mini App Policy with wallet → Integrate), runs the test room + phone iframe test, and publishes.
