# Portal checklist — the 10 listings (updated 2026-11-28)

Ship gate is Sneaks publishes. ONE listing exists in the portal today
(BTC = **15Pits**); the other nine are still `TODO_*` placeholders — do
not invent an appId or origin, a placeholder is the honest state.

**Standing orders:** PAPER TRADE ONLY — both SOL flags stay OFF on every
environment until Sneaks lifts it. PUBLISH GATE — no publish until the
Coinbase feed is live and a live window is proven (strike + settle from
stored Coinbase prints). The Cherry Partner question (real-money
prediction games for non-Partners) is UNRESOLVED and blocks publishing
the SOL mode.

## The 10 listings

| # | Listing | App name | Portal appId | Origin | v1 markets |
| --- | --- | --- | --- | --- | --- |
| 1 | `hub` | Up or Down | `TODO_APP_ID_HUB` | `TODO_ORIGIN_HUB` | All 9 pairs + Crypto Leader card |
| 2 | `BTC` | **15Pits** | `264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd` ✅ real | `TODO_ORIGIN_BTC` (Vercel preview live, see DEPLOY-PLAN.md) | BTC 15m / 1h |
| 3 | `ETH` | ETH Up or Down | `TODO_APP_ID_ETH` | `TODO_ORIGIN_ETH` | ETH 15m / 1h |
| 4 | `SOL` | SOL Up or Down | `TODO_APP_ID_SOL` | `TODO_ORIGIN_SOL` | SOL 15m / 1h |
| 5 | `ZEC` | ZEC Up or Down | `TODO_APP_ID_ZEC` | `TODO_ORIGIN_ZEC` | ZEC 15m / 1h |
| 6 | `XRP` | XRP Up or Down | `TODO_APP_ID_XRP` | `TODO_ORIGIN_XRP` | XRP 15m / 1h |
| 7 | `NEAR` | NEAR Up or Down | `TODO_APP_ID_NEAR` | `TODO_ORIGIN_NEAR` | NEAR 15m / 1h |
| 8 | `HYPE` | HYPE Up or Down | `TODO_APP_ID_HYPE` | `TODO_ORIGIN_HYPE` | HYPE 15m / 1h |
| 9 | `DOGE` | DOGE Up or Down | `TODO_APP_ID_DOGE` | `TODO_ORIGIN_DOGE` | DOGE 15m / 1h |
| 10 | `BNB` | BNB Up or Down | `TODO_APP_ID_BNB` | `TODO_ORIGIN_BNB` | BNB 15m / 1h |

BTC portal project: `app_279524d284dd`. BTC branding: name **15Pits** ·
"15-minute BTC windows on Cherry" · "One window. Fifteen minutes. Stay
in the room." · "Not financial advice." NEVER "Powered by Kalshi" — the
app prices from Coinbase Exchange and settles its own pool.

No "Cherry" in any app name, icon lettering, or cover type.

## What Sneaks does per listing (portal wizard, 9 remaining)

1. Open the listing wizard (`portal.cherry.fun/dashboard/launch`).
2. App: name + one-line pitch + category **Games** + icon + cover.
   (Icon/cover art is grok-bot's lane — see "ART still missing" below.)
3. Who runs it: individual, legal name, country, email + Telegram.
4. Where it runs: chains (Solana), countries not served, age rating **18+**.
5. Money: the SOL parimutuel pool (built, flag-gated — see
   docs/SOL-STAKES.md) + cosmetics sales. Play credits are never sold or
   cashed out.
6. Terms: Cherry's standard Terms + Privacy Policy, and the Developer
   Agreement for this app, accepted with his wallet.
7. Copy the listing's **appId** from the portal.

## What to paste where (after the portal gives an appId)

| Portal value | Paste it here |
| --- | --- |
| Listing appId | `src/config/listings.json` — replace that listing's `TODO_APP_ID_*` |
| Listing appId (server) | `CHERRY_APP_ID` env on that listing's server deployment (one value per listing — each listing verifies tokens for ITS appId only) |
| Listing origin (hosting URL) | `src/config/listings.json` — replace that listing's `TODO_ORIGIN_*` |
| Domain proof | served automatically: every build writes `dist/.well-known/cherry-app.json` for its listing (see `scripts/gen-domain-proof.mjs` to preview it; `scripts/build-listing.mjs <id>` to build + verify one listing) |

After pasting: rebuild that listing, confirm
`dist/.well-known/cherry-app.json` carries the real appId, open the
listing's private test room (see DEPLOY-PLAN.md), then publish — subject
to the publish gate above.

## Blocked on Sneaks (not build work)

- **Portal appIds + origins** — 9 remaining listings, per the table.
- **Partner answer from Cherry** — real-money prediction games for a
  non-Partner listing; blocks SOL-mode publish only.
- **Payout-signer custody** — host secret vs KMS vs Squads (treasury
  `sneaks.skr` is receive-only and never signs). Needed before any payout
  can execute; see FINISH-PACKET.
- **ART (grok-bot's lane)** — still missing: 10 icons (512×512), 10
  covers (1200×630), one 9:16 hub splash, and the pair-screen chrome kit.
  The inline SVG glyphs in `src/ui/icons.ts` are placeholders, not the
  console-grade art.

## No longer blockers (v1 text, fixed)

- ~~`VITE_PYTH_API_KEY`~~ — **gone.** Prices are Coinbase Exchange
  (keyless public API) on both client and server; no price key exists or
  is needed anywhere.
- ~~"No SOL code in v1"~~ — the SOL pool is built and deployed behind
  flags (Railway API + Postgres). It stays OFF under the paper-only
  standing order, which is a policy gate, not missing code.

## Do not publish if…

- the Partner question is still open (SOL mode) — ask team@cherry.fun.
- the Coinbase live-window proof has not run (publish gate).
- either SOL flag would be ON without Sneaks lifting paper-only himself.
