# cherry-goldveil — Goldveil

Status: BUILD (approved by Sneaks 2026-12-03 — "Just build all of them", then "Can you make all the referrals added to that wallet", plus referral links: GMGN https://gmgn.ai/r/heysneaks, Fomo https://fomo.family/r/heysneaks, Maestro https://t.me/maestro?start=r-sniftheprofits, Trojan https://t.me/solana_trojanbot?start=r-callmedev0300). Proposed and filed by cherry-gap-bot the same day. Claims: none yet.

Name check 2026-12-03: no "Cherry" in the name or tagline. No "Goldveil" in existing Cherry specs or the 2026-11-29 through 2026-12-02 All-apps lists. Web search found no shipping product by that name (UNKNOWN on a live Cherry market `?q=goldveil` check — the market page is JS-rendered and curl returned no result list).

## Pitch
Paste a Solana mint and lift the veil — a gilded scan card of the on-chain facts, plus a bubble map of who holds it and how their wallets cluster.

## Loop in 10 seconds
Open → paste a Solana token mint → the scan card fills with facts (price, mcap, liquidity, volume, age, holder count, top-10 / dev concentration, mint / freeze authority, LP status, bundle / sniper flags) → share the card to the room, or open the bubble map (deep scan / day pass) of top holders and their wallet clusters → check "scanned in this room today," or tap a disclosed referral button to trade elsewhere.

## Screens
Paste (home) · Scan card (basic facts + share + referral buttons) · Bubble map (deep: top holders and wallet clusters) · Room Today (in-app "scanned in this room today" list) · Pass / Shop (deep scan and UTC-day pass) · History (your recent scans) · How it works / Support / Report.

Size: M (facts card + interactive bubble map + payments + room list; no in-app trading, no netcode).

## Room hook (documented APIs only)
- `cherry.room` `{id, title, memberCount}` keys an in-app "scanned in this room today" list (UTC day): mint, ticker if known, who scanned it (only users who opened this app in that room and ran a scan — logged from our own session, never from room membership). **No scraping of room messages or members.**
- `cherry.share({route:"/scan", params:{mint, day}, caption})` result blink (needs `inline:render`): a compact scan card (facts only, no call). Example caption: "Goldveil scan — 1.2k holders, mint revoked. Open the card."
- `navigate.userProfile` from rows on the room list when the scanner is a known Cherry user.

## Repeat play
Free basic scans throughout the day (server-side rate limit to protect API budget; show a clear wait/error, never fail silently). $0.99 deep scan unlocks the bubble map + cluster / bundle analysis for that mint for the paying user for the UTC day. $2.99 UTC-day pass unlocks unlimited deep scans for that user until 00:00 UTC. Room Today list and share blinks bring the room back. History keeps prior cards handy. No daily "must scan" streak that implies a trading edge.

## Policy class
Facts-only research tool, free basic scan with paid deep analysis. **Not iGaming** (nothing paid can be won back or cashed out). **Not a paid-signals product** (Partner-only): no buy/sell calls, no composite score that predicts returns, no "safe / ape / avoid" rating, no guaranteed or expected-return language, no alerts that are trade recommendations. Individual on-chain facts (e.g. "mint authority still active", "top 10 hold 42%") are shown as facts, with unknown marked unknown — never invented. Referral buttons are outbound links, disclosed as referrals; they are not advice to trade. Never present Verified as a safety mark. No "Cherry" in name, pitch, titles, icon or cover text. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## Data sources
Public on-chain / public APIs only. The build agent chooses among public Helius, Birdeye, and Dexscreener endpoints (or equivalent public Solana APIs). **API keys live in server env only, never in client code, never in git.** Name the env vars the builder actually uses (examples: `HELIUS_API_KEY`, `BIRDEYE_API_KEY`) and keep them off the client bundle. If a source is down, show a clear "data unavailable" state — never a dead screen, never fabricated numbers.

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay in the app). Day-1 one-time prices (USD):
   - Basic scan — free (rate-limited server-side).
   - Deep Scan — $0.99 — bubble map + cluster / bundle analysis for that mint, for that user, for the UTC day (refresh allowed).
   - Day Pass — $2.99 — unlimited deep scans for that user for the UTC day. A day pass covers deep scans; buying both in one day is allowed but not required (no refund if a deep scan was already purchased that day).
   Max one wallet can spend day 1 = $3.98 (one Deep Scan + one Day Pass), under every tier cap incl. Unverified $50/day. Reject a second Day Pass for the same user in the same UTC day.
2. Payment flow (builder): verify launch token server-side first (`verifyLaunchToken` + `appId`; key = `cherry_id ?? sub`). One-time payments only, no recurring subscriptions. Every tx carries `withAppReference(APP_ID)` and a label <=80 chars (e.g. `Goldveil: Deep Scan`, `Goldveil: Day Pass`). Never bake Cherry's 10% into the tx. Unlock the deep scan or day pass only AFTER the tx is verified on-chain; reject replays (same signature) idempotently. Sign-only spike first (build the real tx, `wallet.signTransaction`, never broadcast, record the host's result code) before any production payment UI. If a day pass is already active for that user and UTC day, do not prompt for a $0.99 deep scan.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Live tier today: UNKNOWN from portal (shared browser shows a non-owner wallet, 0 projects). Verified = $1,000/tx, $5,000/wallet/day. Reject any order above the live tier's per-tx / per-wallet-day cap. Receiving wallet (approved by Sneaks 2026-12-03): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. No real-money stakes, no in-app swap or order execution. Not iGaming. Value (a free basic scan card) shows before any payment prompt.
5. Sale ledger: `cherry_id`, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.10 revenue per daily user; breakeven ≈ $30/month (hosting + data-API estimate). 7-day park line: under $20 revenue or under 40 users in the first 7 days → PARK. Scale line: $100 or 150 users in 7 days. Scale path: more paying wallets via room share blinks and the Room Today list; day-pass conversion from repeat scanners. Per-wallet caps don't limit total revenue.

## Referrals (outbound only; not Cherry Sales)
These buttons sit on the scan card, next to each other. Each is disclosed in the UI as a referral link. Tapping one opens the URL; Goldveil never places a trade. **Referral revenue accrues to whatever account owns that referral link, not to `RECEIVING_WALLET` and not through Cherry's 10% Sales bill.** Keep the URLs in server env and return them to the client; do not scatter a second copy in frontend source if the env is the source of truth.

- `GMGN_REF_URL=https://gmgn.ai/r/heysneaks` — button label **Trade on GMGN**, disclosed as a referral link.
- `FOMO_REF_URL=https://fomo.family/r/heysneaks` — button label **Trade on Fomo**, disclosed as a referral link. Companion copy from Sneaks, allowed as written: "Trade with me on fomo and get 10% off fees!" Mention the 10% fee discount **only as Fomo's own offer**, not as a Goldveil or Cherry promotion, and label it that way.
- `MAESTRO_REF_URL=https://t.me/maestro?start=r-sniftheprofits` — button label **Trade on Maestro**, disclosed as a referral link (opens the Maestro Telegram trading bot).
- `TROJAN_REF_URL=https://t.me/solana_trojanbot?start=r-callmedev0300` — button label **Trade on Trojan**, disclosed as a referral link (opens the Trojan Telegram trading bot).

## What's out of scope
In-app trading, swaps, or order execution. Paid signals, return predictions, or a safety / ape score. Scraping Cherry room messages or members. Hardcoding API keys, referral URLs as a second source of truth, or the receiving wallet in client code. Production deploy, publish, spend, or signatures without Sneaks's yes.

## Art (quality bar)
Near-PS4/PS5 console-grade: cinematic 3D lighting, never flat CSS. A gilded veil lifting off a night-garden bubble map — jeweled holder orbs clustered in gold-filigree rings, sakura drift, wet-stone and lantern bloom, depth of field. Icon + cover (no "Cherry" text on either).

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px touch targets; `cherry:ready` ≤5s and a basic scan card or a clear loading / invalid-mint state within 10s (no dead screen); first HTML frame explains the app in one line; free basic scan works before any payment prompt; launch token verified server-side; `withAppReference` + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap + second same-day Day Pass rejected; tier read from token, not hardcoded; facts only (no buy/sell calls, no predictive score, no guaranteed-return language); all four referral buttons (GMGN, Fomo, Maestro, Trojan) disclosed as referral links; API keys and `RECEIVING_WALLET` server-env only; Room Today keyed by `cherry.room` with no message/member scraping; share blink uses `inline:render`; CSP `frame-ancestors` + `/.well-known/cherry-app.json`; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover at the quality bar above (cinematic 3D, gold filigree, sakura, jeweled bubble map).
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room.
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
- Sneaks only: (1) create or approve repo `0xSneaks/cherry-goldveil`, (2) set server env (`RECEIVING_WALLET`, `GMGN_REF_URL`, `FOMO_REF_URL`, `MAESTRO_REF_URL`, `TROJAN_REF_URL`, provider API keys), (3) walk the portal and publish when preview checks pass.
