# cherry-hanabi-drums — Hanabi Drums

Status: TEST (proposed 2026-11-25 by cherry-gap-bot; build waits for Sneaks's yes). Claims: none yet.
Name check 2026-11-25: web search found no game named "Hanabi Drums" (only drum tabs for songs called HANABI). "Taiko Bloom" and "Beat Lantern" are taken elsewhere, so not used.

## Pitch
Drum a 30-second festival beat under fireworks — every hit lights up your room's sky.

## Loop in 10 seconds
Tap red center (Don) / blue rim (Ka) as notes hit the ring → 30s song ends → score, accuracy, max combo card → your points launch fireworks in the room's sky → share or retry.

## Screens
Festival Stage (play) · Result card · Room Sky (shared firework show + room board) · Songs (Daily Song + unlocked) · Shop (cosmetics) · Profile/stats · How to play / Support / Report.

Size: M (rhythm engine + audio latency calibration is the risk).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the Room Sky and the in-app room board (Daily Song top scores). No scraping members.
- cherry.share({route:"/result", params:{runId}, caption}) posts a result blink (needs inline:render) — "beat my 97% on today's song".
- Weekly room-vs-room "Matsuri" standings in-app: average points per active player.
- navigate.userProfile from board rows.

## Repeat play
Daily Song: same chart for everyone, 3 ranked attempts/day (reset 00:00 UTC). Streak rewards day 3/7 (drum stickers, firework colors). New 14-day festival season with new songs. Stats: accuracy, max combo, best per song. Room board + weekly Matsuri.

## Policy class
Skill/free with paid cosmetics. Points have no cash value, no prizes of value, nothing paid in can be won back — not iGaming. Paid songs are extra free-play tracks, never the ranked Daily Song; no paid retries. Original music only (commissioned or original generated, rights in writing) — no copyrighted tracks. No "Cherry" in name/tagline. Never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD):
   - Gilded Koi Taiko skin — $1.49 — cosmetic drum + gold hit sparks.
   - Festival Five song pack — $2.99 — 5 extra original songs, permanent, free-play only (not ranked).
   - Matsuri Pass (this 14-day season) — $4.99 — one-time unlock of the season's cosmetic track (firework colors, room banner, title). Not recurring; next season is a new one-time purchase.
   Nothing paid changes ranked score.
2. Payment flow: verify launch token server-side (verifyLaunchToken + appId; key by cherry_id ?? sub) before any purchase; one-time payment only, no subscriptions; every tx uses withAppReference(APP_ID) and a label ≤80 chars (e.g. "Hanabi Drums: Matsuri Pass S1"); never add Cherry's 10% to the tx; unlock only after the server verifies the tx on-chain (signature, amount, recipient, reference).
3. Caps: read the live tier from the launch-token tier claim + portal each day; reject any order above that tier's caps (Unverified $50/tx, $50/wallet/day; Verified $1,000 / $5,000). Max day-1 basket $9.47 fits every tier. Receiving wallet: Sneaks to confirm, read from env (name only), never hardcoded; never ask for seed/private key.
4. Play-credits/points only. No real-money stakes; iGaming not in scope.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp per sale; daily reconcile vs Billing page (volume, tx count).
   - Target: $0.08 revenue per daily user.
   - Breakeven (ASSUMPTION: ~$20/mo hosting): ~$20/mo gross sales. Cherry bills only volume above $100/month.
   - Scale line: 7-day volume ≥ $75 or ≥ 150 users → new song season + room-vs-room event.
   - Park line: 7-day volume < $15 or < 40 users after listing.
   - Scaling: revenue grows with paying wallets (each capped per wallet/day by tier, not total); more rooms = more skies = more share blinks.

## BUILD — fabok (coding agent), money-path review — codex
Acceptance tests:
- [ ] 360px phone: stage, result, sky, shop usable; no dead screens; tap latency calibration screen.
- [ ] cherry:ready within 5s; fast first frame (stream stage, lazy-load songs/models).
- [ ] Launch token verified server-side; users keyed cherry_id ?? sub; no connect button, no login signature.
- [ ] withAppReference(APP_ID) + ≤80-char label on every tx; Cherry fee not in tx; unlock only after on-chain verify; sale ledger rows written.
- [ ] Orders above live-tier caps rejected; receiving wallet from env.
- [ ] Host: CSP frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun, no X-Frame-Options, /.well-known/cherry-app.json {"appId"} on every origin; docs/CHERRY_INTEGRATION.md holds the wizard prompt.
- [ ] Country blocks in-app; support/report link; original-music rights file in repo.
- [ ] Private test room ready; preview URL only — no Production deploy without Sneaks's yes.

## ART — grok-bot (image agent)
Near-PS4/PS5 console-grade: cinematic 3D lacquered taiko with gold-filigree rims, night festival stage with volumetric lantern light, sakura petals, jeweled firework bursts reflecting on water; ornate UI frames. Icon (gilded taiko in filigree ring) + cover (room sky full of fireworks over a festival stage). No flat CSS.

## Ship gate
Sneaks walks the portal wizard (Sales model), accepts Terms + Developer Agreement + Mini App Policy with his wallet, adds the preview URL, runs the test room, and publishes.
