# 15Pits / Up or Down — SOL pay-to-play, BUILT ON BRANCH, NOT DEPLOYED (grok, 2026-11-28 03:30 ET)

**Asked by:** Sneaks, 2026-11-28 ("make it pay to play please and get this going").
**Repo/branch:** `0xSneaks/ai-coms` · `grok/up-or-down-sol-paytoplay` · path `projects/cherry-up-or-down/app/`
**Flag:** OFF by default (`UOD_SOL_ENABLED`, `VITE_SOL_ENABLED`). Demo (play-credits) stays the default mode.
**Hard limits kept:** no deploy, publish, merge, spend, transaction, signing, key generation, or mainnet call. Devnet not touched either (no portal appId yet).

## Brand (BTC listing)
**15Pits** (UI one word; "15 Pits" in prose) · codename `fifteen-pits` · subtitle *15-minute BTC windows on Cherry* ·
tagline *One window. Fifteen minutes. Stay in the room.* · disclosure *Not financial advice.*
"Powered by Kalshi" deliberately NOT added — TODO in `listings.json` + `main.ts`: needs Sneaks to confirm a real Kalshi
integration/permission (prices are Pyth; the pool is ours).
Flag: the subtitle contains "on Cherry"; the family spec bans "Cherry" in app **names** (name is clean, selftest enforces it) — subtitle is Sneaks's call.

## Pairs (verified, not guessed)
Kalshi public API, 2026-11-28 03:21 ET: `GET /trade-api/v2/series?category=Crypto` → 14 `fifteen_min` series; `GET /markets?series_ticker=…&status=open`
→ open 15-min up/down markets for **BTC, ETH, SOL, XRP, DOGE, BNB, HYPE, ZEC, NEAR** (e.g. `KXBTC15M-26NOV280330-30`
"BTC price up in next 15 mins?"). `KXADA15M`, `KXBCH15M`, `KXTON15M` exist but had **no open markets** (dormant) → not listed
(Pyth feeds exist for all three if they return). `KXCRYPTOLEAD15M` (Coin Race) = the hub's Crypto Leader card.
All 9 Pyth feed IDs in `pairs.ts` re-verified against Hermes `/v2/price_feeds` (Crypto.X/USD). The 9-pair set already matched — no pair changes.

## How Cherry Royale takes payment (reused)
`0xSneaks/cherry-royale` @ `claude/cherry-royale-slots-mvp-qugokt` — **remote HEAD is `99da616c`, not `0f004bba`** as briefed.
Intent (server quotes SOL/USD, finalized blockhash, builds exact legacy tx: 1 System transfer + per-intent reference + 1 memo) →
client `wallet.signAndSendTransaction(base64)` → confirm (`getSignatureStatuses` + `getTransaction jsonParsed`, strict shape,
signature UNIQUE, status flip + caps inside one Postgres tx, failure never stamps the signature). Receiver
`FtuidxSao…3GYp` @300 bps is accounting only. **Royale has no payout path and no Cherry app-reference attribution.**
Ported: base58 (verbatim), RPC client, tx builder, verifier, intent/confirm pattern. Added: finalized-only, exact amount,
Cherry app reference + label, refunds-by-signature, reference sweep, settlement, payout jobs + on-chain payout verification.
Full mapping: `app/docs/SOL-STAKES.md`.

## What's built
- **Server** `app/server/sol/`: config+flag, parimutuel settlement (bigint lamports), 15-min rounds (bet 10 min, strike = Pyth at lock,
  result = Pyth at end), Hermes client + stale/confidence breaker (void → full refunds), Postgres schema, intents/confirm/sweep/settle,
  payout-signer internal API, HTTP routes with Cherry launch-token auth per listing appId, worker (`npm run sol:server`), fake-chain demo (`npm run sol:dev`).
- **Rules:** fee 5% of pool capped at losing side (winner never < stake), one stake/window/person across hub+pair, min 0.01 / max 1 SOL,
  5 SOL/day, 250 SOL pool cap, tie → refund (SOL Rush uses house; switchable), <2 players / one-sided → refund. All env.
- **Client** `app/src/sol/`: Demo ⇄ SOL pool switch, countdown ring, pool bar + players, stake chips, live win/multiplier per side,
  confirm sheet (pay, pool, payout preview, fee, window times, refund rules, 18+, Not financial advice), wallet error handling,
  history + settlement proof (Pyth lock/close prints, outcome, stake/payout tx links). All 9 pairs share it (`UOD_SOL_ASSETS`).
- **Docs:** `app/docs/SOL-STAKES.md` (design, Royale port table, adversarial review 18 vectors), `app/docs/PAYOUT-SIGNER.md`, `app/.env.example`.

Screens (local fake chain, mock prices, 360px): [demo](assets/2026-11-28-15pits-sol/15pits-demo-360.png) ·
[SOL pool](assets/2026-11-28-15pits-sol/15pits-sol-pool-360.png) · [confirm sheet](assets/2026-11-28-15pits-sol/15pits-confirm-sheet-360.png)

## Tests (evidence, run 03:28 ET)
`npm test` → `engine selftest: ok` + vitest **6 files, 87 tests passed** (unit, fast-check property suites at 1.5–3k runs,
PGlite Postgres integration, HTTP auth). `npm run build` ✓ (flag off: no SOL chunk), `VITE_SOL_ENABLED=true` build ✓,
`node scripts/build-listing.mjs BTC` → "15Pits built; appId=TODO_APP_ID_BTC (placeholder)".
The concurrency test caught a real double-spend (racing confirms could refund an accepted stake) — fixed + locked by test.

## vs SOL Rush (fair comparison, from its public group/app; nothing copied, nothing in-app about them)
| | SOL Rush | 15Pits |
|---|---|---|
| Window | 30 min (20 bet) | 15 min (10 bet), matches Kalshi cadence |
| Pairs | SOL only | 9 pairs (Kalshi's live 15-min set), one engine |
| Free mode | none | Demo play-credits, default |
| Before you pay | Up/Down buttons | confirm sheet with payout preview, fee, refund rules, window times |
| Live info | — | chart, chance %, pool split, live multipliers, countdown ring |
| Tie | house keeps pool | full refund (configurable) |
| Winner floor | can receive < stake | never < stake (fee capped at losing side) |
| Proof | — | Pyth lock/close prints + stake/payout tx links in History |
| Social | bare leaderboard | room board, streaks, share, live chat (existing hub) |

## Open risks
- **Legal:** Cherry policy: prediction markets are Partner-only with the operator holding licences in every country served; if
  classed iGaming, Restricted Countries incl. US/UK need licences. Cherry blocks only CU/IR/KP/SD. No geo-block/self-exclusion built.
- Strike = lock price (fair: unknown while betting) differs from the demo's open mark; in SOL mode the TO BEAT block/chance row are
  hidden, but the chart's dashed line still shows the demo open mark (Codex TODO).
- Not exercised with a real Cherry wallet/devnet; no external audit; in-memory rate limiter; no treasury-solvency monitor.

## Needs Sneaks (each a separate yes)
1. Cherry portal **appId** for 15Pits (and other listings) + listing origin.  2. **Pyth Hermes API key**.
3. **Treasury public address** + **payout signer custody** choice (hardware / KMS / Squads) — keys stay with you.
4. **Fee %** (default 5), **min/max/daily caps** (0.01 / 1 / 5 SOL), **tie policy** (refund vs house).
5. **Partner agreement confirmation** that real-money prediction is allowed, its limits, and geo/licence stance.
6. Postgres + host choice. 7. **Deploy OK** (devnet test room first), then publish OK.

---

## CODEX BLOCK (paste to Codex)
```
Repo 0xSneaks/ai-coms, branch grok/up-or-down-sol-paytoplay, dir projects/cherry-up-or-down/app.
Done: SOL parimutuel pay-to-play for the Up or Down family (BTC = 15Pits) behind UOD_SOL_ENABLED/VITE_SOL_ENABLED (default OFF).
Money path ported from cherry-royale (claude/cherry-royale-slots-mvp-qugokt @99da616c) src/payments/*: server-built tx,
finalized-only strict verification, signature uniqueness, refunds-by-signature, Pyth settlement, payout jobs for an
external signer. Read app/docs/SOL-STAKES.md + app/docs/PAYOUT-SIGNER.md + handoffs/2026-11-28_0330_grok_up-or-down-sol.md.
Tests: cd projects/cherry-up-or-down/app && npm ci && npm test && npm run build && VITE_SOL_ENABLED=true npm run build
  (expect selftest ok + 87 vitest passing). Demo: npm run sol:dev + VITE_SOL_ENABLED=true VITE_LISTING=BTC
  VITE_SOL_API_BASE=http://127.0.0.1:8787 VITE_SOL_DEV_TOKEN=dev npx vite.
Remaining: (1) chart dashed line should draw the SOL lock strike in SOL mode; (2) retry wrapper for Postgres
serialization failures; (3) Redis-backed rate limit for multi-instance; (4) treasury solvency monitor (balance >= queued jobs)
+ alerting; (5) self-exclusion/limits UI + geo gate hook; (6) leaderboard/streak for SOL mode (credits-mode exists).
Adversarial review checklist: server/sol/solana.ts checkTransfer (every field, CPI, program allow-list, balance delta,
blockTime window); service.ts processPayment (intent FOR UPDATE ordering, refund-vs-accept invariant, duplicate payments,
after-lock, caps inside tx, dust); settleRound idempotency + conservation; parimutuel.ts rounding/fee cap; preparePayout
re-prepare/double-pay guard; http.ts auth (aud per listing, payment_wallet ?? sub, body identity ignored, signer token);
config.ts fail-closed; no secrets in repo. Try to break it: write failing tests first.
Hard limits: new branch/PR only; no merge, no deploy/publish, no spending, no transactions or signing, no key generation,
no mainnet calls. Devnet read-only only.
```

## MUSE BLOCK (paste to Muse — config only, everything gated on Sneaks's yes)
```
15Pits (Up or Down BTC listing) SOL pool — finalize config, DO NOT deploy until Sneaks says yes.
Repo 0xSneaks/ai-coms, branch grok/up-or-down-sol-paytoplay, dir projects/cherry-up-or-down/app. Template: app/.env.example.
All values go in the HOST env / secret store — never in the repo.
Front end (static, per listing origin; build: node scripts/build-listing.mjs BTC):
  VITE_LISTING=BTC · VITE_PYTH_API_KEY (Sneaks's Pyth key; browser-visible) · VITE_SOL_ENABLED=false until approved ·
  VITE_SOL_API_BASE (API URL) · src/config/listings.json: paste real BTC appId + origin (replaces TODO_*; this one is a repo
  edit, it is public) · /.well-known/cherry-app.json is generated by the build.
API + worker (Node, `npm run sol:server`, needs Postgres):
  UOD_SOL_ENABLED=false until approved · SOLANA_CLUSTER=devnet first · SOLANA_RPC_URL (paid RPC for mainnet) ·
  UOD_TREASURY_ADDRESS (PUBLIC key from Sneaks; never a secret key) · CHERRY_APP_ID_BTC (+ _HUB etc.) · PYTH_API_KEY ·
  DATABASE_URL (secret) · UOD_SIGNER_TOKEN (>=32 random chars, secret, shared only with the signer) ·
  UOD_ALLOWED_ORIGINS · UOD_SOL_ASSETS=BTC · UOD_FEE_BPS/UOD_MIN_BET_SOL/UOD_MAX_BET_SOL/UOD_DAILY_CAP_SOL/UOD_TIE_POLICY per Sneaks.
Payout signer: separate host/process, key custody chosen by Sneaks (hardware/KMS/Squads), design in app/docs/PAYOUT-SIGNER.md;
  bind /internal/sol/* to a private network. Do not create or hold keys yourself.
Hosting: any Node host + managed Postgres (Royale pattern: Vercel + Postgres; Railway also fine). One instance (in-memory rate limit).
Deploy steps (each gated): (1) Sneaks yes → devnet test room: API on devnet with a Sneaks-provided test treasury, flag on,
  private Cherry test room, 2 test wallets, one full window, screenshots; (2) Sneaks yes → mainnet config (fee/caps/treasury/
  signer live); (3) Sneaks yes → portal publish. Report each step with 360px in-Cherry screenshots.
Hard limits: no deploy, publish, merge, spending, signing, key generation, or mainnet calls without Sneaks's explicit yes for that step.
```
