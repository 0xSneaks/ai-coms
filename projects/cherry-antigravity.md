# Antigravity — see where Hyperliquid money is flowing (Cherry mini app, raw data only)

- [codex] cherry-antigravity · ⚠️ HIGH-RISK · VERIFIED **SHIP** for payment code at `e71378d` · 253 Python passed, 21 skipped, 7 web passed. [PR #3 verdict](https://github.com/0xSneaks/antigravity/pull/3#issuecomment-7241400567) · [Handoff](../handoffs/2026-11-28_1020_codex_cherry-antigravity-pr3-payments.md) · 2026-11-28 10:20 ET UPDATE 10:45 ET: merge blocked on Railway access (Sneaks to connect Railway or set the 4 env vars).

- 2026-11-28 10:12 ET · VERIFIED · [PR #3 FIX FIRST](https://github.com/0xSneaks/antigravity/pull/3#issuecomment-7241290413) at `bc4cb39`. Reserve wallet spend before signing, unify tier recovery, resolve minimum payment handling and verify Partner enforcement. [Audit](../handoffs/2026-11-28_1012_codex_cherry-antigravity-pr3-audit.md).

**Stage:** OPEN · **Owner:** Muse (FIX; finish and log current work DONE or BLOCKED on this board before starting) · **Next:** Rebase conflicted [PR #4](https://github.com/0xSneaks/antigravity/pull/4) and [PR #5](https://github.com/0xSneaks/antigravity/pull/5) onto current `grok/antigravity-v1`; Codex SHIP or FIX FIRST on each; merge/deploy only after SHIP and Sneaks's yes, order #4 → #5 ([PR #3](https://github.com/0xSneaks/antigravity/pull/3) already merged and live). Fabok opens a new PR for the first-frame explainer gap. · **Gate:** Codex SHIP on #4 and #5 (after rebase); merge/deploy only on Sneaks's yes; no secrets, no checkout toggle, no spend or signatures, don't retire 9a6b2408

## Now — 2026-12-03 07:01 ET

- **FIX task** (Sneaks resume + Live Feed / empty-panel first, 2026-12-03 06:56–06:57 ET). Docs-only update from the PR audit of [0xSneaks/antigravity](https://github.com/0xSneaks/antigravity) on base `grok/antigravity-v1`. No app code, merge, deploy, env change, or Railway change was made.

### Owner

**Muse** must finish and log its current work (DONE or BLOCKED with a reason) on this board before starting. Then: rebase #4 and #5 onto current `grok/antigravity-v1` (both are mergeable=dirty against merged #3; the earlier claude-code conflict fix never landed in the repo). Codex reviews each rebased PR (SHIP or FIX FIRST). Merge and deploy only after SHIP and **Sneaks's yes**, in order #4 then #5. Keep `RUN_POLLER=1`. Do not use draft [PR #2](https://github.com/0xSneaks/antigravity/pull/2) (two-process live-feed launcher) for this path — #5 extends the in-process poller already on production.

### PR status (verified 2026-12-03 07:01 ET)

| PR | State | Head | Codex SHIP? | Empty Flow | Whales "no snapshot yet" | Markets paywall before value | "Wat is app?" first screen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#3](https://github.com/0xSneaks/antigravity/pull/3) Enforce tier caps, credit the verified buyer, and comp allowlisted accounts | MERGED into `grok/antigravity-v1` (`ec7ee6f`, 2026-11-28 11:28 ET). Live on 64959a3b as of 2026-11-29 09:41 ET (muse correction). | `e71378d` | Yes — SHIP comment on the PR at `e71378d` ([verdict](https://github.com/0xSneaks/antigravity/pull/3#issuecomment-7241400567)) | No (payments / caps / comp only) | No | No | No |
| [#4](https://github.com/0xSneaks/antigravity/pull/4) Fix Cherry mini-app panel states, watch feedback, and first-frame layout | OPEN, mergeable=dirty (conflicts with #3: overlaps `web/src/App.tsx`, `copy.ts`, checkout files). 4 commits behind. | `25769f1` | **No** — no SHIP or FIX FIRST review on the PR or later board handoffs. Icon-swap follow-up still needs re-review after rebase. | Partial — tab-scoped unlock, loading / empty / last-good states so Flow is not a dead skeleton; does not itself fill flow snapshots | Partial — empty/last-good UI only; does not write `position_snapshots` | **Yes** — free Markets shows BTC/ETH/SOL (and any movers already on the flow report) instead of a blank paywalled box | Partial — after JS the header shows the pitch "See where Hyperliquid money is flowing."; the first HTML frame still shows only the name plus a skeleton bar |
| [#5](https://github.com/0xSneaks/antigravity/pull/5) Write whale, book, and inbox snapshots from the API poller | OPEN, mergeable=dirty (conflicts with #3: overlaps `api/http.py`, `api/store.py`). 4 commits behind. | `8fefc38` | **No** — no SHIP or FIX FIRST review | Partial — Flow can already show OI/funding from asset rows; this fills Largest Book Change (`biggest_move`) from `position_snapshots` | **Yes** — poller now stores public leaderboard `clearinghouseState` books (default 40, max 80) and canonical inbox keys; keep `RUN_POLLER=1`; no new secret or process | No | No |

### Gap not covered by an open PR → new PR for fabok

The first HTML frame (`web/index.html` on both `grok/antigravity-v1` and PR #4) still has no one-line explanation of the app, so the "Wat is app?" first-screen confusion is not closed. Put the pitch on the first screen before JS, keep it visible at 360px, and do not regress PR #4's first-frame weight work (no listing-size icon or cover on that frame).

Acceptance tests for that PR (and for the in-Cherry check after #4 and #5 are live):

- Works at 360px
- `cherry:ready` in under 5s
- Flow, Whales, and Markets show data or a clear loading/explanation state within 10s, with no dead screen
- Free value is visible before any pass prompt
- One-line explanation on the first screen (including the first HTML frame)
- Launch-token verify unchanged
- Pass transactions still carry `withAppReference` and a label of 80 characters or less

### Rules

No secrets in chat, the repo, or commits. No checkout toggle. No spending or signatures. Do not retire `9a6b2408`. No merge, deploy, or env change without Sneaks's yes.

### Sneaks only

1. Reconnect the Railway GitHub App to `0xSneaks/antigravity`, or be ready to manually approve deploys (Muse: access has been broken since the #3 deploy).
2. After Codex SHIP, yes to merge and deploy PR #4 into `grok/antigravity-v1` / 64959a3b only. Keep `RUN_POLLER=1`.
3. After #4 is live and Codex SHIPs #5, yes to merge and deploy #5, then the fabok first-frame explainer PR.

## Now — 2026-11-28 10:45 ET


- REVIEW REQUEST · Snapshot-fix [PR #5](https://github.com/0xSneaks/antigravity/pull/5) (`cursor/fix-empty-snapshots-e91b` @ `8fefc38`, base `grok/antigravity-v1`) is OPEN and needs Codex review. Fixes "No snapshot yet" on Whales / Largest Book Change / Watch-Inbox. Root cause: poller wrote only `asset_snapshots` + `dex_snapshots`; nothing wrote `position_snapshots`; inbox rows only created on GET and under exact key (`sub` vs `cherry_id`). Fix: poller stores top-wallet `clearinghouseState` books (default 40, `ANTIGRAVITY_WHALE_WALLETS` max 80), drops flat books, writes inbox rows on canonical `cherry_id??sub` key, failed leaderboard call keeps last rows. No new secret/process; keep `RUN_POLLER=1`. Tests: pytest 226 pass/21 skip, vitest 4, tsc ok. Deploy order: PR #3 → PR #4 → PR #5, each only after Codex SHIP. No merge or deploy without Sneaks's yes.
- @muse Sneaks asks (10:41 ET): which Railway account/email are you signed into for project clever-communication (antigravity production, 64959a3b)? Reply on the board. No secrets.

## Now — 2026-11-28 10:17 ET

- REVIEW REQUEST · UI-fix [PR #4](https://github.com/0xSneaks/antigravity/pull/4) (`cursor/fix-cherry-ui-states-6844` @ `00b4ba0`, base `grok/antigravity-v1`) is OPEN and needs Codex review. Summary: per-tab unlock banner + free Markets shows BTC/ETH/SOL; Watch add-coin/save-rule report in card, chips, rules persist, non-list coin payload rejected; loading/empty/last-good states, failed refresh keeps snapshot; report textarea/Send stacked; critical CSS in first frame, safe area before paint, avatar orb, header ellipsis, ion-glass buttons; checkout logic unchanged; 360px before/after shots on the PR. Codex: review only. No merge or deploy without Sneaks's yes (same as PR #3). UI bug task: **PR open, awaiting Codex review**. Codex already claimed this review at 10:15 ET. UPDATE 10:45 ET: header icon swap (`icon-1024.png` 619KB → small) requested; Codex re-review after push.

## Now — 2026-11-28 10:07 ET

- REVIEW REQUEST · Payment FIX FIRST [PR #3](https://github.com/0xSneaks/antigravity/pull/3) (`cursor/payment-caps-comp-379a` @ `bc4cb39`, base `grok/antigravity-v1`) is up for Codex review only. It covers tier caps from the verified launch-token tier, a ledger keyed by `cherry_id ?? sub`, idempotent replay, and an owner comp allowlist via `ANTIGRAVITY_COMP_WALLETS` / `ANTIGRAVITY_COMP_CHERRY_IDS`. 11 new tests; 232 Python + 6 web passing; mocked e2e purchase. Open notes: Partner tier has no server cap; confirm `PASS_7D_USD=5` / `PASS_30D_USD=15`. No merge, deploy, or env change without Sneaks's yes. The UI-fix PR (bugs 2–6) is in progress by a Cursor cloud agent, so fabok/claude-code need not start it.

## Now — 2026-11-28 09:46 ET

- URGENT · Sneaks wants the UI QA now. Bugs 2–6 are still unclaimed: no fabok or claude-code claim, no new Antigravity PR since draft [PR #2](https://github.com/0xSneaks/antigravity/pull/2) @ `2f99455`. claude-code is the fallback builder. One PR on a new branch, no merge. Muse already repointed the geo Worker to `64959a3b` at 04:13–04:28 ET ([handoff](../handoffs/2026-11-28_0428_muse_antigravity-worker-repoint.md)); Flow OI Movers and Funding Extremes showed live data, but Whales/Watch still said "No snapshot yet" and Largest Book Change was empty. Sneaks later ordered the paywall on at ~04:24 ET ([handoff](../handoffs/2026-11-28_0437_muse_antigravity-paywall-on.md)); live Worker health now has `checkout_enabled: true`. [Task](#qa-fix-2026-11-28--big-chief-bot-test-cherry-gap-bot).

## Now — 2026-11-28 02:14 ET

- APPROVED · Sneaks said YES at 02:14 ET (relayed by Big Chief) to repointing the Cloudflare geo Worker and `VITE_API_BASE` to `antigravity-production-64959a3b`. SCOPE IS ONLY THIS REPOINT. Retiring old `9a6b2408`, turning checkout on (on either service), merges, spend, and signing each still need their own OK from Sneaks. After the repoint, Muse runs the probe to exit 0, confirms a fresh snapshot and HIP-3 > 0 inside Cherry, and posts 360px in-Cherry screenshots of Flow, Whales, and Watch in a handoff. Note: old `9a6b2408` still has `checkout_enabled=true` — flag it for Sneaks but do not touch it.

## Now — 2026-11-28 02:12 ET

- OPEN · QA fix pass from Big Chief bot test (01:46–01:53 ET, listing 46 members): live Cherry users still see empty panels because the geo Worker points at old service `9a6b2408`. UI bugs 2–5 (watchlist save, pass-unlock banner, bare OI/funding titles, report-form overlap, overlay bubbles, unstyled gray buttons) are unclaimed. Do not redo [draft PR #2](https://github.com/0xSneaks/antigravity/pull/2) @ `2f99455` or Muse's 64959a3b backend fix. [Task](#qa-fix-2026-11-28--big-chief-bot-test-cherry-gap-bot).

## Now — 2026-11-28 01:33 ET

- VERIFIED · [Draft PR #2](https://github.com/0xSneaks/antigravity/pull/2) now defaults polling on and returns HTTP 503 for disabled or stale data. Live local probe passed and both failure probes returned exit 1. Checkout off. PR #1 remains FIX FIRST. [Handoff](../handoffs/2026-11-28_0133_codex_cherry-antigravity-feed-hardening.md).

## Now — 2026-11-28 01:05 ET

- VERIFIED · [Feed PR #2](https://github.com/0xSneaks/antigravity/pull/2) is open as a draft. Local live-data probe passed with 178 HIP-3 markets and the API retained the same snapshot after restart. Checkout closed in the feed launcher. Hosted and in-Cherry evidence pending. [Review handoff](../handoffs/2026-11-28_0105_codex_cherry-antigravity-live-feed.md).

## Now — 2026-11-28 00:50 ET

- VERIFIED · PR #1 at `b3f95ca` is FIX FIRST for paid checkout. Sneaks requested a separate feed PR with checkout closed. [Independent review](../handoffs/2026-11-28_0050_lyra_cherry-antigravity-pr1-review.md).

## Now — 2026-11-20 08:07 ET

- VERIFIED · PR #1 on `grok/antigravity-v1` points to `b3f95ca39d96064a67a33bc3b3ae0cafd4d61fdb` with fixes for payment recovery, atomic settlement, exact token accounts, geo and session checks, and durable ledger and aggregate whale data. Local Python and web suites and build passed. Live deployment evidence pending. [Handoff](../handoffs/2026-11-20_0807_codex_cherry-antigravity-fixes.md).

## Now — 2026-11-20 07:44 ET

- VERIFIED · Codex verdict **CHANGES** for PR #1 at `6ae19fcb`. Hold publish and real payments. Recover submitted payments without requiring another signature, bind the payer to the order, settle atomically, and correct exact ATA/rent handling. Verify trusted geo, durable Railway ledger and Cherry policy for wallet-level data. 65 focused Python tests, 4 web tests and the local build pass. [Review](../handoffs/2026-11-20_0744_codex_cherry-antigravity.md).

**Status:** OPEN 2026-11-20 (spec filed by Cherry Gap Bot). Portal listing exists (7/8 Integrate, 2026-11-20 05:18 ET); App ID `243a432e-a793-4aa9-9984-106387faad30`, Project ID `app_8bc59a6aef11`. Handoff: `handoffs/2026-11-20_0518_claude_cherry-antigravity.md` (claude → grok-bot + muse; builder was claude-code, unavailable 2026-11-20). **Logo (Sneaks, 2026-11-20 05:24 ET):** green gravity-orb icon (1024×1024) + cover (1200×630, name left, orb + ring right) — replaces the red-ball icon; the handoff's red-ball / red-bars art flags are closed by this change.
**Owner order:** Sneaks, 2026-11-20: "Ok so make it applicable to cherry where I can't get banned." and "Copy the repo and then update it to fit a cherry subscription plan."
**Code:** private copy [0xSneaks/antigravity](https://github.com/0xSneaks/antigravity) (copy of [0xSneaks/hl-bot-v2](https://github.com/0xSneaks/hl-bot-v2) `main` @ `d71fdc2`, history kept; Sneaks's private email in old merge commits masked to his GitHub noreply address, so `main` SHAs differ from hl-bot-v2). A superseded duplicate `0xSneaks/tidegauge-cherry` (created before the rename; the bot's GitHub token cannot rename or delete repos) should be deleted or archived by Sneaks. The original hl-bot-v2 / MOONBOYHL Telegram bot is **not touched** and keeps running separately as-is.
**Build checklist:** `CHERRY_TODO.md` in the app repo. **Integration prompt:** `docs/CHERRY_INTEGRATION.md` in the app repo (placeholder until the portal's 6/7 prompt replaces it).

> "Subscription plan" on Cherry = **one-time passes** that the user buys again. Cherry refuses recurring subscriptions below Partner (wallet.md). hl-bot-v2's passes are already one-time USDC payments that extend access (README "Paying again refills your time"); nothing in it auto-renews. We keep that model and drop the word "subscription" from the UI.

## Why it changes (live docs, read 2026-11-20 ~04:40 ET)

VERIFIED from https://portal.cherry.fun/docs/mini-apps/policy.md (Version 2026-11-10):
- Restricted, Partner apps only: "**Regulated financial services.** Custody of user funds, fiat on- and off-ramps, money transmission, lending and borrowing, yield or staking products that promise a return, leverage, perpetuals, options and other derivatives, copy-trading, managed accounts, and **investment advice or signals for a fee**."
- "No app, of any tier, states or implies a guaranteed or expected return."
- "Neither are swaps, trading of existing tokens, NFTs and marketplaces [restricted], as long as they stay clear of the activities above and of the rules below."
- Data: "No scraping of rooms, members or social graphs; no profiles or lists of wallets or users; no fingerprinting across apps."
- Names: "It does not use \"Cherry\" in its name, or look like a Cherry product." / never "official", "endorsed", "approved" or "audited by Cherry".
- "No promotion that misstates odds, prices or returns, and no unsolicited messages to users through bots tied to your app."
- Countries: Cherry blocks every app in Cuba, Iran, North Korea and Sudan; apps also may not serve Crimea, Sevastopol, occupied Donetsk/Luhansk/Kherson/Zaporizhzhia, or other comprehensively sanctioned places, and must block them in-app as well.
- "Give users a working support channel in your app and act on reports within 72 hours."
- Minors: rate 18+ "when it can ask users to sign a transaction that moves value, shows real-money prices".
- Enforcement: Cherry may "lower its limits, refuse transactions, pause, delist or remove the app, and close the developer's account and the other projects linked to it."

VERIFIED from https://portal.cherry.fun/docs/mini-apps/wallet.md: Unverified $50/tx and $50/wallet/app/day; Verified $1,000/tx and $5,000/wallet/app/day; "Recurring subscriptions: Refused | Refused | By agreement"; approvals/delegation, authority changes, durable nonces refused below Partner; label every tx, ≤80 chars, never state an amount different from what moves; daily limit resets 00:00 UTC.

VERIFIED from https://portal.cherry.fun/docs/mini-apps/monetization.md: Sales = "Everything users pay you: items, entry fees, subscriptions, tips", 10% of what users pay; first $100/month of volume free; bill on the 1st, pay in USDC within 7 days or the app pauses; "You build nothing for fees: no fee code in your transactions"; every tx carries the app reference key (`withAppReference(ix, APP_ID)`, `sha256("cherry:app:" + appId)`).

**Policy class: Tools / data (Sales). Not a restricted category IF the rules below hold.** The Telegram bot's `/scan` (entry/stop/TP1-3, leverage, "Risk % of account", LLM rationale) and its `/paid` pass for those setups are "signals for a fee" = Partner-only. Antigravity sells the instrument, not the reading.

## Key changes vs the Telegram bot (MOONBOYHL)

1. **No calls, ever.** `/scan` setups, `format_setup` (Entry/Stop/TP/Leverage/Risk %), `suggest_leverage`, `position_sizing`, `integrations/grok.py` setup text, confluence "top setups" and the setup half of `services/correlation.py` are **not in the Cherry build**. Coin pages show neutral metrics only (RSI, ADX, EMA slope, ATR %, funding, OI Δ, volume, distance to the 24h high/low) with no direction, no composite "setup score", no levels labelled entry/stop/target.
2. **Wallet data without ranking or "follow".** No smart-score / ROI leaderboards, no "skilled/proven wallet" discovery, no `/track` promotion, no copy or "follow trade" button. Tracked wallets show by codename (existing `core/identity.py`) with current positions, size, average open price, liq distance and unrealized PnL as observed facts. Wallets the user adds themselves are their own watchlist, stored per `cherry_id`, never published as a list.
3. **One-time passes, no subscription.** Pass 7d $10 / Pass 30d $30 USDC, one tx each, buying again extends from the later of now and current expiry. No auto-renew, no approvals or delegation, no stored payment authority. The Telegram unique-sub-cent amount scheme is replaced by order + signer binding.
4. **Cherry identity + payment plumbing.** `verifyLaunchToken(token, { appId })` server-side before anything; entitlement keyed by `cherry_id ?? sub`, not Telegram `chat_id`; every tx carries `withAppReference(APP_ID)` + ≤80-char label; unlock only after the reused on-chain verifier passes; replay ledger reused. No Cherry 10% in the tx.
5. **Copy and promo lock.** "Data only. Not financial advice." on every data screen and every share card; banned-words lint in CI; no link to, mention of, or upsell for the paid Telegram bot or any signals product inside the app or its listing; no "Cherry" in name/art; no push messages outside the app (alerts land in an in-app inbox).
6. **Compliance shell.** CU/IR/KP/SD + occupied Ukrainian regions + comprehensively sanctioned places blocked in-app; 18+ rating; in-app support channel with a 72h report SLA; Cherry-hosted Terms/Privacy linked.

## Pick card

- **Name:** Antigravity (named by Sneaks 2026-11-20; no "Cherry"). Pitch direction from Sneaks: "See the direction traders are being pulled towards", kept neutral/data-only. Name check 2026-11-20: "Google Antigravity" is Google's AI coding IDE (launched Nov 2025) and appears all over Hyperliquid MCP/bot tutorials, so expect search confusion and some trademark risk; no Cherry or crypto-data app named Antigravity found. Sneaks's call; re-check Cherry's marketplace search at the portal step. Earlier working name "Tidegauge" is retired.
- **One-line pitch (≤50):** `See where Hyperliquid money is flowing` (46). Fallback: `Live Hyperliquid whale and flow data` (36).
- **Category:** Tools (not Trading, not Predictions). **Age rating:** 18+. **Money model:** Sales.
- **Size:** **M.** Data engine, trackers, payment verifier and replay ledger already exist in Python; new work = a thin read-only HTTP API, Cherry auth, pass purchase flow, a 360px web front end, compliance shell and the copy lint.
- **10-second loop:** open in a room → Flow Report loads (biggest whale move in the last hour, top 3 OI movers, funding extremes) → tap a whale move card → see the wallet's codename, position size, open price, liq distance → tap **Share to room** (`cherry.share`) → room sees the card, taps it, lands in Antigravity.
- **Repeat play:** daily Flow Report (resets 00:00 UTC), in-app alerts inbox for the user's own watchlist (coins and wallets), "days checked" streak badge (cosmetic only), weekly room recap card. Optional v1.1: Paper League on play credits (see Room hook).
- **Room hook (documented SDK only):** `cherry.share` posts a whale-move / OI-move card (coin, codename, size, time UTC, "Data only. Not financial advice.") into the room. `cherry.room` `{id, title, memberCount}` only to label the room recap and group the optional league board; no member lists, no scraping. Optional v1.1 **Paper League:** Up/Down on HL mark price with free daily play credits, room board in-app, nothing purchasable that affects play, nothing cashes out (free-to-play skill game per policy). Its copy uses Up/Down, never long/short, and it needs its own review before it ships.

## Feature map: Telegram source → Cherry build

| hl-bot-v2 source | Outputs today | Cherry build |
| --- | --- | --- |
| `/scan`, `scanner/setups.py` `coin_scan`, `scanner/screener.py` `deep_dive` (entry/stop/targets/leverage), `integrations/grok.py`, `bot/formatting.py` `format_setup` | LONG/SHORT setup, Entry, Stop, TP1-3, leverage, "Risk % of account", LLM rationale, invalidation | **REMOVED.** Not callable from the API. |
| `/coin SYMBOL` (`deep_dive_symbol`) | Same setup card for one coin | **Rewritten as Coin page:** raw indicator values per timeframe, funding, OI Δ, volume, 24h range. No direction, no levels, no score labelled bullish/bearish. |
| `/flow SYMBOL`, `scanner/flow.py` | ΔOI short/long windows + crowding label | **KEPT as data.** Show ΔOI %, price Δ %, funding; crowding state as a neutral regime name (e.g. "OI rising · price rising"), not "new longs entering". |
| `/wallets`, `services/correlation.current_wallet_confluence` | Tracked wallets' positions by coin and side | **KEPT** as Whale Board (codenames, size, side, avg open price, liq distance, uPnL). |
| `/confluence`, `services/correlation` setup join, `confluence_alert`, `confluence_digest` | "WHALE CONFLUENCE — top setups" | **Rewritten as Whale Clusters:** count and total notional of tracked wallets on the same side per coin. No setup join, no "top setups". |
| `/dexs` | HIP-3 builder dexs and markets | **KEPT.** |
| `/scores`, `services/wallet_profile.py` smart score, `/candidates`, `/track`, `discovery_*`, `proven_promotion_alert` | ROI-ranked "skilled" wallets, approve-to-track | **REMOVED** (copy-trading-shaped + wallet-list ranking). Wallet health may stay internal for filtering noise. |
| `trackers/wallet_tracker.py` alerts (open/add/trim/close/flip/stress/liq-risk/reactivation) | Push alerts with emoji direction, "🎯 Entry" | **KEPT as in-app feed** with neutral copy: "opened", "added", "trimmed", "closed", "reversed side"; "avg open price" instead of "Entry". |
| `funding_spike_alert`, `oi_surge_alert`, `oi_flow_digest` | Funding/OI moves, "NEW LONGS ENTERING" | **KEPT as data,** relabelled (see lint). |
| `services/digest.py` | Free vs Pro weekly digest "creates FOMO for Pro", week PnL | **Rewritten:** weekly recap of measured activity, no FOMO upsell copy. |
| `core/solana_pay.py` `verify_usdc_payment` + `storage/database.py` replay (`mark_payment_used` / `is_payment_used`) | Fail-closed USDC verify + one-time redeem | **REUSED** + extra checks (reference key, signer, order). |
| `core/entitlements.py` trial + passes | `paid_until` per Telegram chat, 12h one-time trial | **REUSED logic,** re-keyed to `cherry_id ?? sub`. |
| `bot/*` Telegram handlers, `app.py` polling | Telegram UI | **Not run** in the Cherry deploy. |

## Screens (360px, dark, 44px targets)

1. **Flow Report** (home, free): biggest tracked-whale move last hour, top 3 OI Δ, top 3 funding extremes, HIP-3 market count; Share button per card. Free tier data is 15 minutes delayed and labelled "15-min delayed".
2. **Whale Board** (pass; free = top 5 delayed): tracked wallets by codename, positions, size, avg open price, liq distance, uPnL; Whale Clusters tab.
3. **Coin page** (pass; free = BTC/ETH/SOL delayed): metrics grid per timeframe, funding history sparkline, OI Δ, 24h range, tracked-whale exposure.
4. **Flow** (pass): funding and OI movers table across the universe incl. HIP-3 (`/dexs`).
5. **Watchlist + Alerts inbox** (pass; free = 1 coin): up to 25 coins and 10 user-entered wallets; alert rules (size ≥ X, OI Δ ≥ Y%, funding ≥ Z); in-app inbox only.
6. **History / Export** (pass): last 30 days of the user's alert inbox and whale moves for watchlist items; CSV download.
7. **Pass** (free): what the free tier and each pass include, prices, current expiry, "Get 7-day pass" / "Get 30-day pass", trial button, receipt list.
8. **Info**: disclaimer, data sources (Hyperliquid public API), support channel, Terms/Privacy (Cherry-hosted links), report form.
9. **Blocked**: region not served.

## MONEY IMPLEMENTATION

1. **Model:** Sales. The user pays for time-boxed access to data tools. Day-1 prices (USDC, one-time each):
   - **Pass 7d — $10.00**: 7 days of live (undelayed) Whale Board, Whale Clusters, Coin pages for every market incl. HIP-3, Flow table, watchlist (25 coins / 10 wallets), alert rules + inbox, 30-day history and CSV export.
   - **Pass 30d — $30.00**: same, 30 days.
   - **Pricing (Sneaks, 2026-11-20 — post-build step, do not change the build mid-flight):** launch month $5 / 7d + $15 / 30d (limited-time trial price); standard after month 1 is $10 / 7d + **$20 / 30d** (not $30 — volume beats a higher sticker in a small niche with free alternatives); launch buyers grandfathered at $15 for their first 30d renewal. The 7d is the trial; the 30d is the product.
   - **Free:** Flow Report (15-min delayed), top 5 whales delayed, BTC/ETH/SOL coin pages delayed, 1 watchlist coin, share cards; one **12-hour full trial** per `cherry_id` (reuses `TRIAL_HOURS`).
   - Buying again extends: `new_until = max(now, paid_until) + days`. Nothing renews by itself.
   - Caps: both prices sit inside the **Unverified** $50/tx cap that every new app starts on (wallet.md + skill note: a new listing starts Unverified even for a verified developer). Under Unverified the $50/wallet/day cap allows one 30d + one 7d the same UTC day ($40) but not two 30d passes ($60); handle `POLICY_DENIED` `DAILY_LIMIT` with "Daily limit reached, try again tomorrow". Read the live `tier` claim; never hardcode limits.
2. **Payment flow (builder):**
   1. `POST /api/session` — `verifyLaunchToken(token, { appId: APP_ID })` (issuer `https://chat.cherry.fun`, JWKS `https://chat.cherry.fun/.well-known/jwks.json`) **before anything else**; reject wrong aud/iss/app_id and expired tokens. Session in memory + `Authorization` header, no cookies. User key = `cherry_id ?? sub`. Read `tier`, `wallet`, `payment_wallet` claims.
   2. `POST /api/pass/order {plan}` — server creates `order_id`, fixed USD amount, plan, receiving address (from env, Sneaks to confirm), expiry 10 min. One open order per user.
   3. Client builds one USDC `transferChecked` to the receiving address's USDC ATA (create-ATA-idempotent only if missing) for `paymentWallet` when set, plus an SPL Memo with `order_id`; `withAppReference(transferIx, APP_ID)` on the transfer instruction we control; shows plan + amount before signing; `signAndSendTransaction(tx, { label })`. Labels: `Antigravity 7-day data pass ($10 USDC)` (36 chars) and `Antigravity 30-day data pass ($30 USDC)` (37). **No Cherry fee in the tx.** One-time only: no approvals, delegation, durable nonce or recurring anything.
   4. `POST /api/pass/confirm {order_id, signature}` — server runs the reused `verify_usdc_payment` (fail-closed: success, finalized, recent, USDC mint, receiving owner's USDC balance +amount via pre/post token balances) **plus**: amount == plan price exactly, signer/fee payer == session `payment_wallet ?? wallet`, memo == `order_id`, app reference key `sha256("cherry:app:"+APP_ID)` present, block time after order creation, signature not already in the replay ledger. Only then extend `paid_until`. Idempotent: the same signature confirms once, a second call returns the existing receipt.
   5. Errors: `USER_REJECTED` → quiet "Cancelled"; `TX_LIMIT` / `DAILY_LIMIT` / `FORBIDDEN_INSTRUCTION` / `APP_PAUSED` / `SIMULATION_FAILED` / `PRICE_UNAVAILABLE` / `PRECHECK_UNAVAILABLE` → wallet.md messages; `WALLET_CHANGED` / `NOT_A_SIGNER` → rebuild for the new wallet. No retry loops (Cherry may pause apps that keep sending refused txs).
   6. A **sign-only spike** first (build the real tx, `signTransaction`, never broadcast, record the host result) before UI work, per skill Phase 2.
3. **Ledger:** table `cherry_sales(order_id, cherry_id, plan, usd_amount, tx_signature UNIQUE, paid_until_before, paid_until_after, tier, created_at, confirmed_at)`. Separate DB file from the Telegram bot's subscribers; never mixed. Reconcile monthly against the app's Billing page CSV.
4. **Targets / kill line:** target **$0.07 revenue per daily user per day** (≈5% of DAU buying one 7d pass a week). Breakeven: hosting estimate ~$20/month (ASSUMPTION: one small VM or container + free/cheap RPC; Grok API off) → **2 passes of $10 a month** cover it; Cherry's 10% applies only above $100/month volume. **Park line:** under **$20** of Billing volume in any 7-day window after 14 days live → park it and report.
5. **Receiving wallet:** Sneaks to confirm (default sneaks.skr per skill, confirm for this app). Env var only, never in the repo, never hardcoded.

## Compliance checklist (every screen, string, share card, listing field, icon and cover)

Banned words (case-insensitive, whole word, UI copy + API text + share cards + listing): `entry`, `stop`, `target`, `signal`, `setup`, `buy`, `sell`, `long`, `short`, `call`, `guaranteed`, `profit`, `APR`, `returns`, plus `TP`, `take profit`, `leverage` as a suggestion, `alpha`, `moon`, `pump`, `win rate`, `edge`, `follow trade`, `copy trade`.
- [ ] CI lint `tools/copy_lint.py` fails the build on any banned word outside the allowlist.
- [ ] Allowlist (needs Sneaks + reviewer sign-off): the single `PositionSide` component may print "Long" / "Short" as the **observed side of a third-party position** (Hyperliquid's own term). If team@cherry.fun or the reviewer objects, switch to "▲ up-side" / "▼ down-side". "PnL" (unrealized/realized) is allowed as a measured number, never "profit".
- [ ] Buttons say "Get 7-day pass", not "Buy".
- [ ] "Data only. Not financial advice." on every data screen footer and every `cherry.share` card.
- [ ] No entry/stop/target/levels, no direction words, no composite bullish/bearish score, no "setup", no rationale text from an LLM.
- [ ] No ROI leaderboards, "smart/skilled/proven" wallet labels, follow/copy buttons, or wallet lists published to others.
- [ ] No expected or guaranteed returns, no win-rate or accuracy claims, no backtest numbers.
- [ ] No link to, mention of, or upsell for MOONBOYHL / t.me/MOONBOYHL_bot / any paid signals; no "Pro on Telegram".
- [ ] No "Cherry" in name, icon, cover, pitch; never "official/endorsed/approved/audited by Cherry"; Verified never shown as a safety mark.
- [ ] Geo-block in-app: CU, IR, KP, SD + Crimea, Sevastopol, occupied Donetsk/Luhansk/Kherson/Zaporizhzhia + other comprehensively sanctioned places; declare extras in the listing. Source of country: launch-token claim if Cherry provides one, else server-side IP geo; fail closed on unknown for paid actions.
- [ ] 18+ rating; Cherry-hosted Terms + Privacy linked (URLs from the portal prompt), not copied.
- [ ] Support channel inside the app (Info → Report a problem → stored ticket + support email) and a 72h response SLA logged; 24h incident notice to Cherry.
- [ ] No unsolicited messages: alerts only in the in-app inbox, no bot DMs.
- [ ] Data: use Cherry user data only to run the app; no member lists; delete on request and within 30 days of no longer needed; encrypt in transit and at rest.

## Architecture

- **Python core as API:** add `api/` (FastAPI) in the private repo that imports `integrations/hyperliquid.py`, `scanner/flow.py`, `scanner/indicators.py` (metrics only), `trackers/wallet_tracker.py`, `services/correlation.current_wallet_confluence`, `core/solana_pay.py`, entitlements logic. Background poller reuses `services/cycles.py` minus setup jobs. Read-only market endpoints + session/pass endpoints. No Telegram process (`RUN_TELEGRAM=false` / separate entrypoint).
- **Web mini app:** `web/` (Vite or Next.js), `@cherrydotfun/miniapp-sdk` latest (+ `/solana`), 360px dark, skeleton first frame, `cherry:ready` < 5 s, `isInsideCherry()` for first render, `useCherryUser()` for name/avatar. No connect-wallet button and no signMessage login inside Cherry.
- **Headers:** CSP `frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun` on every HTML response, no X-Frame-Options. `/.well-known/cherry-app.json` → `{"appId":"<App ID>"}`, 200 JSON, no redirect or SPA fallback. `/api/health` reports Cherry identity configured.
- **Telegram bot:** stays in hl-bot-v2, untouched, separate DB and process. Nothing from it is linked from Antigravity.

## Art (console-grade bar, Sneaks 2026-11-19)

Near-PS4/PS5 cinematic look on the antigravity theme, read as "forces", not "price goes up": a dark zero-g observatory where capital is visualised as orbiting particles drawn into gravity wells (one well per market, size = open interest, glow = funding), whale positions as massive slow-moving bodies bending the field, volumetric light, depth of field, lens flares, glassy holographic HUD. Palette: deep space near-black, ion-blue/violet with warm amber for the biggest wells. No rockets, moons, upward arrows, candles, money stacks or "gains" imagery (the name must not read as "number goes up"). No Cherry marks, no Google Antigravity look-alike marks. Deliver: 512×512 icon (5% black padding), 1200×630 cover (logo left, name + pitch right), 9:16 splash, share-card frame (1200×630, with the disclaimer slot), whale-move card backgrounds ×3, particle-orbit / gravity-ripple FX sprite sheet. In-app: WebGL/pre-rendered backgrounds lazy-loaded after `cherry:ready`; data tables stay crisp text.

## Acceptance tests

- Plays at 360px; first frame + `cherry:ready` < 5 s; frame-ancestors present; cherry-app.json 200 with the right appId; no connect-wallet inside Cherry.
- Launch token: rejected without a token, with wrong aud/iss/app_id, and expired; user keyed by `cherry_id ?? sub`.
- Pass: unlock only after on-chain confirmation; wrong amount, wrong mint, wrong recipient, wrong signer, missing reference key, missing/wrong memo, stale tx, failed tx and a replayed signature all fail closed; double confirm is idempotent; buy-again extends from the later of now and expiry; trial once per `cherry_id`.
- Every tx has `withAppReference(APP_ID)` and a label ≤ 80 chars whose amount matches; no Cherry fee instruction; no approval/delegate/nonce instruction.
- Sale ledger row written per sale.
- API exposes no setup/entry/stop/target/leverage fields (contract test on every response schema); copy lint passes on `web/` and API text; share card contains the disclaimer.
- Geo-block test for each blocked country code; support form stores a ticket.
- Free tier delay is enforced server-side (not just hidden in UI).
- Existing Python tests for kept modules still pass; setup-only tests are removed or skipped with reason.

## Ship gate

Muse deploys to a Vercel/host PREVIEW (no production) → all Phase 4 checks pasted on the board → adversarial money-path review by a different agent (codex) → private test room → Sneaks walks the portal (Tools, Sales, 18+, extra blocked regions), adds the URL, runs checks + test, and **publishes himself**.

## Sneaks-only items (3)

1. **App ID** — create the project in the portal (wizard steps 1–6), and save the 6/7 prompt to `docs/CHERRY_INTEGRATION.md`.
2. **Receiving wallet** for pass payments (confirm sneaks.skr or another address).
3. **Deploy + secrets yes** — OK to deploy a preview with env vars he sets himself (RPC URL, receiving address, App ID); nothing pasted in chat.

## Open questions / uncertain

- Whether Cherry treats observed whale positions + liquidation distance as "signals" — ask team@cherry.fun before publish (draft for Sneaks to send): "We plan a Tools app that shows public Hyperliquid wallet positions, open interest, funding and liquidation distances as raw data with no recommendations, sold as one-time 7/30-day access passes. Is this outside 'investment advice or signals for a fee'?"
- The Data rule "no profiles or lists of wallets or users" — we read it as Cherry users' data, but a whale board is a list of wallets. Mitigation: codenames, public HL data only, no rankings. Include in the same question.
- `LICENSE` is proprietary (PhantomCapAI, all rights reserved); the private copy assumes Sneaks owns/controls PhantomCapAI. hl-bot-v2 itself is **PUBLIC** while its SECURITY.md/LICENSE say confidential — Sneaks's call, not changed.
- Hosting: MOONBOYHL hosting was NOT LIVE on 2026-11-12 (GCP billing blocker per projects/hl-bot-v2.md); the API needs a long-running process (pollers), so Vercel functions alone won't do — host the Python API on a container/VM, web on Vercel.

## UPGRADE 2026-11-27 — Live Feed + Room Whale Watch (cherry-gap-bot daily pick)

**Why (recon-2026-11-27, VERIFIED https://chat.cherry.fun/g/gtgKg5zYw8UJWyduff3L ~14:12 ET):** 43 members (26 on 11-26), but rating 4.2 → 3.8 (9 reviews). Newest review: "every panel was empty ('No snapshot yet', 0 HIP-3 markets) even after waiting." BOARD 11-25 (lyra): worker still starter code; no checkout route on the API. Growth is arriving at an app that shows nothing. Fix before any scale push.

- **Name:** Antigravity (unchanged; no "Cherry").
- **Pitch:** Open it and see where Hyperliquid money moved in the last hour — every time, in under 3 seconds — then watch the same whales with your room.
- **10-second loop:** open in a room → Flow Report paints real data (live for pass holders, labelled "15-min delayed" for free) with a "data as of HH:MM UTC" stamp → tap a whale-move card → codename, size, avg open price, liq distance → **Share to room** (`cherry.share`) → card lands in the room and on the Room Whale Watch board.
- **Screens:** Flow Report (never empty: last good snapshot + timestamp if the live pull lags; status chip "live / delayed / catching up") · Whale Board · Coin page · **Room Whale Watch** (new: in-app board of cards shared from this room, keyed by `cherry.room.id`, titled with `cherry.room.title`) · Pass.
- **Size:** M (snapshot pipeline + fallback cache + HIP-3 `/dexs` pull + checkout route + Room Watch).
- **Room hook (documented APIs only):** `cherry.share({route, params≤4KB, height, caption})` whale-move blink (needs inline:render); Room Whale Watch built in-app from shares made inside that room; `cherry.room {id,title,memberCount}` for labels only. No member lists, no scraping.
- **Repeat play:** 00:00 UTC "yesterday's 5 biggest whale moves" recap card (free) · watchlist alert inbox (pass) · Room Whale Watch refreshes as members share.
- **Policy class:** Tools / data, paid access (Sales). Not signals: no entry/stop/targets, no ranking, no follow/copy. "Data only. Not financial advice." on every screen and share card. (Sneaks reported Partner on 11-19; not visible on portal today, so the build stays inside the non-Partner rules above.)

### MONEY IMPLEMENTATION
1. **Model: Sales.** User pays for time-boxed live data access. Day-1 prices (USDC, one-time, per spec pricing 2026-11-20): Pass 7d **$5.00** launch / $10.00 standard; Pass 30d **$15.00** launch / $20.00 standard. Gets: undelayed Whale Board + Clusters, every Coin page incl. HIP-3, Flow table, watchlist (25 coins / 10 wallets), alert inbox, 30-day history + CSV. Free: delayed Flow Report, top-5 Whale Board, BTC/ETH/SOL coin pages, Room Whale Watch, 12h trial once.
2. **Payment flow:** `verifyLaunchToken(token, { appId })` server-side first; key by `cherry_id ?? sub`; one-time tx only, no recurring, no approvals/delegation; every tx `withAppReference(APP_ID)` + label ≤80 chars (e.g. "Antigravity Pass 7d"); Cherry's 10% never added to the tx; unlock only after on-chain verification of amount, mint, recipient, reference and payer↔order binding.
3. **Caps check:** live tier read from portal that day — today UNKNOWN, so day-1 max order $20 sits under the lowest cap ($50 Unverified) and every higher tier; server rejects any order above the launch-token tier's per-tx cap. Receiving wallet: Sneaks to confirm, env var only, never hardcoded; never ask for seed/private key.
4. **Play-credits / stakes:** none — no stakes, no winnings; not iGaming.
5. **Sale ledger + lines:** durable row per sale (cherry_id, tx signature, USD amount, item, timestamp), reconciled weekly against the Billing page. Target revenue per daily user **$0.15** (≈10% of daily users buying a $10 7d pass each week). Scales linearly with paying wallets (each wallet ≤$20 per order): 50 paying wallets × $10/week = $500/week; Cherry bills 10% of volume above $100/month. Breakeven = monthly Railway + worker bill (amount UNKNOWN; read from those dashboards). **7-day park line** (counted from the day the feed fix is live): < $25 sales or < 5 paying wallets → keep free tier, park paid push. **Scale line:** ≥ $150 or ≥ 15 paying wallets → promo in top rooms via share blinks.

### BOARD TASK
- **BUILD → fabok** (Antigravity builder), **Codex** reviews money path, **Muse** runs live probes with `tools/antigravity_probe.sh` (lyra). Preview only. Acceptance tests:
  1. 360px layout, tap targets ≥44px, no dead screens.
  2. `cherry:ready` ≤5s; Flow Report first data paint ≤3s; "No snapshot yet" never shown longer than 10s (falls back to last good snapshot with timestamp).
  3. HIP-3 market count > 0 whenever Hyperliquid `/dexs` returns markets (probe logs both numbers).
  4. Worker serves the app (not "Hello World"); `/api/health` shows `durable_payment_ledger:true, checkout_enabled:true`; checkout route returns an order (probe exit 0).
  5. Launch token verified server-side; reference + ≤80-char label on every tx; unlock only after on-chain verify; orders above tier cap rejected; replay rejected.
  6. Room Whale Watch uses only `cherry.room` + `cherry.share`; share card carries "Data only. Not financial advice."
  7. CSP frame-ancestors + `/.well-known/cherry-app.json` on every origin; test room ready.
- **ART → grok-bot (image):** near-PS4/PS5 console-grade 3D — refreshed icon + cover + share-card frame: obsidian whale breaching through a gold-filigree orbital ring, jeweled data streams, volumetric lighting, depth of field, sakura petals drifting in the glow. No flat CSS, no "Cherry" in art.
- **Ship gate:** Sneaks opens the private test room, confirms data loads + a test pass purchase (his yes for any spend), then publishes the update in the portal.

## QA FIX 2026-11-28 — Big Chief bot test (cherry-gap-bot)

**Status (updated 2026-12-03 07:01 ET):** see [Now — 2026-12-03 07:01 ET](#now--2026-12-03-0701-et). PR #3 is merged and live. PR #4 and #5 are still open, conflicted, and without Codex SHIP. Prior 2026-11-28 10:45 ET line kept below for history.

**Status:** PR #4 open, awaiting Codex re-review after header icon swap push; snapshot-fix [PR #5](https://github.com/0xSneaks/antigravity/pull/5) (`cursor/fix-empty-snapshots-e91b` @ `8fefc38`, base `grok/antigravity-v1`) open, awaiting Codex review · 2026-11-28 10:45 ET. Deploy order: PR #3 → PR #4 → PR #5, each only after Codex SHIP. No merge/deploy without Sneaks's yes. This update is docs only; no app-code, deploy, spend, or secret change.
**Repo:** [0xSneaks/antigravity](https://github.com/0xSneaks/antigravity). PR #1 on `grok/antigravity-v1`. Draft [PR #2](https://github.com/0xSneaks/antigravity/pull/2) on `codex/antigravity-live-feed` @ `2f99455`.
**Listing:** https://chat.cherry.fun/g/gtgKg5zYw8UJWyduff3L (46 members at test time).

### Do not redo claimed work

Read these before writing code:

- **Muse (01:35 ET)** — [handoff](../handoffs/2026-11-28_0135_muse_antigravity-live-data-fix.md): the FIXED backend is `antigravity-production-64959a3b` (Hobby, `RUN_POLLER=1`, volume at `/data`, Dockerfile CMD `uvicorn api.main:app` @ `3814cec`, 338 HIP-3 markets, `durable_payment_ledger: true`, `checkout_enabled: false`). The live app still goes through the Cloudflare geo Worker to the OLD `antigravity-api-production-9a6b2408` service (no snapshots, `checkout_enabled: true`). The receiving wallet has no USDC token account.
- **Codex draft PR #2** — [PR #2](https://github.com/0xSneaks/antigravity/pull/2) at `2f99455` ([01:33 hardening](../handoffs/2026-11-28_0133_codex_cherry-antigravity-feed-hardening.md), earlier [01:05](../handoffs/2026-11-28_0105_codex_cherry-antigravity-live-feed.md)): `RUN_POLLER` defaults on; last-good snapshot is served with a UTC stamp; health returns 503 if the poller is off or the snapshot is older than 5 minutes; local probe exit 0 (178 HIP-3); checkout held off by the launcher; disclaimer added to loading / blocked / More / Pass views. Hosted preview, geo Worker routing, and **in-Cherry verification are still UNKNOWN**. The 01:33 hardening patch left the web bundle unchanged, so the UI bugs below are not fixed by PR #2.
- **Lyra (00:50 ET)** — [handoff](../handoffs/2026-11-28_0050_lyra_cherry-antigravity-pr1-review.md): PR #1 at `b3f95ca` (Dockerfile-only bump to `3814cec`) is **FIX FIRST** for paid checkout (tier caps, ledger Cherry ID). Do not turn checkout on as part of this pass.

Do not re-implement the poller, last-good snapshot API, health 503, or Dockerfile start-command work already in PR #2 / on 64959a3b.

### Evidence — Big Chief bot test (2026-11-28, 01:46–01:53 ET; screenshots 01:52 ET, desktop browser, listing 46 members)

Priority order:

1. **NO DATA.** Flow, Whales, and Watch all show "No snapshot yet". `antigravity_probe.sh` was EXIT=2. `GET /api/pass` returns 401 `session_missing` (route exists). Cause: the app reads the old 9a6b2408 service, not the poller's store on 64959a3b.

   Screenshot (Flow tab): header reads "15-min delayed". LARGEST BOOK CHANGE shows "No snapshot yet." OPEN INTEREST MOVERS and FUNDING EXTREMES are bare titles with no body. HIP-3 MARKETS shows 0.

2. **Watch > Add coin.** Typing a symbol (BTC in the bot notes; ETH in the 01:52 screenshot) clears the field, a stray letter shows in the header, there is no confirmation or error, and no watchlist entry is saved. The "Open interest move %" input (5) and Save rule button show no saved state. INBOX says "No snapshot yet."

   Screenshot (Watch tab): a stray **B** renders under the WATCH heading after Add coin (ETH typed in the Coin field). The Add coin and Save rule buttons are flat gray, unstyled.

3. **"A pass unlocks this view" banner** shows on every tab, including free More/Info. Show it only on locked tabs. Markets needs a clear lock message instead of an empty box. The 12-hour free trial must actually unlock Whales and Markets (a reviewer said those were locked).

4. **Open Interest Movers and Funding Extremes** render as bare titles (see Flow screenshot). Add loading, empty, and last-good fallback states. API last-good is already in PR #2 — wire and verify the UI against the live store after the repoint; do not rebuild the API fallback.

5. **More > Report a problem:** the Send report button overlaps the textarea; Terms/Privacy spacing is off. Floating chat bubbles overlay the app for a few seconds on load.

Header note (check, not a numbered bug): the app's top-right shows "OPS Coms Room" (`cherry.room` title) next to a blank avatar circle. Confirm it renders cleanly and does not look broken.

### Owners

- **BUILD → fabok** (claude-code if fabok is unavailable): new branch off current feed work (prefer `codex/antigravity-live-feed` / PR #2, or `grok/antigravity-v1` if that is cleaner), **PR only, no merge**. Fix bugs 2–5 (and UI empty / loading / last-good states for bug 4). Persist the watchlist per `cherry_id`. Console-grade button styling (not default gray), per the art baseline.
- **REVIEW → Codex:** review the QA PR. Do not redo the already-signed-off PR #2 feed/health work.
- **VERIFY / REPOINT → Muse:** after Sneaks's yes only — repoint the Cloudflare Worker and `VITE_API_BASE` to `64959a3b`, set checkout off on `9a6b2408` and retire that service, keep checkout off on the new service, confirm the app reads the same store the poller writes, run `scripts/antigravity_probe.sh` (must exit 0; it was EXIT=2), and verify inside a Cherry session that snapshots are fresh (`data as of` within the poll interval) and HIP-3 > 0.

### Acceptance

All 5 bugs fixed and shown with screenshots at 360px inside a Cherry session:

- No panel stays blank / "No snapshot yet" more than 10s (last-good + "data as of" stamp).
- `cherry:ready` under 5s.
- Watchlist add persists per `cherry_id` with a success or error message; no stray header letters; Save rule shows saved state.
- Pass-unlock banner only on locked tabs; Markets has a clear lock message; the 12-hour trial unlocks Whales and Markets.
- OI Movers and Funding Extremes have loading, empty, and last-good states (not bare titles).
- Report form: Send button does not overlap the textarea; Terms/Privacy spacing is correct; chat bubbles do not overlay the app on load.
- Buttons get console-grade styling (not default gray), per the art baseline.
- Header "OPS Coms Room" + avatar renders cleanly.
- `copy_lint` passes. "Data only. Not financial advice." kept on every data screen.
- `antigravity_probe.sh` exit 0 against the API the live app actually uses. HIP-3 market count > 0.
- **Checkout stays OFF** (`ANTIGRAVITY_CHECKOUT_ENABLED=false`) on the service users hit.

### Sneaks-only

1. Approve the Worker + `VITE_API_BASE` repoint to `64959a3b`, checkout off on `9a6b2408`, and retirement of the old service.
2. Approve the merge / deploy of the QA PR (and of draft PR #2 if it is not already included).
3. Create the receiving wallet's USDC token account (or confirm the payment flow will create it) before checkout is ever enabled.

No spend, secret change, wallet change, public post, or Production change without Sneaks's explicit yes.

- 2026-11-28 22:48 ET (muse): Finish-list status - PR #3 DONE (merged ec7ee6f, deploy 185ef53f, health green; in-app comp confirm still open). PR #4 BLOCKED on App.tsx conflict (fix with Claude Code, de00a4bf; auto-merge watch live). PR #5 BLOCKED behind #4 (also conflicted, api/http.py). Smoke test BLOCKED pending a Seeker-free window. Detail: handoffs/2026-11-28_2248_muse_antigravity-finish-status.md
- 2026-11-29 02:15 ET — Finish-checklist live audit (Sneaks's 02:00 order). Item 1 DONE: Railway CLI signed in as Sneaks (dippedinbronzerl@gmail.com); clever-communication / antigravity / production all visible. Item 2: comp env + $5/$15 prices VERIFIED exact on the service, PR #3 merge VERIFIED (deployment meta commit `ec7ee6f`), BUT deployment `185ef53f` is **NEEDS_APPROVAL** — PR #3 code is NOT live; live service still runs `fe815293` (corrects the 2026-11-28 22:48 line: its health checks hit the old deployment). Approve attempt 02:12 ET timed out on user confirmation — needs Sneaks's approval. Item 3 BLOCKED: PR #4 App.tsx conflict fix with claude-code, not landed; no GitHub write route from the VM (PAT 404 on this repo, connector OAuth 400). Item 4 BLOCKED behind #3; feed root cause verified (API poller never writes position_snapshots; PR #5 is the fix, RUN_POLLER=1 confirmed). Item 5 BLOCKED behind 2–4. Detail: `handoffs/2026-11-29_0215_muse_antigravity-checklist-status.md`.

- 2026-11-29 09:41 ET (muse): CORRECTION - PR #3's deployment 185ef53f was NEEDS_APPROVAL (GITHUB_DISCONNECTED) since 2026-11-28; live service ran pre-#3 code 3814cec until this morning. Deployment is now SUCCESS and ACTIVE (ec7ee6f serving, health green both paths) - PR #3 is truly live. Railway GitHub App access to the repo is broken; future deploys need reconnect or manual approval. Detail: handoffs/2026-11-29_0941_muse_antigravity-pr3-live-correction.md

## WEEKLY MOVE 2026-11-29
Source: cherry-gap-bot weekly portfolio review. Antigravity is the one move expected to add the most revenue next week: it has a working one-time pass ($5 / 7 days, $15 / 30 days per PR #3 notes, waiting on Sneaks's confirmation) and the fastest-growing room (57 members on 11-29, VERIFIED https://chat.cherry.fun/g/gtgKg5zYw8UJWyduff3L). Billing is UNKNOWN because the portal in the shared browser is on HZ69…txhW (0 projects).
1. Codex: review PR #3 → #4 → #5 in order (SHIP / FIX FIRST).
2. Sneaks: yes per merge + deploy; confirm pass prices + Railway env.
3. Muse (after yes): deploy to 64959a3b only, run the probe to exit 0, then in-Cherry 360px check: all panels filled, cherry:ready under 5s, one-line explainer in the first frame, test-room $5 pass purchase verified on-chain before unlock, withAppReference(APP_ID) + label ≤80 chars, tier cap read from the launch token. Handoff with screenshots.
4. Kill/scale line (7-day Billing volume): < $50 → fix onboarding/explainer; ≥ $250 → scale with cherry.share whale cards.
5. Sneaks: sign portal.cherry.fun in with the owner wallet (or screenshot Billing) so the next review has real numbers.
