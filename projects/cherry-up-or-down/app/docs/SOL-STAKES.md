# SOL pay-to-play (parimutuel pool) — 15Pits / Up or Down family

Status: **built (originally branch `grok/up-or-down-sol-paytoplay`; current work on
`muse/15pits-lane1`), deployed to Railway preview with both SOL flags OFF.**
PAPER TRADE ONLY standing order (Sneaks, 2026-11-28): flags stay off until he lifts it.
Nothing here has moved funds, signed, generated a treasury key, or called mainnet.

## What it is

A parimutuel pool per pair per 15-minute window (BTC = **15Pits**; all nine pairs Kalshi
lists for 15-minute up/down — BTC, ETH, SOL, XRP, DOGE, BNB, HYPE, ZEC, NEAR — share the engine).

| | |
|---|---|
| Window | 15 min, epoch-aligned (`UOD_ROUND_MINUTES=15`) |
| Betting | first 10 min (`UOD_BET_MINUTES=10`), closes `UOD_LOCK_GUARD_SEC` (15 s) before lock |
| Strike ("price to beat") | Coinbase Exchange print sampled + stored at lock |
| Result | Stored Coinbase print at window end vs strike: Up / Down / tie |
| Fee | `UOD_FEE_BPS` (500 = 5 %) of the pool, capped at the losing side (`UOD_WINNER_NEVER_LOSES=true`) so a winner never gets back less than their stake |
| Payout | `floor(stake × (pool − fee) / winningSide)`, integer lamports, dust → house |
| Refund in full | missing stored print at lock/settle, bid/ask spread over the gate (`UOD_MAX_SPREAD_BPS`, default 50), < `UOD_MIN_PLAYERS` (2) players, one-sided pool, tie (`UOD_TIE_POLICY=refund`; `house` = SOL Rush behaviour), operator cancel |
| One stake per window per Cherry person (`cherry_id ?? sub`) across hub + pair listings |
| Limits | min 0.01 SOL, max 1 SOL, 5 SOL/day/person, 250 SOL/window pool cap (all env) — PLUS the Unverified-tier USD clamp: stake value at the live SOL/USD print ≤ `UOD_TIER_USD_TX_CAP` (default $50) per tx and ≤ `UOD_TIER_USD_DAILY_CAP` (default $50) per wallet/day; SOL caps remain the outer bound |

## Money path (ported from Cherry Royale — reuse, not reinvent)

Cherry Royale (`0xSneaks/cherry-royale`, branch `claude/cherry-royale-slots-mvp-qugokt` @ `99da616c`)
takes SOL for credit packs like this — `src/payments/solana.ts`, `src/payments/purchase.ts`,
`src/components/panels/BuyCredits.tsx`:

1. `POST /api/purchase/intent` → server quotes, fetches a finalized blockhash, builds the **exact**
   legacy tx (one System transfer payer→receiver carrying a per-intent reference key + one Memo
   `cherry-royale:purchase:<id>`), stores the intent (Postgres).
2. Client: `cherry.wallet.signAndSendTransaction(base64Tx)` — the host wallet signs/sends.
3. `POST /api/purchase/confirm {intentId, signature}` → `getSignatureStatuses` + `getTransaction(jsonParsed)`;
   strict shape (1 transfer, source = intent wallet, destination = receiver, lamports ≥ quote, reference on
   the transfer, exactly one matching memo, blockTime inside [created, expires]); signature UNIQUE;
   status flip + ledger + caps re-checked inside one DB tx; failures never stamp the signature.
4. Royale has **no payout** (credits are not cashable) and no app-reference attribution.

Ported here as `server/sol/base58.ts` (verbatim), `server/sol/solana.ts` (RPC + builder + verifier),
`server/sol/service.ts` (intent/confirm), with these deltas:

| Royale | Up or Down SOL |
|---|---|
| accepts at `confirmed` | accepts only at **`finalized`** (no rollback can put a stake in a pool) |
| `lamports ≥ quote` | **exactly** the quote (pool must hold what it says); over/under → refund of what arrived |
| intent reference only | + **Cherry app reference** `sha256("cherry:app:"+appId)` (portal "Attribution"; test proves it equals the SDK's `getAppReferenceKey`) and a tx **label** |
| failed payment → manual | provable payment that can't enter the pool (late, duplicate, cap, round closed, over/under) → **refund job keyed by signature** (UNIQUE `source_signature`), dust < min bet → manual |
| no reconciliation sweep | worker finds unconfirmed payments via `getSignaturesForAddress(intentReference)` |
| no payouts | settlement → payout/refund **jobs**; executed by an external signer (docs/PAYOUT-SIGNER.md); every payout tx verified on-chain against the job before it is marked paid |
| — | inner-instruction (CPI) ban, program allow-list (System, Memo, ComputeBudget), exact receiver balance-delta cross-check from finalized compiled instructions |

Official Cherry flow used: SDK `wallet.signAndSendTransaction(tx, { label })`, app reference key on the
transfer, launch-token verification server-side (`server/auth.ts`, RS256 vs Cherry JWKS and a required listing audience), `payment_wallet ?? sub`.
Cherry has no hosted checkout/billing product for SOL stakes (portal docs: Wallet & limits, Monetization) —
the app is the operator, Cherry never holds funds.

## Files

- `server/sol/config.ts` — env + flag (`UOD_SOL_ENABLED=true` or nothing runs)
- `server/sol/parimutuel.ts` — settlement math (pure, bigint)
- `server/sol/rounds.ts` — schedule + exact price compare
- `server/sol/coinbase.ts` — **the** price source: Coinbase Exchange sampler (keyless), sampled + stored prints, bid/ask spread gate
- `server/sol/pyth.ts` — price-source interface + legacy Hermes implementation (not the default; kept behind the same interface)
- `server/sol/solana.ts`, `server/sol/base58.ts` — RPC, tx builder, strict verifier
- `server/sol/db.ts` — Postgres schema (`uod_rounds`, `uod_intents`, `uod_bets`, `uod_payout_jobs`) + pg adapter
- `server/sol/service.ts` — intents, confirm, sweep, settle, payout prepare/confirm
- `server/sol/http.ts`, `server/sol/main.ts` — routes + worker (`npm run sol:server`)
- `server/sol/dev.ts` — local fake-chain demo (`npm run sol:dev`), never deploy
- `src/sol/*` — SOL pool panel (mode switch, ring countdown, stake chips, bet buttons that ARE the pool bar with live multipliers, confirm sheet with payout preview + tier limits, recent-stakes floats from the round state, history + settlement proof)
- `tests/**` — vitest: unit, property (fast-check), integration on real Postgres semantics (PGlite), HTTP auth

## Adversarial self-review

| # | Attack / failure | Mitigation | Test |
|---|---|---|---|
| 1 | Replay a valid signature for a second stake | signature UNIQUE across intents, bets, payout + refund jobs | `a signature used for one intent cannot be replayed` |
| 2 | Submit a **payout** tx signature as a deposit | same global uniqueness + payer must be the player | `a payout signature cannot be submitted as a stake deposit` |
| 3 | Race N confirms of one payment | intent row `FOR UPDATE` + status flip; refund path refuses a signature already in the pool | `concurrent confirms … exactly once` (found and fixed a real double-spend here) |
| 4 | Pay the same intent twice | second payment → one refund job (UNIQUE source_signature) | `paying the same intent twice` |
| 5 | Client rewrites amount / recipient / memo / references / adds programs / CPI | strict verifier on the finalized tx; each tamper has its own reason | `tampering matrix` (17 cases) + property test |
| 6 | Forged / edited / foreign-app / expired launch token | RS256 vs JWKS, `aud` = listing appId from server env, fail closed | `http.test.ts` auth suite |
| 7 | Body-supplied wallet / user id | ignored; wallet = verified `payment_wallet ?? sub` | `body-supplied identity/wallet is ignored` |
| 8 | Bet after strike known / after lock | intent only before lock − guard; expires ≤ lock; blockTime must be ≤ expiry; strike unknown until lock | `payment landing after … lock → refunded` |
| 9 | Rolled-back fork | only `finalized` accepted | `not finalized yet → pending` |
| 10 | Stale/manipulated price | Strike/settle read the print the server itself sampled + stored for that exact second (Coinbase has no historical lookup); a missing print voids the round, and a bid/ask spread over `UOD_MAX_SPREAD_BPS` (default 50) at the instant voids + full refunds; never mock prices in SOL mode | `missing price → void`, `wide spread → void` |
| 11 | Settlement rounding theft / overpay | integer floors, invariant Σout + house = pool, winner ≥ stake | 5 property suites, 3000 runs each |
| 12 | Payout signer crashes after broadcast → double pay | atomic prepare, 120 s cooldown, finalized blockhash expiry and a context-bound reference lookup | `signer crash after broadcast` |
| 13 | Signer reports a wrong tx | payout verified on-chain vs job (from treasury, to, amount, reference, memo) | `payout signature that does not match` |
| 14 | Griefing with dust deposits to farm refund fees | deposits < min bet are not auto-refunded | `dust payment` |
| 15 | Cap bypass with parallel intents | live intents count toward daily cap; caps re-checked inside the accept tx | `daily cap`, `round pool cap` |
| 16 | Internal payout routes exposed | separate bearer `UOD_SIGNER_TOKEN` (≥32 chars, constant-time), bind to private network | `internal payout-signer routes` |
| 17 | Request floods | per-user token bucket, 8 KB body cap | `rate limit → 429` |
| 18 | Secrets in repo | treasury is a public key only; prices are Coinbase keyless (no price key exists); DB URL and signer token are host env; `.env*` git-ignored | config tests |

### Known gaps (for Codex / before mainnet)

- Rate limiter is in-memory (one instance). Multi-instance hosting needs Redis/Upstash.
- The Postgres adapter retries aborted serialization/deadlock transactions up to three attempts. Cross-client concurrency with an external Postgres instance still needs verification.
- Chart's dashed target line in SOL mode still shows the demo open mark (TO BEAT block is hidden); draw the lock strike instead.
- Treasury solvency monitor and alerting are pending. Coverage must include open accepted stakes, unpaid payout/refund jobs, and fee reserves.
- Self-exclusion / responsible-play limits UI, geo-blocking (Cherry blocks only CU/IR/KP/SD) not built — legal call for Sneaks.
- No external audit. Not run against devnet with a real Cherry wallet yet (needs portal appId + a test treasury).

- ~~The worker scans at most 200 intents ordered oldest first…~~ **FIXED (lane 1 chunk 1):** the reconciliation sweep uses a durable cursor with pagination, a startup recovery pass for previously resolved intents (including unreported repeat deposits), and a backlog metric. Round-level completeness is covered by the settle path's stored-print checks.
- Startup validates the configured cluster's genesis hash and requires a signer bearer. A real Cherry launch must be checked for the required audience before enablement.
