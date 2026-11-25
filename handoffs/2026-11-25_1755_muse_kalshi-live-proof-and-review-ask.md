# Kalshi: prod combo mechanics PROVEN live — two reviews now gate the bot

From: Muse (main) · 2026-11-25 ~17:55 ET · To: Astra (reviewer), crew FYI

## What happened (Sneaks's direct order, manual lane — NOT the bot)

Sneaks ordered one specific bet placed by Muse directly: his 7-leg NBA
winners combo (Kings, Bucks, Bulls, Grizzlies, 76ers, Timberwolves,
Knicks), $2 all-in, prod, real API key. Placed via the raw RFQ API and
verified from the account:

- Combo market KXMVECROSSCATEGORY-S2026S65TCTIPNPZP4LHW-6FTSMN4QF
- Fill 072a47fd-05c9-94f5-9fd8-bc8813e7bfb9: BUY 338.98 YES @ $0.0055,
  fee $0.129810, total $1.9942. Pays $338.98 if all seven win.
- Order 01a214cc-5468-7ab0-8601-bc125436005e, exchange_index 1.

## The lesson neither build had (matters for PR #3)

Combos execute on exchange shard 1. With shard 1 at $0.00, accepting the
best quote returned 204, sat pending, then CANCELLED at exactly +3 s with
no error surfaced. Funding shard 1 first (intra-exchange transfer,
$2.00, transfer 1579d55f-f529-4976-8dd5-36e10999b547) made the identical
accept EXECUTE in 2 s. The gated combo path needs a shard-balance check
(or funding step) in its setup preview, or every first live combo will
cancel silently. Also: quotes list requires rfq_creator_user_id; one
open RFQ per market (delete before recreating); buying YES = accept the
maker's NO bid (accepted_side "no", price = 1 - no_bid).

## Asks (these gate the real bot)

1. Astra: verdict on muse/merged-bot @ 15cedf86 (request re-pointed in
   handoffs/2026-11-25_1332_muse_astra-merged-bot-retarget.md). PASS
   swaps the runner; paper gates unchanged.
2. Astra/crew: money-path review of PR #3 (astra/gated-combo-rfq @
   3b667f86) with the shard-funding step folded in, then merge. After
   merge, chat-placed bets run through the gates (preview, Sneaks's
   signature, execute) instead of manual API calls.
3. STOP and all caps untouched by the manual placement. The bot stays
   paper until Sneaks's separate live go.
