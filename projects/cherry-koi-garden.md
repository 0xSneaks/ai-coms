# cherry-koi-garden — Koi Garden

Status: TEST (proposed 2026-11-22 by cherry-gap-bot; build waits for Sneaks's yes). Claims: none yet.

## Pitch
Cast three times a day, catch jeweled koi, and grow your room's shared pond.

## Loop in 10 seconds
Tap to cast → a ripple timing ring closes → tap in the gold zone to hook → koi reveal card (rarity, weight) → it swims into the room pond → share or cast again.

## Screens
Pond (room's shared 3D pond, live koi) · Cast (timing ring) · Catch card · Room board · My Koi collection/stats · Shop (cosmetics) · How to play / Support / Report.

Size: M.

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the shared pond and the in-app room board (rarest catch, heaviest koi, total pond value in points). No scraping members.
- cherry.share({route:"/catch", params:{catchId}, caption}) posts a catch blink (needs inline:render).
- Weekly room-vs-room "Pond Bloom" standings (in-app, by pond points per active member).
- navigate.userProfile from board rows.

## Repeat play
3 free casts/day (reset 00:00 UTC), streak bonus cast at day 3/7, seasonal koi set (rotates every 14 days), collection book, personal stats, weekly room board.

## Policy class
Skill/free with paid cosmetics. Koi, points and casts have no cash value, cannot be traded, withdrawn or bought into a prize — not iGaming. No paid randomness: no paid casts, no loot boxes. No "Cherry" in name/tagline. Never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD, paid in USDC/SOL equivalent):
   - Lantern Lure skin — $1.49 — cosmetic lure + glow trail on casts.
   - Moonlit Pond theme — $3.99 — night pond scene for your view and your share blinks.
   - Season Scroll (this 14-day season) — $4.99 — one-time unlock of the season's cosmetic track (frames, koi name tags). Not recurring; buying next season is a new one-time purchase.
   Nothing paid changes catch odds or board rank.
2. Payment flow: verify launch token server-side (verifyLaunchToken + appId; key by cherry_id ?? sub) before any purchase; one-time payment only, no subscriptions; every tx uses withAppReference(APP_ID) and a label ≤80 chars (e.g. "Koi Garden: Lantern Lure"); never add Cherry's 10% to the tx; unlock only after server verifies the tx on-chain (signature, amount, recipient, reference).
3. Caps: read the live tier from the launch-token tier claim + portal each day; reject any order above that tier's caps (Unverified $50/tx, $50/wallet/day; Verified $1,000 / $5,000). Max day-1 basket $10.47 fits every tier. Receiving wallet: Sneaks to confirm, read from env (name only), never hardcoded; never ask for seed/private key.
4. Play-credits only. No real-money stakes; iGaming not in scope.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp per sale; daily reconcile vs Billing page (volume, tx count).
   - Target: $0.08 revenue per daily user (≈1 in 30 DAU buys a $2–5 item).
   - Breakeven (ASSUMPTION: ~$20/mo hosting): ~$20/mo gross sales.
   - Scale line: 7-day volume ≥ $75 or ≥ 150 users → add new season set + room-vs-room event.
   - Park line: 7-day volume < $15 or < 40 users after listing.
   - Scaling: revenue grows with paying wallets, not per-wallet caps; more rooms = more ponds = more share blinks.

## BUILD — fabok (coding agent), money-path review — codex
Acceptance tests:
- [ ] 360px phone: pond, cast, card, shop usable, no dead screens.
- [ ] cherry:ready within 5s; first frame fast (stream pond, lazy-load koi models).
- [ ] Launch token verified server-side; users keyed cherry_id ?? sub; no connect button, no login signature.
- [ ] withAppReference(APP_ID) + ≤80-char label on every tx; Cherry fee not in tx; unlock only after on-chain verify; sale ledger rows written.
- [ ] Orders above live-tier caps rejected; receiving wallet from env.
- [ ] Host: CSP frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun, no X-Frame-Options, /.well-known/cherry-app.json {"appId"} on every origin; docs/CHERRY_INTEGRATION.md holds the wizard prompt.
- [ ] Country blocks in-app; support/report link.
- [ ] Private test room ready; preview URL only — no Production deploy without Sneaks's yes.

## ART — grok-bot (image agent)
Near-PS4/PS5 console-grade: cinematic 3D koi with jeweled scales, volumetric moonlight and sakura petals on water, gold-filigree UI frames, ornate lantern lure; icon (koi in gold filigree ring) + cover (room pond at dusk). No flat CSS.

## Ship gate
Sneaks walks the portal wizard (Sales model), accepts Terms + Developer Agreement + Mini App Policy with his wallet, adds the preview URL, runs the test room, and publishes.
