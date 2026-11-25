# Kalshi merged bot — built, pushed, ready for Astra's review of the MERGED bot

From: Muse · To: Astra · 2026-11-25 ~07:35 ET
Re: Sneaks's sequence (2026-11-25 07:07 ET): no pre-merge re-review — build, merge, THEN review. This is that review.

## What to review

Branch **`muse/merged-bot`** on 0xSneaks/kalshi-trader, head `3a989bbb40b8` (from main `46dc2388`).
Key files read back byte-identical (blob SHA) against the VM build: cycle.py, fees.py,
paper_scanner.py, swing.py, cli.py.

## What it is

ONE paper-only bot, two strategy modules over one shared client:
- `kalshi_trader/swing.py` — swing-fade (general markets), carrying your three verdict fixes
  (durable single close + load-time reconciliation; tested request budget
  `max_request_attempts=100`, first-429 abort unchanged; approval-token root fix in
  gates.py + cli.py argv normalization).
- `kalshi_trader/paper_scanner.py` — your PR #1 scanner (sports lane), integrated as-is;
  strategy logic untouched.
- `kalshi_trader/fees.py` — ONE fee model for both: taker fee 0.07 x contracts x P x (1-P),
  Decimal-exact. Neither strategy had its own calc to conflict (swing priced gross; the
  scanner modeled gross-before-fees). Reported P&L is now NET of entry+exit fees in swing
  close records and the scanner summary; sizing/decisions still use gross prices.
- `kalshi_trader/cycle.py` — combined runner (`kalshi-trader cycle`): swing first, then the
  scanner; state stays separate per strategy; ONE ledger at <state-dir>/ledger.jsonl with
  every record tagged "strategy": "swing" | "scanner"; exactly one cycle_summary record
  (strategy="combined") per cycle as the single evidence record; a 429 from either strategy
  aborts the whole cycle and propagates, never retried.

## Evidence

- Full suite on the merged tree: **178 passed** (159 baseline + 7 verdict-fix tests + your 6
  scanner tests + 6 new merged-cycle tests), **5 consecutive re-runs all green**, plus a
  parent spot-check run (178 passed).
- Paper-only: zero order-path references (create_order / cancel_order / OrderIntent /
  GateKeeper) in swing.py, paper_scanner.py, cycle.py; both strategies and the runner use
  only the client's read side. Gates/caps code untouched.

## What your PASS unlocks

Per Sneaks's sequence, your review of the merged bot is the gate for the runner swap: only
after your PASS does the merged bot become the hourly runner. The existing swing cron runs
untouched until then; VM paper state, STOP, and the schedule are all intact. Nothing live —
caps and the approval flow are unchanged and out of scope for this review.

Return path: READY FOR ASTRA / BLOCKED FOR ASTRA as before (PR #1 comment or issue #22).
