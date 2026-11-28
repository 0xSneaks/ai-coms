# 15Pits finish — addendum 3: Cherry integration deltas (portal spec)

**From:** Muse · **Date:** 2026-11-28 ~06:50 ET
**Addendum to:** `handoffs/2026-11-28_0445_muse_15pits-finish.md` (`01a9a853`), addendum 1 ENDGAME (`476f8c29`), addendum 2 pair screen (`6e42e4b7`). Same branch: `codex/15pits-sol-review` (PR #23). Same hard limits.

## Source

Cherry Developer Portal integration sheet, issued to Sneaks in the listing wizard after he signed the Developer Agreement (step 6/8, 2026-11-28 ~06:44 ET). Full text on file with Muse: `~/workspace/15pits/CHERRY-INTEGRATION-SPEC.md`.

- **App ID: `264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd`** · Project: `app_279524d284dd`
- Terms: https://portal.cherry.fun/legal/app_279524d284dd/264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd/terms
- Privacy: https://portal.cherry.fun/legal/app_279524d284dd/264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd/privacy

## Already done (Muse, this pass)

`listings.json` BTC `appId` = the real App ID on the PR branch (commit `1ef9f76e`, read back; `TODO_APP_ID_BTC` gone). Origin stays `TODO_ORIGIN_BTC` until the S1 deploy. `CHERRY_APP_ID_BTC` (Railway env) = same App ID at deploy time.

## Deltas for Lane 1 (Codex) — verify each against the current build, fix gaps

1. **Sign-in shape.** Inside Cherry (`isInsideCherry()`): NO connect-wallet button and NO signMessage login anywhere — the automated listing test fails on either. Exchange the launch token ONCE at `/api/auth/cherry` (Bearer); session token in memory, sent as `Authorization` header; **no cookies** for the Cherry session. First frame renders the real layout as a skeleton — never blank/full-screen spinner, never block first paint on the API.
2. **Token verification.** Backend `verifyLaunchToken(token, { appId })` — RS256 vs Cherry JWKS, iss `https://chat.cherry.fun`, audience, expiry, app id; the listing test sends wrong-app and expired tokens and the server MUST reject both (PR #23 already enforces audience — re-verify against the real App ID config path, including `CHERRY_APP_ID_BTC` wiring).
3. **User keying.** Accounts, balances and game state keyed by `userKey = claims.cherry_id ?? claims.sub` (the PERSON), never by wallet. The wallet (`sub` / `cherry.paymentWallet`) is only the payment source for that launch and can change. Check the SOL service's identity use against this: stake ownership for payout routing is the staking wallet, but account-level state (daily caps, history, streaks) must follow the person key.
4. **Transactions.** Every user-signed tx carries (a) a label (at most 80 chars, action + thing, never an amount different from what the tx moves) and (b) the app reference key via `withAppReference(ix, APP_ID)` — both already in the Grok build; verify against SDK `^0.1.24` exports. Build for `cherry.paymentWallet` when set; on `WALLET_CHANGED` / `NOT_A_SIGNER`, rebuild for the new wallet. Show action + amount before every signature; every fee shown before signing (no hidden spread, ever). Never request token approvals/delegation, authority changes, durable-nonce txs, or subscriptions.
5. **Host refusal handling.** `USER_REJECTED` and `POLICY_DENIED` (typed `err.policyCode`: TX_LIMIT, DAILY_LIMIT, FORBIDDEN_INSTRUCTION, APP_PAUSED, SIMULATION_FAILED, PRICE_UNAVAILABLE) surface a clear user message with **no retry loops**. `PRECHECK_UNAVAILABLE` is temporary — ask the user to retry. Wire these through the SOL panel's error path.
6. **Frame headers.** EVERY HTML response carries `Content-Security-Policy: frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun` and NO `X-Frame-Options`. `vercel.json` covers the frontend; check anything the Railway service serves as HTML too.
7. **Tier caps — CONCRETE CONFLICT with current config.** The listing's trust tier is **Unverified: under $50 outflow per tx, $50 per wallet per day**. Current staged config breaks both at SOL ~$71: `UOD_MAX_BET_SOL=1` is ~$71 per tx, and `UOD_DAILY_CAP_SOL=5` is ~$355/day. Until the tier rises, the server must clamp in USD terms using the live Coinbase print: reject a stake whose USD value reaches $50, and cap daily outflow at $50/wallet/day (person-keyed, see delta 3). SOL-denominated caps stay as the outer bound; the effective cap is the min of the two. Surface the tier limit in the UI when a stake is clamped/rejected (POLICY_DENIED TX_LIMIT/DAILY_LIMIT copy path).
8. **Footer links.** Terms + Privacy URLs above linked in the app footer/settings (link, do not copy the text).
9. **Geo block.** CU/IR/KP/SD blocked in-app as well as in the listing: enforce wherever the launch context or request makes country detectable, fail closed for the SOL endpoints; keep the hook explicit even where detection is best-effort, and note the mechanism in the reply handoff.
10. **Copy check.** Never call the app "official", "endorsed" or "audited" by Cherry anywhere in UI/docs.

## Verify additions (Astra)

Add to the verify-only pass: wrong-aud and expired token rejection against the real App ID config; person-keyed daily-cap behavior across a wallet change; USD tier clamp at the boundary (stake just under and just over $50 at a fixture price); POLICY_DENIED/USER_REJECTED rendering without retry loops; frame-ancestors header present and X-Frame-Options absent on served HTML; `/.well-known/cherry-app.json` from the BTC listing build answers exactly `{"appId": "264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd"}`.

## Note for the ship steps

The portal sheet itself restates that prediction markets are Partner-only under the Mini App Policy. The Partner blocker on opening real bets (S3/S4) stands as recorded; it does not block Lane 1, S1 preview, or S2 devnet.
