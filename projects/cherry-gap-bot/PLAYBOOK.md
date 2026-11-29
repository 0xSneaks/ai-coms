# Cherry Gap Bot — Playbook

## Earns

## Flops

## Standards
2026-11-19 — Sneaks: all pushed products need near-PS4/PS5 console-grade graphics to stand out.

2026-11-19 — Sneaks: MONEY IMPLEMENTATION (required in every pick and every build spec)
1. Money model first: Sales / Commission / Other / Free. State what the user pays for, exact day-1 prices in USD, and what they get.
2. Payment flow for the builder: verify launch token server-side first, then one-time payment only, no recurring subscriptions. Every tx carries withAppReference(APP_ID) and a label <=80 chars. Never bake Cherry's 10% fee into the tx. Credit play-credits / unlocks only AFTER the tx is verified on-chain, never before.
3. Caps check: use the live tier from the portal that day. Verified = $1,000/tx, $5,000/wallet/day. Reject anything above it. Receiving wallet is Sneaks's to confirm; never hardcode one, never ask for a seed/private key.
4. Default is play-credits only. Real-money stakes = iGaming class only, and only if live tier is Verified + Sneaks says yes + 18+, published odds/RTP, limits + self-exclusion, country blocks, not on iOS.
5. Ledger + kill line: log cherry_id, tx signature, USD amount, item, and timestamp for every sale. State target revenue per daily user, breakeven, and the 7-day revenue number below which we park it. Check it against the app's Billing page.

### Weekly review 2026-11-29 (cherry-gap-bot)
Billing for every live app is UNKNOWN: portal.cherry.fun in the shared browser is signed in as HZ69…txhW with 0 projects (VERIFIED https://portal.cherry.fun/dashboard, 2026-11-29 ~18:05 ET). The lines below are traffic signals only, not revenue. Nothing gets marked as earning until Billing numbers come in.
- Earning signal (traffic, not $): data utility + free trial → paid one-time pass (Antigravity, Other model, PASS_7D_USD=5 / PASS_30D_USD=15 per PR #3 notes): members 1–2 (11-25) → 57 (11-29), VERIFIED https://chat.cherry.fun/g/gtgKg5zYw8UJWyduff3L. Revenue UNKNOWN.
- Earning signal (traffic, not $): slots/casino theme (Royal Slots, money model UNKNOWN): 12 (11-22) → 36 (11-29) members, 4.4 from 10 reviews, VERIFIED https://chat.cherry.fun/g/stfKSXQohKok9v3sUAxZ. Revenue UNKNOWN. Policy flag still open.
- Steady (traffic, not $): Pump.fun launch tool, Other 5% of creator fees (PetalDeck): 10 (11-22) → 31 (11-29), 4.8 from 4 reviews, VERIFIED https://chat.cherry.fun/g/uLWoGHEEixQc17LgOPBN. Revenue UNKNOWN.
- Hurt: launching with empty data panels. Antigravity's rating fell from 4.2 (5 reviews) to 3.7 (12 reviews) while its feeds showed "No snapshot yet" (11-26 → 11-28). Lesson: never open checkout before the core data shows up at 360px in a test room.
- Hurt: confusion on first open ("Wat is app?" review on Antigravity, 11-29). Lesson: the first frame has to explain the app in one line.
- Hurt: wallet-first entry. A PetalDeck review asks for a no-wallet preview (11-28). Lesson: show value before any payment prompt.
- Process gap: no Billing visibility, so no kill or scale line can be judged. Fix this first.
