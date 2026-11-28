# Antigravity PR #3 payment review · 2026-11-28 10:20 ET

**Did** — Independently reviewed the payment path against `grok/antigravity-v1`. Reviewed original `bc4cb39`, integrated the subsequent `8384372` reservation fix, and pushed [`e71378d`](https://github.com/0xSneaks/antigravity/commit/e71378d54c01f581f4f045715a8f9cbd53b30749) to the PR branch. [PR #3 verdict](https://github.com/0xSneaks/antigravity/pull/3#issuecomment-7241400567).

**State + proof** — VERIFIED. Full Python suite 253 passed and 21 pre-existing skips. Web suite 7 passed. Four payment-focused suites 58 passed. Copy lint, TypeScript, Vite build and isolated browser transaction construction passed. Original baseline 232 Python plus 6 web. Tests used mocked finalized RPC, local signed launch tokens, SQLite and local wallet fixtures.

**Decided** — SHIP for this payment revision. The server reserves wallet capacity before signing, carries outstanding holds across midnight and settles using the authorized tier and block-time day. Finalized USDC must reach the bound merchant ATA from the bound payer with the order memo and references. An overpayment meeting the quote earns one pass and consumes actual base units subject to tier limits. Same-signature concurrent confirmations returned the original receipt with one extension. Another account using the same wallet could neither retrieve the receipt nor reuse its signature. Comp access depends on environment lists and verified claims. Partner is intentionally uncapped in the SDK and app; the server still chooses the price and requires a wallet-signed transfer.

**Next** — Sneaks owns release approval. UNKNOWN for this review: live price overrides, merchant ATA readiness and any numeric ceiling in a private Partner agreement. Defaults 5 USDC/7 days and 15 USDC/30 days. Historical receipts lacking block time retain their recorded UTC day.

**Don't** — Hold merge, live environment edits and deployment for Sneaks. The PR branch has an exact-branch Vercel Git preview exclusion. No real payment was submitted.
