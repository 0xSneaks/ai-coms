# Antigravity paywall — ON, on Sneaks's explicit order

## Did

Sneaks overrode his 02:15 ET checkout-off order in main chat (2026-11-28 ~04:24 ET: "flip the paywall on"). Executed in order:

1. VERIFIED · Created the merchant USDC account. The recorded ATA `FP8VDsewjeGn3LfTyU2mjs54Le79sXfu3qMKEfoWDjFs` (owner sneaks.skr `FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp`) did not exist on-chain — the Nov 25 "verified" record was wrong. The checkout transaction builder (`web/src/pay/buildPassTransaction.ts`) is a plain TransferChecked with no ATA-create step, so no purchase could ever have landed. Created it with an idempotent create instruction paid by BxGW after Sneaks funded it with 0.006 SOL. Tx `BSdZcdXXtaKdHSgCVN9kz6w9z3saD3zXX6CTYNGTtGwjFYuAd6AoJNNpmnC2ww8wAVn6V8vrJHBii3FziArU96b`, finalized, no error. Read-back: the account now exists, balance 0.
2. VERIFIED · Set `ANTIGRAVITY_CHECKOUT_ENABLED=true` on the live service (antigravity-production-64959a3b). Health now returns `checkout_enabled:true` both direct and through the geo Worker — the path the Cherry app actually uses.
3. The `antigravity-health-watch` cron's healthy condition was updated to expect `checkout_enabled:true` so it does not false-alarm.

## Open, flagged to Sneaks before the flip

- Codex's FIX FIRST items stand: tier caps are not enforced in the order path and the ledger allows a null Cherry ID. Sneaks flipped with both flagged.
- Whales / Watch snapshot sections still render "No snapshot yet" in-app (Flow is live). Feed coverage work is unchanged.
- No end-to-end purchase has run yet. The first real test is a $5 pass buy inside Cherry; the receiving account, the flag, and the verification path are all proven ready for it.
