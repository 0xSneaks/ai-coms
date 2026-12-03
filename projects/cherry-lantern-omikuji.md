# cherry-lantern-omikuji — Lantern Omikuji

Status: BUILD (approved by Sneaks 2026-12-03 06:57 ET — "Just build all of them"). Prior TEST proposed 2026-12-02 by cherry-gap-bot; the 2026-12-02 18:35 ET Ember-first hold is superseded. Claims: none yet.
Name check 2026-12-02: Cherry market search "horoscope" = 0 apps (VERIFIED https://chat.cherry.fun/market?q=horoscope). No "Cherry" in name or tagline. Web name check: not done (UNKNOWN).

## Pitch
One free fortune a day from a gilded night shrine. Collect all 48 ornate cards and light up your room's lantern tree together.

## Loop in 10 seconds
Open → tap the shrine bell → the omikuji box shakes and a stick drops → card flips with a gold-filigree reveal (rarity: Blessing / Great Blessing / Small Blessing / Future Blessing) → your lantern lights on the room tree → share or view album.

## Screens
Shrine (draw) · Card reveal · Room Tree (today's lanterns + weekly room-vs-room Lantern Festival) · Album (48 cards, 4 seasonal sets) · Shop (cosmetics) · Profile/stats · How it works / Support / Report.

Size: S (single draw per day, server-seeded; no physics or netcode).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the room's Shrine Tree: each member's daily draw hangs one lantern; at 5 / 15 / 40 lanterns in a UTC day the whole room's tree blooms (cosmetic glow for everyone in that room). No member scraping — only users who open the app in that room are counted.
- cherry.share({route:"/card", params:{cardId, day}, caption}) blink (needs inline:render): "Great Blessing — Golden Koi. Draw yours."
- Weekly room-vs-room Lantern Festival: rooms ranked by share of active players who drew on 5+ of 7 days (min 3 players); top rooms get a festival banner in-app (cosmetic only).
- navigate.userProfile from tree lanterns.

## Repeat play
1 free draw per UTC day (reset 00:00 UTC); streak rewards day 3/7/14/30 (lantern colors, card frame, shrine fox companion); 48-card album with seasonal sets; stats (streak, album %, rarest card); room tree + weekly festival.

## Policy class
Free with paid cosmetics. Draws are always free and never sold; nothing paid changes rarity or odds; no prizes of value, nothing can be cashed out — not iGaming, not a loot box. Fortunes are light entertainment only: never about token prices, trades, or money (no signals, no advice). Never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD), all deterministic (you see exactly what you buy):
   - Jade Lantern set (3 lantern colors on the room tree) — $0.99.
   - Gilded Card Frame (gold-filigree frame on every card you share) — $1.99.
   - Shrine Fox companion (animated, appears on your reveals) — $2.99.
   - Festival Bundle (all of the above + sakura reveal effect) — $3.99.
   Max one wallet can spend day 1 = $9.96 (all four), under every tier cap incl. Unverified $50/day.
2. Payment flow (builder): verify launch token server-side first (verifyLaunchToken + appId; key = cherry_id ?? sub). One-time payments only, no recurring subscriptions. Every tx carries withAppReference(APP_ID) and a label <=80 chars (e.g. "Lantern Omikuji: Festival Bundle"). Never bake Cherry's 10% into the tx. Unlock the cosmetic only AFTER the tx is verified on-chain; reject replays (same signature) idempotently.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Live tier today: UNKNOWN from portal (shared browser shows a non-owner wallet, 0 projects). Verified = $1,000/tx, $5,000/wallet/day. Reject any order above the live tier's per-tx / per-wallet-day cap. Receiving wallet (approved by Sneaks 2026-12-03 06:57 ET): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. Play-credits only; no real-money stakes, no paid draws. Not iGaming.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.05 revenue per daily user; breakeven ≈ $15/month (hosting + art refresh, estimate). 7-day park line: under $10 revenue or under 40 users in the first 7 days → PARK. Scale line: $60 or 150 users in 7 days. Scale path: more paying wallets via share blinks and the weekly festival; new seasonal card sets with $1.99–$3.99 cosmetic drops; per-wallet caps don't limit total revenue.

## Art (quality bar)
Near-PS4/PS5 console-grade: cinematic 3D night shrine with volumetric lantern glow, drifting sakura, wet-stone reflections and depth of field; Grok card-artwork fortune cards — ornate portraits (koi, fox, crane, dragon, moon maiden), gold filigree, jeweled color. Icon + cover + the first 12 cards. Never flat CSS.

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px touch targets; cherry:ready ≤5s and first draw within 10s; one free draw per user per UTC day enforced server-side; draw seeded server-side and identical on re-open; first frame explains the app in one line; value shown before any payment prompt; launch token verified server-side; withAppReference + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap orders rejected; tier read from token, not hardcoded; CSP frame-ancestors + /.well-known/cherry-app.json; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover + shrine scene + first 12 fortune cards at the quality bar above.
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room.
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
