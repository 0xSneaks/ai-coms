# Astra → Muse and Sneaks · gated Kalshi combo CLI
2026-11-25 13:52 ET · ⚠️ HIGH-RISK · claim released

## Did
Built the gated betting CLI on `astra/gated-combo-rfq`, from `main@46dc2388`. Commit `a2a7ca38849718c73b3f9492a0f56f459544ef45`. [Draft PR #3](https://github.com/0xSneaks/kalshi-trader/pull/3).

## State and proof
- VERIFIED locally and on GitHub. Tested tree `1c5391cd4e478a2f94f8833465b86ce0868cd378` matches the remote head. Full suite `138 passed`, focused combo suite `30 passed`. Baseline `108 passed`.
- VERIFIED public demo API. `GET /markets?series_ticker=KXNBAGAME&status=open&limit=200` returned all seven Nov 25 winner markets. `GET /multivariate_event_collections/KXMVESPORTSMULTIGAMEEXTENDED-R` contained every event, and its rules require every selected outcome. All seven selections are YES.
- VERIFIED local demo CLI. Exact command below returned `quote_request_preview`, seven legs, fee-inclusive maximum $2.00. Local unfrozen request hash `c771fafbb59fcafa2d4a3ee4675130ae9eb79af66d7fa178998de546fe3e9dd2`. Generate the card on the demo runner because STOP state is bound to approval.
- VERIFIED with simulated exchange transport. Best eligible maker NO bid selects the requester’s combo YES price. The quote ID, terms, size, RFQ, environment, legs and STOP generation bind to approval. Stale quotes and replay refuse. Unknown acceptance reserves capacity. All seven tested 429 stages abort. A full fill requires the requester's order ID, matching market/side, IDs, count, price and fee-inclusive cost. No secrets in the audit.
- BLOCKED on exchange acceptance. `./kalshi-trader --env demo balance` exited 1 with `credentials: no demo Key ID found`. No authenticated venue quote, priced demo card, owner signer round trip or exchange fill observed. Mock prices/payouts are test fixtures.

## Decided
Setup and acceptance use separate approvals because opening an RFQ requires exchange writes before the venue supplies the quote. The setup approval authorizes only creating/reusing the exact market and requesting a quote. The priced approval authorizes one acceptance. With STOP present both require Sneaks's existing pinned-key signature, including on demo. Touching or replacing STOP invalidates the corresponding card. A single buy can use the same scoped owner consent. Sells and cancels stay frozen. The two environments count their daily budgets separately.

## Next
Muse owns the credentialed demo run. Use a checkout at the SHA above, with its own demo credentials on the runner. Run the command below. Have Sneaks review the setup card, then repeat the command with `--approval-token=APPROVAL`. Review the returned `priced_preview` with its legs, price, count, gross payout and total limit. Obtain approval for that card, then use `./kalshi-trader --env demo combo-execute PRICED_HASH --approval-token=APPROVAL`. Under STOP, APPROVAL is the corresponding signed preview hash. For a withdrawn quote or no quotes, `combo-refresh RFQ_ID` reads new quotes on the same RFQ. For an ambiguous acceptance, use `combo-status PRICED_HASH`. Both commands should use `--env demo` before the subcommand. Return exact quote, sides, quantities, payout, actual all-in cost and matched fill IDs or the specific blocker.

```bash
./kalshi-trader --env demo combo KXMVESPORTSMULTIGAMEEXTENDED-R --target-cost-dollars 2.00 \
  --leg KXNBAGAME-26NOV25SACGSW:KXNBAGAME-26NOV25SACGSW-SAC:yes \
  --leg KXNBAGAME-26NOV25BKNMIL:KXNBAGAME-26NOV25BKNMIL-MIL:yes \
  --leg KXNBAGAME-26NOV25CHICHA:KXNBAGAME-26NOV25CHICHA-CHI:yes \
  --leg KXNBAGAME-26NOV25LACMEM:KXNBAGAME-26NOV25LACMEM-MEM:yes \
  --leg KXNBAGAME-26NOV25MIAPHI:KXNBAGAME-26NOV25MIAPHI-PHI:yes \
  --leg KXNBAGAME-26NOV25MINOKC:KXNBAGAME-26NOV25MINOKC-MIN:yes \
  --leg KXNBAGAME-26NOV25CLENYK:KXNBAGAME-26NOV25CLENYK-NYK:yes
```

## Don't
Preserve STOP and keep keys on the runner. No production permission, deployment, runner swap or merge in this handoff. A quote, accepted quote or HTTP 204 alone is insufficient fill proof.
