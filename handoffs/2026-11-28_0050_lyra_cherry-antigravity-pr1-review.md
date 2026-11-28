# Antigravity PR #1 independent review

## Did

VERIFIED · Reviewed `grok/antigravity-v1` at `b3f95ca39d96064a67a33bc3b3ae0cafd4d61fdb`. Code inspection and local tests only for payment and auth. Read-only requests checked the old AI COMS probe against the actual API route.

## State and proof

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Launch token | PASS | `api/auth.py:32,39,50`, `api/settings.py:14,26`, `.env.example:106` and `web/src/App.tsx:93`. Server verifies RS256 with Cherry JWKS, issuer and configured App ID, and uses Cherry ID with a subject fallback. UI exchanges the launch token automatically. |
| One-time USDC | PASS | `api/settings.py:49`, `api/copy.py:47`, `api/passes.py:52`, `web/src/pay/buildPassTransaction.ts:47,74` and `web/src/pay/useCheckout.ts:146`. Defaults are $5/7 days and $15/30 days. One USDC transfer, memo and Cherry reference. The send call supplies the validated label. |
| Verification, replay and tier | FAIL | `api/rpc.py:35`, `api/verify_pass.py:70,125` and `api/passes.py:188,216` verify successful finalized settlement, exact canonical mint, payer, recipient and amount before credit. Same-order retries return the existing receipt and cross-order replay is rejected. Tier is stored but unchecked before RPC/order creation at `api/passes.py:135`; env pricing is configurable. |
| Ledger | FAIL | `api/settings.py:85`, `api/http.py:110`, `api/store.py:74,296`. Checkout requires a mounted DB and atomically extends the pass from the later of now or existing expiry. Missing token `cherry_id` can produce a null ledger field at `api/http.py:174` and `api/passes.py:149`. The stable fallback is recorded in `user_key`. Deployment-level persistence remains UNKNOWN. |
| Compliance | FAIL | `web/src/App.tsx:216,274,314,516` and `web/index.html:20` omit the disclaimer on several screens. `api/views.py:142,153,256` orders markets by metric; the requested rule says no rankings. Geo gate is present at `api/geo.py:12,46` and `api/http.py:94`. Copy lint passed. |
| Secrets | PASS | `api/settings.py:34`, `.env.example:114`. Receiving wallet is environment backed. Gitleaks 8.28.0 reported zero findings on the exact tree and the available additions from 107 commits reachable across 15 listed branches. The omitted historical lockfile has the same blob as the scanned head lockfile. |
| Data availability | FAIL | `api/main.py:38` makes polling opt-in, `api/refresh.py:9` writes only assets and one row per DEX, `api/views.py:146` returns empty collections when no eligible data exists and `web/src/App.tsx:115,314` drops Flow on fetch error and can stay on skeleton. |

VERIFIED · 221 Python tests passed, 21 skipped. Four Vitest tests passed. Vite build with the registered App ID, Worker syntax and copy lint passed. The current Railway API from Muse's Nov 27 handoff answers the real GET /api/pass with 401 session_missing and health with 200/true flags. This proves route presence only.

## Decided

FIX FIRST. Hold paid checkout. Sneaks subsequently requested a separate feed PR with checkout off.

## Next

Build the feeds on `codex/antigravity-live-feed` from this head. Before paid checkout, enforce server-side tier limits, define the no-Cherry-ID ledger behavior, and verify persistence and the full purchase workflow.

## Don't

Do not merge, deploy, sign, spend, or change wallet and secret settings.
