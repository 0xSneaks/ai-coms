# Antigravity PR #3 payment audit

2026-11-28 10:12 ET · ⚠️ HIGH-RISK · FIX FIRST  
[PR #3](https://github.com/0xSneaks/antigravity/pull/3) · `cursor/payment-caps-comp-379a@bc4cb39` → `grok/antigravity-v1`

## Did

VERIFIED · Reviewed the exact PR tree independently. Ran full Python and web suites, the targeted 11 Python tests, TypeScript and copy lint. Added isolated mocked checks for concurrent API confirmation, cross-user replay, and browser versus worker recovery after a tier change.

## State and proof

- VERIFIED · A finalized payment can lose access after funds move. The cap check at begin sees only confirmed spend and the reservation is per user, while the cap is per paying wallet. The PR's own `test_daily_cap_is_per_wallet_and_resets_at_utc_midnight` confirms a finalized transfer receives a daily-limit error and the order closes without a sale. The ledger uses confirmation day rather than the UTC on-chain payment day. [Begin and settlement](https://github.com/0xSneaks/antigravity/blob/bc4cb39eb3464a2839f4fada1a35e0cf46cffc35/api/passes.py#L205) · [Test](https://github.com/0xSneaks/antigravity/blob/bc4cb39eb3464a2839f4fada1a35e0cf46cffc35/tests/test_checkout_caps.py#L191)
- VERIFIED · Browser recovery applies the current session tier. Worker recovery applies the stored quote tier, which begin never refreshes. A mocked finalized payment authorized as Verified then retried with an Unverified token produced a sale through the worker and none through the browser. [Recovery paths](https://github.com/0xSneaks/antigravity/blob/bc4cb39eb3464a2839f4fada1a35e0cf46cffc35/api/passes.py#L270)
- VERIFIED · Canonical USDC, bound payer source ATA, merchant destination ATA and owner, memo/reference and finalized RPC are checked. Both amount checks require exact price. This meets the minimum invariant but rejects above-price payments if the requested rule is to accept them. Defaults are $5 and $15 USDC. Actual host settings and merchant ATA are UNKNOWN. [Verifier](https://github.com/0xSneaks/antigravity/blob/bc4cb39eb3464a2839f4fada1a35e0cf46cffc35/api/verify_pass.py#L139)
- VERIFIED · Signed token `cherry_id` or `sub` controls ownership. Four concurrent submissions of the same signature returned one original receipt and three replays, with one seven-day grant. Cross-user reuse returned 404 on the original order and 409 on the other user's order. The confirmation path reads the chain and writes the ledger. Comp lists use environment values and verified claims, and empty lists grant nothing.
- INTENT · Partner lacks a numeric server ceiling by explicit design. UNKNOWN · The live tier, applicable Partner agreement and host enforcement remain unverified.
- VERIFIED · Baseline 232 Python passed, 21 skipped, 6 web passed, 11 focused Python passed (included in 232), TypeScript and copy lint passed. Supplemental checks produced two passes and one reproduced regression.

## Decided

FIX FIRST. An earlier active Codex claim covers the payment files and tests on this PR. This independent reviewer released only its own claim and left the branch to the active claimant.

## Next

Atomically reserve the paying wallet's remaining budget before returning a blockhash, with reconciliation across UTC rollover and a deterministic disposition for settled funds. Persist the verified tier used to authorize signing and use the same policy for both recovery paths. Align overpayment settlement with the requested minimum rule, including actual received units in ledger and cap math, or explicitly approve an exact-price contract and recovery policy. Add concurrent wallet-reservation, tier-change recovery, UTC rollover and overpayment coverage. Confirm Partner agreement and live $5/$15 pricing, merchant ATA and ledger mount before production approval.

## Don't

No merge, deploy, environment writes, wallet signing or live payment.
