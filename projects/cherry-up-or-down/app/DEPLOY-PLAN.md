# Deploy plan — current state (rewritten 2026-11-28)

This replaces the v1 "prepare only" plan. The SOL build EXISTS and is
deployed behind flags; what has NOT happened is any publish or any
real-money enablement. Read the gates below before touching anything.

## Standing orders that govern every deploy

- **PAPER TRADE ONLY (Sneaks, 2026-11-28):** both SOL flags stay OFF on
  every environment (`UOD_SOL_ENABLED` server-side, `VITE_SOL_ENABLED`
  client-side) until Sneaks lifts it himself. Deploys ship the inert build.
- **PUBLISH GATE (Sneaks, 2026-11-28):** no portal publish and no
  "finished" claim until the Coinbase feed is live AND a live window has
  been proven end-to-end (strike + settle both from stored Coinbase
  prints).
- **Partner blocker:** whether Cherry allows real-money prediction games
  for a non-Partner listing is UNRESOLVED (asked of Cherry; awaiting the
  answer). It blocks portal publish of the SOL mode, not the preview.
- **Ship gate:** Sneaks publishes from the portal. No deploy, publish, or
  spend without his explicit yes.

## What is live today (S1 preview, verified 2026-11-28)

| Piece | Where | State |
| --- | --- | --- |
| Frontend (BTC listing build, mock/demo mode) | Vercel preview: `https://15pits-jy487wduf-phantomcapais-projects.vercel.app` | Preview target verified; `/.well-known/cherry-app.json` serves the real BTC appId; frame-ancestors CSP in place. Note: Vercel auto-promoted the project's first CLI deployment to Production — same inert mock build, nothing user-facing changed. |
| SOL API + worker | Railway: `https://15pits-api-production.up.railway.app` (project `15pits`) + managed Postgres | Running with SOL flags OFF (verified at runtime). `GET /api/health` answers 200 even with stakes off. |
| BTC portal listing | Cherry portal, appId `264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd`, project `app_279524d284dd` | Created; NOT published (publish gate + Partner blocker). |

## Architecture

- **Frontend:** static Vite build per listing on Vercel. Ten listings, ten
  origins, one codebase. Build one with `node scripts/build-listing.mjs
  <listing>` (sets `VITE_LISTING`, verifies the domain-proof file carries
  that listing's appId). A pair build opens on its pair screen; the hub
  build opens the Coins list.
- **SOL service:** one Node service (`server/sol/`, `npm run sol:server`)
  on Railway with managed Postgres. Serves intents/confirm/rounds/history,
  runs the sampler + settler + reconciliation sweep in the same process.
  Per-listing audience: `CHERRY_APP_ID` env per deployment.
- **Prices — Coinbase Exchange is the settlement source of truth.**
  Keyless public API; the server samples BTC-USD (and the other open
  pairs, plus SOL-USD for stake valuation) and STORES the prints; strike
  and settle both read the stored print for their exact second. No print
  at the instant → the round voids with full refunds. A bid/ask spread
  gate (default 50 bps) replaces the old Pyth confidence gate. The client
  display feed polls the same Coinbase tickers; with no live feed it shows
  an honest MOCK label. **There is no Pyth key anywhere and none is
  needed.** (Pyth/Hermes survives only as a legacy server price-source
  implementation behind the same interface; it is not the default and not
  wired to the client.)
- **Treasury:** `sneaks.skr` (`FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp`)
  is RECEIVE-ONLY — it never signs. Payout-signer custody is an OPEN
  decision (host secret / KMS / Squads — see FINISH-PACKET); no signer is
  configured anywhere yet.
- **Tier clamp:** while the listing tier is Unverified, stakes are also
  clamped in USD at the live SOL/USD print — $50/tx and $50/wallet/day
  (`UOD_TIER_USD_TX_CAP` / `UOD_TIER_USD_DAILY_CAP`, defaults 50/50, 0
  disables) — on top of the SOL caps, which remain the outer bound.

## CSP (production)

`vercel.json` serves: `default-src 'self'`, `script-src 'self'`,
`style-src 'self' https://fonts.googleapis.com`, `font-src 'self'
https://fonts.gstatic.com`, `img-src 'self' data:`, `connect-src 'self'
https://api.exchange.coinbase.com`, `frame-ancestors 'self'
https://chat.cherry.fun https://cherry.fun https://*.cherry.fun`.
If the host is not Vercel, translate the same values to its header config.

## Pre-publish checklist (per listing)

1. Deploy the listing build to its origin (Sneaks's yes first).
2. Confirm `/.well-known/cherry-app.json` carries the real appId (200).
3. Open the listing's private test room in the portal; launch the app.
   - `cherry:ready` fires; first paint < 5 s at 360 px.
   - Forged/expired launch token is rejected server-side.
   - Demo mode: daily claim grants 200 cr once per UTC day (2,000 cap);
     a ticket places, settles after the 5-minute confirm, pays on a win.
   - Feed flag is honest: LIVE only when Coinbase answers; MOCK otherwise.
   - Pair screen: countdown pill always visible; ENDGAME zoom in the last
     3 min is transform-only (stake/Up/Down never move); TARGET divider
     labeled on the chart; past-results pill; LIVE/15M/1H live, 5M
     disabled "soon".
4. SOL mode stays OFF in the room until the publish gate clears (Coinbase
   live-window proof) AND the Partner question is answered AND Sneaks
   lifts paper-only. Then, in order: signer custody decided → pool config
   pasted (cap 10 SOL/window, max bet ~0.5 SOL, fee 500 bps, tie refund)
   → flags on for ONE listing (BTC) → watch the first live windows.

## What is NOT in this plan

- No publish, no flag flip, no spend without Sneaks.
- No cosmetics checkout (stubbed; no receiving wallet confirmed).
- The other 9 listings have no portal appIds or origins yet — see
  PORTAL-CHECKLIST.md. Placeholders stay placeholders; never invent one.
