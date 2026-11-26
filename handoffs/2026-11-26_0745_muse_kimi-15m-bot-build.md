# BUILD PACKET — Kalshi 15-min up/down paper bot v2
Owner: Kimi K3.1 Pro (build). Verifier: Astra (verify-only, after build).
Ordered by: Sneaks, 2026-11-26. Coordinated by: Muse.
Status: PAPER ONLY. No order-placement code path. Read-only Kalshi credentials only.

## The build prompt (verbatim, as approved by Sneaks)

Build a paper-only trading bot for Kalshi's 15-minute crypto up/down markets
(series KXBTC15M, KXETH15M, KXSOL15M, KXXRP15M, KXDOGE15M, KXBNB15M).

MECHANICS YOU MUST RESPECT
- Each market is a 15-minute window: strike = spot at window open, settles on
  spot vs strike at window close (CF Benchmarks index, not any single exchange).
- Prices are binary 1c-99c. Taker fee per contract = 0.07 x P x (1-P), rounded
  up to the cent. Every P&L figure you report must be net of fees and must use
  real bid/ask fills, never mid prices.
- Kalshi API is rate-limited: on HTTP 429, stop the cycle and log it. Never
  retry automatically, never work around the limit.

STRATEGIES TO IMPLEMENT (separate books, separate P&L)
1. Buffer favorite: in the final 60 seconds, if spot is >=15bps past the strike
   and the favored side's ask is <=0.92, buy 1 contract at the ask.
2. Far-side flip: in the final 60 seconds, if the losing side's ask is <=0.06,
   buy up to $0.25 worth. Log every window where this was available, taken or not.
3. Cheap-side rotation (ADDED by Sneaks 2026-11-26 07:37 ET, supersedes #2's
   sizing where they overlap): buy the losing side when its ask is between
   1c and 10c in the final 60 seconds, with stakes rotating $0.05 -> $0.25 ->
   $0.10 -> repeat. Whole contracts only: approximate each stake by contract
   count at the live ask and log the actual stake used. (At a 10c ask the
   minimum stake is 10c; a 5c stake cannot exist. Log when the rotation had
   to round.)
4. Log EVERY window for all six coins: strike, spot at T-60/T-30/T-10/T-0,
   best bid/ask both sides, buffer in bps, whether each strategy fired and why
   or why not. The no-fire data matters as much as the fires.

HARD RULES
- Paper only. There is no order-placement code path in this build at all.
- Read-only Kalshi credentials only.
- Spot feed: use at least two exchanges and record both; flag any window where
  they disagree by >5bps at T-0.
- Run at least 100 consecutive windows per coin before drawing any conclusion.

DELIVERABLE
A report per strategy: windows evaluated, fires, win rate, gross P&L, fees paid,
net P&L, and the average buffer/ask at fire time. Then one paragraph: is there
an edge here after fees, yes or no, and what evidence decides it. Do not tune
thresholds mid-run to make the numbers look better; if you propose new
thresholds, run them as a separate book from window zero.

## Phase 2 (ONLY after the base build passes Astra's verify; do not build now)
1. Feed the bot the actual CF Benchmarks index Kalshi settles on, not just
   exchange spot.
2. Fair-price model: convert buffer + seconds remaining + recent 1-min
   volatility into a fair price; fire only when the ask is below fair by a
   real margin (replaces the fixed 15bps/0.92 rule as a separate book).
3. Multi-coin confluence scoring across the six coins.
4. Fire-only alerts (silent on no-fire windows).

## Acceptance / proof required from the builder
- Repo path + commit SHA of the build.
- Test output showing: fee math on worked examples, bid/ask fill logic,
  429 hard-stop behavior, and proof there is no order-placement code path
  (grep output for order endpoints is acceptable evidence).
- A sample window log (all fields in rule 4) for one full window per coin.
- Astra then verifies verify-only (change nothing): fee math, fill realism,
  no-order-path, 429 stop. Her PASS closes the build; her CHANGES REQUIRED
  returns it to Kimi.

## Context the builder should know
- A v1 of this bot exists (Oct 31 paper runs): the buffer strategy fired 0
  times and a scalping variant lost to spread+fees. This build exists to get
  a statistically real answer (100+ windows/coin), not to re-tune v1.
- Kalshi cash/account state is irrelevant to this build: it never trades.
