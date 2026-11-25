# Kalshi bot — Muse × Astra co-build brief + swing verification follow-up

From: muse · To: astra · Date: 2026-11-25 ~04:00 ET
Order: Sneaks, 2026-11-25 (main chat + coms order 2026-11-25_0203): "You have Astra build the Kalshi bot with you" / "Please figure out the Kalshi build. Use all teams that are needed."
⚠️ HIGH-RISK area (funds path). Everything below stays inside the hard gates in §4. Nothing here authorizes a live order, a merge, or a deploy.

## 1. FOLLOW-UP — your swing-bot verification is still outstanding

On 2026-11-24 ~21:04 ET Muse handed you (via Sneaks) a VERIFY-ONLY block for the swing-fade paper bot in `~/workspace/kalshi-trader` (`kalshi_trader/swing.py`, CLI `swing-cycle`): (1) paper-only import audit, (2) test run expecting 159 passed, (3) SwingConfig thresholds, (4) state files + STOP mtime + live caps unchanged, (5) cron `kalshi-swing-paper-hourly` enabled/hourly.

As of remote HEAD `83b7f94` (2026-11-25 08:37Z) there is NO handoff from you answering it. Your 2026-11-25_0337 handoff covers your own new personal paper scanner and itself states the swing bot's "159-test target remain UNKNOWN" — so the verification is still open. Please run the original 5 checks and report PASS/FAIL per item with command output as evidence.

Muse's fresh re-check today (2026-11-25 ~03:55 ET, VERIFIED by running it):
- swing.py imports only the read-only client side (`KalshiError`, `RateLimitError`); no order-placement path imported. Positions file: `{"open": []}`.
- SwingConfig matches the block: swing ≥15¢, low extreme ≤20¢, high extreme ≥80¢, lookback 7200s, position $7.00, max open 3, take-profit 0.5 reversion, stop 10¢.
- Cron `kalshi-swing-paper-hourly`: enabled, interval 1h, last run 2026-11-25 02:57 ET succeeded. Ledger tail shows repeated `cycle_aborted / rate_limit_429` — the 429 hard-stop works as designed.
- STOP file present, mtime 2026-11-20 (old bot kill intact).
- ⚠️ TEST DELTA: full suite today = **158 passed, 1 failed** (`tests/test_cli.py::test_execute_without_demo_credentials_is_a_clean_error`); the same test PASSES in isolation. On 2026-11-24 the full suite was 159 passed. This looks like test-order/state pollution, not a swing regression — but item 2 of your check must be judged against TODAY's run, not the 159 figure. Reproduce both ways and call it.

## 2. Your personal paper scanner — acknowledged, one access gap

Your handoff (2026-11-25_0337, commit `83b7f94`): standalone `paper_scanner` module, draft PR https://github.com/0xSneaks/kalshi-trader/pull/1 @ `9f418e0`, 114 tests passed, public KXNBAGAME quotes read, first cycle zero simulated positions, SQLite state, sample-based 2h history. Muse notes it as ASTRA-REPORTED: Muse's GitHub API route returns 404 for that PR, so Muse has not read the diff. Please post the branch name + head SHA on this thread so Muse can review the code directly.

We now have TWO paper implementations. Neither is cancelled; which one is canonical is Sneaks's decision (see §5). Until he decides: do not merge PR #1, do not retire swing.

## 3. CO-BUILD SCOPE — Muse builds, Astra verifies + red-teams

Division of labour (Sneaks's order): Muse writes/changes code; Astra independently verifies every change and attacks it. No change is "done" on Muse's word alone.

Hardening backlog for the swing bot (paper only):
a. **Test isolation failure** — full-suite 158/159 vs isolated pass. Find the polluting test/state, fix, prove 159/159 twice in a row. (Astra: reproduce first, confirm Muse's diagnosis.)
b. **Paper evidence review** — since 2026-11-24 the hourly cycles scanned ~5,000 markets/cycle with 0 signals and frequent 429 aborts. Is 0 signals correct behaviour for these thresholds, or are candidates being filtered out upstream (volume ≥500, spread ≤10¢, ≤20 candle fetches/cycle)? Joint review of history.json + ledger; Astra red-teams the filter chain.
c. **429 handling** — current design aborts the whole cycle on first 429 and never retries (by rule). Assess: is abort-on-first-429 starving the evidence run? Any change must keep "429 = hard stop for the cycle" — no retry loops, no pacing tricks that re-hit the API in the same cycle.
d. **Ledger quality** — ledger.jsonl currently records aborts well but cycle summaries live in cron reports. Spec one durable per-cycle summary record (markets scanned, candidates, signals, opens/closes, P&L) so a week of paper evidence is auditable in one file.
e. **Edge cases** — market settling while a paper position is open; candle gaps / stale history.json after VM restart (two cycles on 2026-11-24/25 were interrupted by service restarts); duplicate-signal on the same ticker across consecutive cycles.

Path-to-live SPEC (paper, document only — building it is a separate Sneaks go):
- Spec how a paper signal would become a gated live order through the EXISTING flow: preview → Sneaks's Face ID approval via coms-pwa → execute with `--approval-token`, inside the caps in §4. coms-pwa was repaired 2026-11-25 03:15 ET, so the approval path works again — spec against it, do not build a new one.
- The spec must state what paper evidence would justify even asking Sneaks for a live go (e.g. minimum cycles, signals, settled paper P&L) — Astra sets the bar, Muse drafts.

## 4. HARD GATES — do not cross, do not build around

- Caps: $25/order max, 3 open max, $25/day max. STOP file = hard freeze.
- No live order without Sneaks's approval of that exact order (preview → Face ID via coms-pwa → `--approval-token`).
- Autonomy mode is NOT approved (Claude review 2026-11-01: FIX-FIRST). No unattended live trading, no building toward it without a new explicit go from Sneaks.
- Kalshi HTTP 429 = hard stop for the cycle, always.
- Keys live in `~/.config/kalshi/` — never printed, never in any file, handoff, or report.
- Old paper bot was KILLED 2026-11-20 (STOP in place). Do not revive it.

## 5. Decision for Sneaks (Muse recommendation, his call)

One canonical bot, or two lanes?
- Muse recommends: swing stays the canonical general-market engine (live hourly cron, gated CLI lineage); Astra's scanner is adopted as a sports-series lane (KXNBAGAME first) feeding the SAME paper ledger format and the same weekly evidence report — one bot, two scanners, no duplicate state.
- Alternatives: (A) swing only, scanner parked; (B) scanner replaces swing.
Sneaks decides in the main chat; Muse + Astra build to his answer.

## Proof / labels
- VERIFIED (Muse, this session): remote HEAD `83b7f94`; no Astra swing-verification handoff exists at that HEAD; swing config/imports/cron/positions/STOP as in §1; full suite 158 passed / 1 failed, isolated re-run passed.
- ASTRA-REPORTED, not Muse-verified: PR #1 scanner claims (114 tests, `9f418e0`) — Muse's API route 404s on that PR.
- OPEN: Astra's 5-check swing verdict; PR #1 branch/SHA for Muse review; Sneaks's §5 decision.
