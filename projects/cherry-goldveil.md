# cherry-goldveil — Goldveil

Status: BUILD (approved by Sneaks 2026-12-03 — "Just build all of them", referral links, then 2026-12-03 07:18 ET: "Make it like Rick or phanes" and "Read their docs and follow that outline"). Filed by cherry-gap-bot. Claims: none yet.

Name check 2026-12-03: no "Cherry" in the name or tagline. No "Goldveil" in existing Cherry specs or the 2026-11-29 through 2026-12-02 All-apps lists. Web search found no shipping product by that name (UNKNOWN on a live Cherry market `?q=goldveil` check — the market page is JS-rendered and curl returned no result list).

## Docs followed (read 2026-12-03)
Goldveil follows the public Rick and Phanes outlines below. Cite these in the build; do not invent fields or commands they do not document. Policy still wins: facts only, no signals, Cherry's documented APIs only, no scraping of room messages.

- Rick Pricebot (full `/x` card, line order, warnings, scan icons, Refresh / action row, auto-responses): https://docs.rick.bot/features/pricebot
- Rick Telegram commands: https://docs.rick.bot/commands/telegram
- Rick commands overview: https://docs.rick.bot/commands
- Rick DEX charts (`/c`, `/cc`, `/cx`): https://docs.rick.bot/features/charts
- Rick Top Holders (`/h`, `/nh`, `/hs`, `/top`): https://docs.rick.bot/features/top-holders
- Rick ATH leaderboards (`/ga`, `/calls`, `/call`): https://docs.rick.bot/features/leaderboards
- Rick Live Tracking (first scan, `/groupburp`, `/last`, watchlist): https://docs.rick.bot/features/live-tracking
- Rick Flexcards (`/flex`, `/pnl`): https://docs.rick.bot/features/flexcards
- Rick Custom Trade Buttons (`/tb`; includes GMGN, Fomo, Maestro, Trojan, BubbleMaps): https://docs.rick.bot/features/trade-buttons
- Rick Telegram command overview (community, slightly older): https://talk.markets/t/commands-on-telegram/1465
- Phanes docs home: https://docs.phanes.bot/
- Phanes commands (price queries, charts, holders, `/tt`, `/qt` trade buttons): https://docs.phanes.bot/phanes/commands
- Phanes Leaderboard (`/lb`, `/calls`, `/fc`, `/pnl`, `/gpnl`, Just Scanning): https://docs.phanes.bot/phanes/leaderboard
- Phanes product page: https://phanes.bot/

Phanes's commands page documents security / holder rows (Fresh, Top 10, TH, Dev Sold, Dex Paid, LP lock, Bundlers, Snipers, Insiders) but the market-row Example tab is image-based and not fully transcribed. **The scan card follows Rick's documented `/x` line order** (the complete public outline), and includes the Phanes security rows that overlap it. A `MC:` figure is added on the FDV line when circulating market cap is available and differs from FDV (Sneaks asked for MC; Rick's `/x` lead metric is FDV).

## Pitch
Paste a Solana mint and get a Rick/Phanes-style scan card in under two seconds — dense, monospace, emoji-marked facts — then share it to the room like a bot reply and track who called it first.

## Loop in 10 seconds
Open → first screen is a single CA input (paste or autodetect the clipboard) plus a recent-scans list → card renders in under 2s, Rick `/x` field order, monospace lines with emoji markers → tap Share to room (the room sees the same card via `cherry.share` inline, like a bot reply), Bubble map, Chart, Refresh, or a disclosed Trade button → check "Called in this room" for who scanned or shared that CA first and the % change since that call.

## The scan card (Rick `/x` order)
Render as compact monospace lines with emoji markers, inside the Goldveil chrome, readable at 360px. Unknown fields are omitted or marked unknown — never invented. Title status emoji is factual only (e.g. 🆕 if age < 15 minutes, 🚀 if at ATH); do **not** use Rick's 🟢 "passed safety checks" or 🔴 "honeypot" title icons, which read as a score.

1. Headline — name, `[FDV/24h change]`, ticker (Rick: `🟡 dogwifhat [2.3M/12%] $WIF`).
2. Chain / DEX — `🌐 Solana @ <DEX>` plus trending rank only if a public source provides it.
3. `💰 USD:` price.
4. `💎 FDV:` current `⇨` ATH FDV and how long ago; `· MC:` circulating market cap when available and different.
5. `💦 Liq:` USD liquidity and ratio; `🔥` burned or `🔒` locked % when known. On Solana, a 🔥 is reported locked/burned liquidity and does not prove a full burn (Rick).
6. `📊 Vol:` 24h volume `⋅ Age:` token/pair age.
7. `📉` / `📈 1H:` 1h volume `⋅` 1h change (buys/sells counts when the API provides them).
8. Warning rows, facts only, when they apply (Rick warnings + Phanes LP / authority rows): `🖨️ Mint authority on` or mint revoked; `🚨 Freeze authority on` or freeze revoked; very low liquidity; LP burned/locked already shown on the Liq line. Flags such as `top10 > 30%` are factual warnings, not a buy/sell call.
9. `👥 TH:` top 5 holder percentages, then `[top 10 total %]` (Phanes: Top 10 % and TH top 5, pools excluded when the data allows).
10. `🤝` holder count; average wallet age if available.
11. Bundle / sniper / dev line on young Solana tokens (Rick: `📦` bundler `👻` insider `🎯` sniper `🧑‍💻` dev, typically ≤3 days; Phanes extended security, often <14 days): percentages or counts still holding, labeled as facts. Omit the line when the data is not available.
12. `🌱 Fresh 1D: · 7D:` wallet-activity percentages when available (Rick and Phanes).
13. `🔗` socials when known (Rick `🧰 More` / Phanes `/soc`).
14. The CA in full, with a Copy control.
15. Footer first-caller line (Rick `🏆 user @ FDV 👀 scans`; Phanes `/fc`): who first scanned or shared this mint **in this Cherry room**, FDV or MC at that call, factual % change since, and how many Goldveil scans of it in this room.

Launchpad / still-on-curve tokens may use Rick's shorter launchpad layout (bonding progress, no USD/Liq row) when the data supports it. v1 is Solana only.

### Sample layout
```
🟡 ExampleToken [2.3M/+12%] $EXAM
🌐 Solana @ Raydium
💰 USD: 0.002345
💎 FDV: 2.3M ⇨ 5.6M [2h] · MC: 2.1M
💦 Liq: 234K [x20] 🔥
📊 Vol 24H: 1.2M ⋅ Age: 5h
📈 1H: 45.7K ⋅ +4.6%
🖨️ Mint: revoked · Freeze: revoked
👥 TH: 4.2⋅3.1⋅2.0⋅1.5⋅1.2 [42%]
🤝 Holders: 12.3K
┕ 📦 4% 🎯 1% 🧑‍💻 2.3%
🌱 Fresh 1D: 16% ⋅ 7D: 36%
🔗 X · TG · Site
CA: 7xKXpq…abcde  📋
🏆 alice @ 1.2M  +91%  👀 42
```

## Buttons under the card (Phanes query row + Rick action / `/tb` row)
In this order, always disclosed where they are referrals:

1. **Share to room** — `cherry.share({route:"/scan", params:{mint, day}, caption})` result blink with `inline:render`. The room must see the **same compact card**, like a Rick/Phanes bot reply. This is how the card enters the chat: Cherry has no documented API for a bot to read room messages or auto-reply.
2. **Bubble map** — Rick `🫧` / `/bm` / `/tb BM`. Opens the paid deep scan (bubble map + cluster / bundle analysis). Locked state shows the $0.99 / day-pass prompt; never a blank map.
3. **Chart** — Rick `/c`, Phanes `/c`. In-app or a DexScreener (or equivalent public) chart for this mint. Default timeframe from pair age when possible (Rick).
4. **Refresh** — Rick Refresh: re-run the scan with latest data, same card, under 2s. Do not rewrite who first called it.
5. **Trade on GMGN**, **Trade on Fomo**, **Trade on Maestro**, **Trade on Trojan** — Rick `/tb` trade-platform buttons (codes `GMG`, `FMO`, `MAE`, `TRO`) and Phanes `/qt` Quick Task buttons (up to 6 providers). Each is disclosed as a referral link. Outbound only; Goldveil never places a trade.
6. **Just scanning** — Phanes: if the user is only looking, they can mark this scan as not a room call (only they can tap it; Phanes expires this after 2 minutes — use the same window). After expiry, the first scan/share in this room still stands as the call.

## Screens
Paste (home: single CA field, clipboard autodetect, recent-scans list) · Scan card · Bubble map (paid deep) · Chart · Holders (Rick `/h` / Phanes `/th`, from the 👥 row) · Called in this room (Phanes `/calls` + `/fc`) · Room board (first-caller leaderboard) · Pass / Shop · History · How it works / Support / Report.

Size: M (fast facts card + optional bubble map + payments + room call list; no in-app trading, no netcode).

## Room hook (documented APIs only)
- `cherry.room` `{id, title, memberCount}` keys an in-app **"Called in this room"** list: who first scanned or shared which CA in this room (from Goldveil sessions only), the FDV or MC at that call, and the factual % change (and ATH since the call, when available) since that first call. This is a Rick-style first-scanner footer plus a Phanes `/fc` + `/calls` list. **No scraping of room messages or members.** Only users who opened this app in that room and ran a scan or share are counted. A "Just scanning" tap (within 2 minutes, by that user) keeps that scan off the call list.
- `cherry.share` is the only way the card is posted into the Cherry room, and it must render the same card inline (`inline:render`).
- `navigate.userProfile` from first-caller names and room-list rows when the user is a known Cherry user.
- **Cherry limitation (do not work around it):** there is no documented Cherry API for a bot to read room messages, listen for pasted CAs or cashtags, or auto-reply in the room the way Rick's auto-responses (https://docs.rick.bot/features/pricebot) and Phanes "monitors all messages in chat" (https://docs.phanes.bot/phanes/commands) do. If Cherry later documents a room-bot or message hook, upgrade to auto-replying to pasted CAs with this same card. Until then, users scan in Goldveil and Share to room.

## Repeat play
Free basic cards throughout the day (server-side rate limit to protect API budget; show a clear wait/error, never fail silently). Recent-scans list and Refresh keep the loop tight. $0.99 deep scan unlocks the bubble map + cluster / bundle analysis for that mint for the paying user for the UTC day. $2.99 UTC-day pass unlocks unlimited deep scans for that user until 00:00 UTC. The Called list and share blinks bring the room back. No daily "must scan" streak that implies a trading edge.

## Command and button map
In-app actions, not slash commands in the Cherry room (we cannot receive `/x` from room chat). Same jobs, same names on buttons and screens.

| Rick / Phanes | Goldveil |
| --- | --- |
| Paste CA, `/x` (Rick), Phanes price query | CA input → full card in <2s. **1:1** |
| Clipboard / reply-to-CA | Autodetect clipboard on the Paste screen. **1:1** as far as the web view allows |
| `/z` compact (Rick), Phanes trim-with-`.` | Not a separate default; keep the `/x` card compact enough for 360px. Optional later |
| `/c`, `/cc` (Rick, Phanes) | Chart button. **1:1** for an on-chain Solana chart; no stocks / FX / Polymarket / tweet-timestamp charts |
| 🫧 `/bm`, `/tb BM` (Rick) | Bubble map button (paid deep). **1:1** as a feature; payment is ours |
| Refresh (Rick) | Refresh button. **1:1** |
| `/tb` / `/qt` trade buttons | Four disclosed referral Trade buttons (GMGN, Fomo, Maestro, Trojan). **1:1** for those four platforms |
| `/h`, `/th` top holders | 👥 row + Holders screen. **1:1** for a top-holder list |
| `/hs`, `/nh`, `/tw`, `/thm` | Covered in the card's TH / Fresh / bundle lines and the paid bubble / cluster map. Full notable-holders or emoji `/thm` map is optional on the Holders / Bubble screens if the data is there |
| `/top` (Rick) / `/tt` (Phanes, top traders) | Optional Holders/traders list of realized PnL as **facts**, no call to copy them. Skip if the data source is weak |
| `/soc` | Socials on the card. **1:1** when links exist |
| `/last`, Rick `/watchlist` | Recent-scans list on the first screen, plus History. **1:1** inside the app |
| First scan footer, `/fc` | Card footer + Called list. **1:1** for in-app first caller |
| `/calls`, Rick `/ga` first-scan ATH board | Called in this room, with % change and ATH since the call (facts). **Mapped**, without Phanes points or hit-rate |
| `/lb`, `/lb me`, `/stats` | Room board of first callers and factual % / ATH since each call, plus a personal row. **Partial** — see cannot-do |
| Just Scanning (Phanes) | Just scanning button, 2-minute window. **1:1** |
| `/pnl` / `/flex` share image | Share to room is the compact **card**, not a styled "you called a winner" poster. A later factual since-call card is optional if it states only % change and is not a flex of skill |
| `/gpnl`, `/rank`, `/elb`, `/dapp` | Out of v1 (group-vs-every-Phanes-group rank and Excel export need their network, which we do not have) |
| Auto-reply to CAs / cashtags in chat | **Cannot** on Cherry today — no documented message-read or auto-reply API. Card goes out via `cherry.share`. Upgrade if Cherry documents a hook |
| Rick `/tt` (trending tweets), `/xt`, heatmaps, `/a` CoinGecko majors, `/dev` full deployer dossier, news, `/thesis`, languages, boosts | Out of v1. Not required for the Rick/Phanes **core** scan + call loop |

## Policy class
Facts-only research tool, free basic card with paid deep analysis. **Not iGaming** (nothing paid can be won back or cashed out). **Not a paid-signals product** (Partner-only): no buy/sell calls, no composite score that predicts returns, no "safe / ape / avoid" rating, no guaranteed or expected-return language, no alerts that are trade recommendations. Do **not** implement Phanes's points, hit-rate (≥2x), or "average/median return" caller score (https://docs.phanes.bot/phanes/leaderboard) — those rank people as predictors. Show only factual % change and ATH since the first call. Individual on-chain facts (e.g. "mint authority still active", "top 10 hold 42%") are shown as facts, with unknown marked unknown. Referral buttons are outbound links, disclosed as referrals; they are not advice to trade. Never present Verified as a safety mark. No "Cherry" in name, pitch, titles, icon or cover text. Block CU, IR, KP, SD + sanctioned regions in-app. Support channel; act on reports within 72h.

## Data sources
Public on-chain / public APIs only. The build agent chooses among public Helius, Birdeye, and Dexscreener endpoints (or equivalent public Solana APIs). **API keys live in server env only, never in client code, never in git.** Name the env vars the builder actually uses (examples: `HELIUS_API_KEY`, `BIRDEYE_API_KEY`) and keep them off the client bundle. If a source is down, show a clear "data unavailable" state — never a dead screen, never fabricated numbers. v1 is Solana mints only (Rick and Phanes also cover other chains; that is out of scope here).

## MONEY IMPLEMENTATION
1. Model: **Sales** (Cherry bills 10% of what users pay in the app). Day-1 one-time prices (USD):
   - Basic scan card — free (rate-limited server-side).
   - Deep Scan — $0.99 — bubble map + cluster / bundle analysis for that mint, for that user, for the UTC day (refresh allowed).
   - Day Pass — $2.99 — unlimited deep scans for that user for the UTC day. A day pass covers deep scans; buying both in one day is allowed but not required (no refund if a deep scan was already purchased that day).
   Max one wallet can spend day 1 = $3.98 (one Deep Scan + one Day Pass), under every tier cap incl. Unverified $50/day. Reject a second Day Pass for the same user in the same UTC day.
2. Payment flow (builder): verify launch token server-side first (`verifyLaunchToken` + `appId`; key = `cherry_id ?? sub`). One-time payments only, no recurring subscriptions. Every tx carries `withAppReference(APP_ID)` and a label <=80 chars (e.g. `Goldveil: Deep Scan`, `Goldveil: Day Pass`). Never bake Cherry's 10% into the tx. Unlock the deep scan or day pass only AFTER the tx is verified on-chain; reject replays (same signature) idempotently. Sign-only spike first (build the real tx, `wallet.signTransaction`, never broadcast, record the host's result code) before any production payment UI. If a day pass is already active for that user and UTC day, do not prompt for a $0.99 deep scan.
3. Caps: read the live tier from the launch-token tier claim each session; never hardcode. Live tier today: UNKNOWN from portal (shared browser shows a non-owner wallet, 0 projects). Verified = $1,000/tx, $5,000/wallet/day. Reject any order above the live tier's per-tx / per-wallet-day cap. Receiving wallet (approved by Sneaks 2026-12-03): set `RECEIVING_WALLET=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` in server env/config only (public address; never hardcode in client code; never commit secrets or keys). Never ask for a seed/private key.
4. No real-money stakes, no in-app swap or order execution. Not iGaming. Value (a free basic scan card) shows before any payment prompt.
5. Sale ledger: `cherry_id`, tx signature, USD amount, item, timestamp — reconcile weekly against the Billing page. Target $0.10 revenue per daily user; breakeven ≈ $30/month (hosting + data-API estimate). 7-day park line: under $20 revenue or under 40 users in the first 7 days → PARK. Scale line: $100 or 150 users in 7 days. Scale path: more paying wallets via room share blinks and the Called list; day-pass conversion from repeat scanners. Per-wallet caps don't limit total revenue.

## Referrals (outbound only; not Cherry Sales)
These four Trade buttons sit on the scan card, next to each other, after Share / Bubble map / Chart / Refresh. Each is disclosed in the UI as a referral link. Tapping one opens the URL; Goldveil never places a trade. **Referral revenue accrues to whatever account owns that referral link, not to `RECEIVING_WALLET` and not through Cherry's 10% Sales bill.** Keep the URLs in server env and return them to the client; do not scatter a second copy in frontend source if the env is the source of truth.

- `GMGN_REF_URL=https://gmgn.ai/r/heysneaks` — button label **Trade on GMGN**, disclosed as a referral link.
- `FOMO_REF_URL=https://fomo.family/r/heysneaks` — button label **Trade on Fomo**, disclosed as a referral link. Companion copy from Sneaks, allowed as written: "Trade with me on fomo and get 10% off fees!" Mention the 10% fee discount **only as Fomo's own offer**, not as a Goldveil or Cherry promotion, and label it that way.
- `MAESTRO_REF_URL=https://t.me/maestro?start=r-sniftheprofits` — button label **Trade on Maestro**, disclosed as a referral link (opens the Maestro Telegram trading bot).
- `TROJAN_REF_URL=https://t.me/solana_trojanbot?start=r-callmedev0300` — button label **Trade on Trojan**, disclosed as a referral link (opens the Trojan Telegram trading bot).

## What's out of scope
In-app trading, swaps, or order execution. Paid signals, return predictions, Phanes points / hit-rate scores, or a safety / ape score. Scraping Cherry room messages or members, or pretending to auto-reply in the room. Hardcoding API keys, referral URLs as a second source of truth, or the receiving wallet in client code. Multi-chain, stocks, FX, prediction-market charts, tweet unwrapping, heatmaps, news, Excel export, and global clan ranks against Rick/Phanes's own networks. Production deploy, publish, spend, or signatures without Sneaks's yes.

## Art (quality bar)
Near-PS4/PS5 console-grade **frame and chrome** around a fast, readable card: cinematic lighting, ornate gold filigree, sakura, jeweled colors — never flat CSS. The card itself stays dense and legible (monospace lines, high contrast, 360px), not a slow 3D wall of text. Icon + cover (no "Cherry" text on either).

## BOARD TASK
- BUILD → fabok (Codex reviews the money path). Acceptance tests: 360px with ≥44px touch targets; `cherry:ready` ≤5s; **the scan card renders in under 2s on 360px** (or a clear loading / invalid-mint state, no dead screen); first screen is a single CA input plus recent scans, with clipboard autodetect; first HTML frame explains the app in one line; free basic card works before any payment prompt; card field order matches the Rick `/x` outline above; **share blink renders the same card inline** (`inline:render`); Called list keyed by `cherry.room` with first caller + factual % change, no message/member scraping; Just scanning works for 2 minutes; launch token verified server-side; `withAppReference` + ≤80-char label on every tx; unlock only after on-chain verify; replay + over-cap + second same-day Day Pass rejected; tier read from token, not hardcoded; facts only (no buy/sell calls, no predictive score, no guaranteed-return language, no points/hit-rate rank); all four referral buttons (GMGN, Fomo, Maestro, Trojan) disclosed as referral links; API keys and `RECEIVING_WALLET` server-env only; CSP `frame-ancestors` + `/.well-known/cherry-app.json`; region blocks; private test room ready; preview only, no Production.
- ART → grok-bot: icon + cover + the ornate frame/chrome around a sample monospace card, at the quality bar above.
- Muse: first finish and log your current task on the board (DONE, or BLOCKED with a reason) before starting this; then run live checks on the preview in the private test room (include the <2s card and inline share blink).
- Ship gate: Sneaks walks the portal, accepts the agreements with his wallet and publishes. No deploy to production, no publish, spend or signature without his yes.
- Sneaks only: (1) create or approve repo `0xSneaks/cherry-goldveil`, (2) set server env (`RECEIVING_WALLET`, `GMGN_REF_URL`, `FOMO_REF_URL`, `MAESTRO_REF_URL`, `TROJAN_REF_URL`, provider API keys), (3) walk the portal and publish when preview checks pass.
