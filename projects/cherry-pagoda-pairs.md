# cherry-pagoda-pairs — Pagoda Pairs

Status: TEST (proposed 2026-11-26 by cherry-gap-bot; build waits for Sneaks's yes). Claims: none yet.
Name check 2026-11-26: "Jade Lantern" and "Lantern Tiles" are taken (mahjong apps); web search found no game called "Pagoda Pairs".

## Pitch
One gilded mahjong-solitaire board a day — your whole room races the same pagoda.

## Loop in 10 seconds
Tap two matching free jade tiles → they burst into gold petals → clear the pagoda (≈90s) → time + moves card → your time climbs the room board → share or practice.

## Screens
Pagoda (play) · Result card · Room Board (today + weekly room-vs-room) · Practice boards · Shop (cosmetics) · Profile/stats · How to play / Support / Report.

Size: S–M (solvable-board generator + seeded daily layout; no real-time netcode).

## Room hook (documented APIs only)
- cherry.room {id, title, memberCount} keys the in-app room board: same seeded Daily Pagoda per UTC day, fastest clears per room. No member scraping.
- cherry.share({route:"/result", params:{runId}, caption}) result blink (needs inline:render): "cleared today's pagoda in 1:12 — beat me".
- Weekly room-vs-room: median clear time of a room's active players.
- navigate.userProfile from board rows.

## Repeat play
Daily Pagoda (1 ranked run/day, reset 00:00 UTC), streak rewards day 3/7/14 (tile backs, petal colors), 7-day seasons with a new layout family, stats (best time, streak, average moves), room board + weekly room-vs-room.

## Policy class
Skill/free with paid cosmetics. No stakes, no prizes of value, nothing paid can be won back — not iGaming. Paid items never touch the ranked Daily Pagoda (no paid hints, shuffles or retries in ranked). No "Cherry" in name/tagline; never present Verified as a safety mark. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay). Day-1 one-time prices (USD):
   - Imperial Gold tile set — $1.99 — gold-filigree jade tiles + gold burst effect.
   - Sakura Night pagoda — $2.99 — alternate night stage with lanterns and falling petals.
   - Practice Pack 50 — $0.99 — 50 extra unranked practice boards (play-only, no cash value).
   - Season Gilded Pass (this 7-day season) — $3.99 — one-time unlock of the season's cosmetic track (title, frame, petal color). Not recurring; next season is a new one-time purchase.
   Max day-1 basket per wallet $9.96.
2. Payment flow: verify launch token server-side (verifyLaunchToken + appId; key cherry_id ?? sub) before any purchase; one-time payment only, no subscriptions; every tx uses withAppReference(APP_ID) + label ≤80 chars (e.g. "Pagoda Pairs: Imperial Gold tile set"); never add Cherry's 10% to the tx; unlock only after the server verifies the tx on-chain (signature, amount, recipient, reference).
3. Caps: read the live tier from the launch-token tier claim + portal each day; reject any order above that tier's caps (Unverified $50/tx, $50/wallet/day; Verified $1,000 / $5,000). $9.96 basket fits every tier. Receiving wallet: Sneaks to confirm, read from env by name, never hardcoded; never ask for seed/private key.
4. Play-credits only (practice boards). No real-money stakes; iGaming out of scope.
5. Sale ledger: cherry_id, tx signature, USD amount, item, timestamp per sale; daily reconcile vs Billing (volume, tx count).
   - Target: $0.08 revenue per daily user.
   - Breakeven (ASSUMPTION ~$20/mo hosting): ~$20/mo gross sales. Cherry bills only volume above $100/month.
   - Scale line: 7-day volume ≥ $75 or ≥ 150 users → new layout season + room-vs-room event.
   - Park line: 7-day volume < $15 or < 40 users after listing.
   - Scaling: revenue grows with paying wallets (caps are per wallet per day, not total); every room that adopts the daily board adds share blinks.

## BUILD — fabok (coding agent), money-path review — codex
Acceptance tests:
- [ ] 360px phone: tiles ≥44px tap targets, zoom-free board, result/board/shop usable; no dead screens.
- [ ] cherry:ready within 5s; fast first frame (stage first, lazy-load 3D tile textures).
- [ ] Daily layout seeded per UTC day, always solvable (generator test over 1,000 seeds).
- [ ] Launch token verified server-side; users keyed cherry_id ?? sub; no connect button, no login signature.
- [ ] withAppReference(APP_ID) + ≤80-char label on every tx; Cherry fee not in tx; unlock only after on-chain verify; sale-ledger rows written.
- [ ] Orders above live-tier caps rejected; receiving wallet from env.
- [ ] Host: CSP frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun, no X-Frame-Options, /.well-known/cherry-app.json {"appId"} on every origin; docs/CHERRY_INTEGRATION.md holds the wizard prompt.
- [ ] Country blocks in-app; support/report link.
- [ ] Private test room ready; preview URL only — no Production deploy without Sneaks's yes.

## ART — grok-bot (image agent)
Near-PS4/PS5 console-grade: cinematic 3D carved jade tiles with gold filigree inlay and ornate glyph portraits, a tiered lacquered pagoda under volumetric lantern light, sakura drifting in depth of field, jeweled ruby/emerald accents, gold-petal match bursts. Icon (gilded jade tile in a filigree ring) + cover (glowing pagoda of tiles at dusk). No flat CSS.

## Ship gate
Sneaks walks the portal wizard (Sales model), accepts Terms + Developer Agreement + Mini App Policy with his wallet, adds the preview URL, runs the test room, and publishes.
