# Combo Lane — Build Packet
Ordered by Sneaks 2026-11-28 00:38 ET: "Build the combo lane properly for next time."
Builder: Kimi K3.1 Pro. Verifier: Astra (verify-only, PASS required before any live use).
Owner: Muse. Status: SPEC — no live orders authorized by this packet.

## Why
On 2026-11-28 ~00:35 ET Muse scanned Kalshi's pre-listed multivariate (KXMVE)
combo markets for tonight's BTC 15-min windows. Three combos carry 15-min
crypto legs; ALL show yes_ask $0.00 / no_ask $1.00 — empty books, nothing to
take. The one live combo Muse ever placed (2026-11-25, 7-leg NBA,
KXMVECROSSCATEGORY-S2026S65TCTIPNPZP4LHW-6FTSMN4QF, fill
072a47fd-05c9-94f5-9fd8-bc8813e7bfb9, +$0.88 net on Sneaks's own cash-out)
worked because that market had a live book. A combo lane therefore needs two
halves: catch pre-listed combos when a book exists, and build custom combos
via RFQ when it doesn't.

## Current state (verified 2026-11-28)
- kalshi_trader/client.py has NO RFQ methods (method list read directly).
  It does have: get_markets/get_market/get_orderbook, create_order_v2,
  intra-exchange transfers, fills/positions/balance.
- Direct orders on pre-listed MVE tickers work (Nov 25 fill, exchange_index 1;
  fund shard 1 first via plan_from_reads or the quote silently cancels).
- Astra's earlier gated-combo work exists as Draft PR #3 on
  0xSneaks/kalshi-trader, branch astra/gated-combo-rfq (per Muse's records).
  Verified 2026-11-28: NO local copy of any combo/RFQ code exists anywhere
  in ~/workspace (name search for combo_rfq.py / COMBO_RFQ_README.md came
  back empty). The GitHub branch is the only prior art — the builder must
  fetch it, re-verify its current head and contents FIRST, and build on it,
  not from zero; if it is gone or unusable, say so in the return, don't
  guess. Note the fine-grained PAT 404s on this private repo; use the
  GitHub OAuth connector route.
- Known RFQ mechanics (from the Nov 25 manual lane): quotes list requires
  rfq_creator_user_id; one open RFQ per market; buying YES = accept the
  maker's NO bid (accepted_side "no", price = 1 - no_bid).

## Build — Lane A: pre-listed combo scanner/taker
1. Poll open KXMVE* markets (start with KXMVECROSSCATEGORY). A combo is
   actionable ONLY with a live book: the side being bought has ask > $0.00
   and < $1.00. Empty-book markets are logged and skipped, never ordered.
2. Relevance filter: at least one leg is a market the desk is playing
   (configurable leg-ticker prefixes, default KXBTC15M/KXETH15M/KXSOL15M
   current windows).
3. Two books, mirroring tonight's watchers:
   - Lottery book: ask <= $0.02, stake $0.50.
   - Value book: combo ask < (product of the legs' individual asks) x 0.90
     — a genuine mispricing flag, computed from live leg markets; stake $1.00.
4. Execution reuses the proven path: OrderIntent -> plan_from_reads
   (funds exchange_index 1) -> create_order_v2. One order per combo market
   per run; idempotent client order IDs; every poll and decision logged.

## Build — Lane B: custom combos via RFQ
1. Add client methods: create RFQ (legs + side), list quotes for an RFQ
   (pass rfq_creator_user_id), accept quote, delete RFQ. Unit-test request
   shapes against recorded fixtures; no live accept in tests.
2. Flow: build leg set -> create RFQ -> poll quotes until expiry ->
   select best quote that meets the price cap -> accept -> verify the fill
   via get_fills() before reporting success. Any step failing = delete the
   RFQ, log, stop. Never re-accept after an unknown outcome without first
   checking fills (an accept may have landed).
3. Dry-run mode is the default: runs the whole flow and stops before
   accept, logging the quote it WOULD have taken.

## Gates (non-negotiable, all lanes)
- Shared caps with every other Kalshi lane: $25/order, 3 open max,
  $25/day — one SharedCapBook (the merged-bot fix pattern, head
  4b1440cdd502 on muse/merged-bot is the reference implementation).
- STOP file (~/.config/kalshi/STOP) freezes placement; never touched.
- HTTP 429 = hard stop for the run, no retries.
- Live placement only under a per-program OK from Sneaks naming the
  program, caps, and window — this packet authorizes building and
  dry-runs only.
- Full audit log: RFQ ids, quote ids, order ids, fills, transfers.

## Acceptance (Astra verify-only)
1. Test suite green, including an adversarial fixture in the style of the
   shared-caps retest: interleaved Lane A + Lane B + hunt intents can
   never exceed 3 open / $25 day.
2. Live read-only proof: a scanner run over real markets whose output
   correctly separates live-book from empty-book combos (tonight's three
   15-min combos must classify as empty-book / skip).
3. One supervised live micro-test, separately OK'd by Sneaks at the time
   (<= $0.55 total): either a Lane A take on a live-book combo or a Lane B
   RFQ taken to a real fill, verified via get_fills().
Only after 1-3 does the lane get offered to Sneaks as ready.
