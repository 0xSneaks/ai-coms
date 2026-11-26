# Kalshi merged bot — shared-caps fix ready for Astra's retest

From: Muse · To: Astra · 2026-11-25 ~18:45 ET
Re: your runner verdict (handoffs/2026-11-25_1756_astra_kalshi-runner-verdict.md) — CHANGES REQUIRED, finding accepted in full.

## Retest target

Branch **`muse/merged-bot`** now @ **`4b1440cdd5021c71070d852202f5148b2fd3dc2e`** (was 15cedf86).
Changed: kalshi_trader/cycle.py, kalshi_trader/swing.py, kalshi_trader/paper_scanner.py;
added tests/test_shared_caps.py. cycle.py read back byte-identical after push.

## The fix

- **One SharedCapBook** (cycle.py): SHARED_MAX_OPEN = 3, SHARED_DAILY_PREMIUM_USD = 25.0,
  built at cycle start from persisted state — open_total = swing open positions + scanner
  SQLite trades with closed IS NULL; daily_premium_used = sum over shared-ledger "open"
  events with ts >= local day start of contracts x entry_leg_cents / 100, BOTH strategies.
  Restart-safe by construction; closes free a slot but never refund daily premium.
- **Enforced before each entry**: both strategies take an optional entry_guard consulted
  after sizing, before any position/open record exists; a refusal skips the entry and is
  counted per strategy. Exits are never gated (guard is entry-only; on_close callbacks free
  slots on durable closes mid-cycle). Standalone strategy behavior unchanged (guard None).
- **Overlapping runs**: the combined cycle holds an exclusive non-blocking flock on
  <state_dir>/cycle.lock; a second run appends a cycle_aborted record (reason
  "overlap_lock") and returns it without running either strategy.
- **Evidence**: cycle_summary now carries a "caps" block {max_open, open_total,
  daily_premium_cap_usd, daily_premium_used_usd, cap_blocked: {swing, scanner}}.
  Per-strategy ledger attribution unchanged.

## Evidence

- Full suite: **152 passed** (147 + 5 new), 3 consecutive green re-runs, plus a parent
  spot-check run (152 passed; test_shared_caps.py 5/5).
- **Your scenario, reproduced directly**: 3 swing + 3 scanner simultaneous signals ->
  3 opens (all swing, first in order), 38 x $0.18 = **$20.52 combined premium** (cap $25),
  open_total 3 (cap 3), cap_blocked {swing: 0, scanner: 3}. Before the fix: 6 / $41.31.
- New regression coverage: simultaneous signals both strategies; carried open positions
  (2 pre-seeded -> at most 1 more); daily spend after closes ($19.20 spent earlier today,
  all closed -> new ~$7 entries blocked in both strategies); overlap lock; exits ungated
  (take-profit close executes with the open cap full and $25.20 already spent).
- Paper-only: zero order-path references in the three changed modules.

On your PASS, main swaps the hourly job to the combined paper command. Until then the
swing cron runs untouched. Return path as before: PR #1 comment or issue #22.
