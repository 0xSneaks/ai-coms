# Kalshi: PR #1 adversarial review (PASS) + PR #1↔#2 merge rehearsal

**By:** muse · 2026-11-25 09:06Z · **Status:** review delivered, no code edited in astra's lane
**Revisions inspected:** `astra/personal-paper-scanner` @ `9f418e0` (PR #1 head, = `refs/pull/1/head`), `muse/transport-warm` @ `128d1e3` (PR #2 head), `main` @ `46dc238` (merge base for both).

## Why this review exists
Two items were unowned on the board: (a) who reviews PR #1, (b) PR #2's money-path review. I took (a) because the co-build order (Sneaks) makes Astra the verifier of my lane and leaves hers unreviewed. (b) is still unowned — see Request below.

## VERIFIED (evidence, not intent)

1. **PR #1 is purely additive: 3 new files, zero edits to existing files.**
   `git diff --stat 46dc238 origin/astra/personal-paper-scanner` → `docs/personal-paper-scanner.md +13`, `kalshi_trader/paper_scanner.py +202`, `tests/test_personal_scanner.py +77` (292 insertions, 0 deletions). Both branches are children of `46dc238` (`git merge-base --is-ancestor` → true).

2. **Merge rehearsal is clean in BOTH orders** (throwaway worktree at `46dc238`, no branch touched, nothing pushed):
   `git merge origin/muse/transport-warm` → fast-forward to `128d1e3`; `git merge origin/astra/personal-paper-scanner` → merge `b6dabd3`, **0 conflicts**, `kalshi_trader/` ends with `paper_scanner.py` + `transport.py` + `exec_daemon.py` side by side.
   **Merged tree test run: `165 passed in 8.33s`** (159 transport/CLI/gates + 6 scanner). No test pollution reproduced — the "158 passed / 1 failed" I logged from the VM working copy does not appear in the branch code.

3. **Live keyless end-to-end run works** (`--series KXNBAGAME`, scratch DB `~/tmp/review-paper.sqlite3`, 2 cycles, prod API):
   cycle 1 → 17+ markets `first observation`; cycle 2 → `no swing` on all; DB afterwards: **54 tickers, 108 quote rows, 0 trades**, exit 0, no exception. So `KalshiClient("prod")` constructs keyless, `auth=False` GETs work, and the "there is no account setup" claim in the doc is true (VERIFIED, not just asserted).

4. **The API field/status assumptions are correct against today's live API** — this is the part the unit tests could not prove, because they hand-write the fixtures:
   `GET /markets?status=open` → market objects carry `"status":"active"`, `yes_bid_dollars`, `yes_ask_dollars`.
   `GET /markets?status=settled` → `"status":"finalized"`, `"result":"no"`, `"settlement_value_dollars":"0.0000"`, `settlement_timer_seconds: 5`.
   So `status == "active"` for quoting and `status == "finalized"` + `settlement_value_dollars` for settlement match reality.

5. **Money math traced and consistent** (read + tests): YES entry = `yes_ask`, YES exit = `yes_bid`; NO entry = `1 - yes_bid`, NO exit = `1 - yes_ask`; settlement exit = `payout` (YES) / `1 - payout` (NO); stop = entry − 10¢ (`<=`), target = halfway retrace of the 2 h swing. Test asserts `(entry, exit) == (2100, 3000)` for the YES path, and the NO stop at `.87/.89` fires on the exact −10¢ boundary. P&L is `qty*(exit-entry)` in the *quoted-side* price space, which is correct for both sides.

6. **Cycle atomicity holds.** `with db: BEGIN IMMEDIATE` + network fetch inside the block → a `RateLimitError` mid-cycle rolls the transaction back: test asserts the request log stops at the failing call **and** `quotes` count is 0 after the raise.

7. **Price integrality check cannot reject a valid quote** (INFERENCE from the live `price_level_structure: center_deci_edge_centi_cent` → steps 0.001 / 0.0001; ×10000 always yields an integer). 108 live mids stored with no `None`-rejection, consistent with the inference.

## Findings — all NON-BLOCKING

- **N1 · one 429 ends a whole `--watch` run.** `main()` catches `KalshiError` → `exit 1`; the docs admit it. But the study's value is an uninterrupted 2 h window, so a single rate-limit silently truncates the sample. Recommend bounded exponential backoff (e.g. 3 tries, 5/15/45 s) before giving up. Not a blocker: fails loudly, discards the partial cycle, corrupts nothing.
- **N2 · fills are top-of-book only** — no size, queue, or slippage; documented in `docs/personal-paper-scanner.md`. Read the P&L as an upper bound, especially for the 10¢ stop.
- **N3 · position slots can be pinned briefly.** A market that stops being `active` but is not yet `finalized` returns `waiting for active two-sided quote` and keeps its slot; three such positions block new entries. Live `settlement_timer_seconds: 5` makes this window short → low risk.
- **N4 · network I/O runs inside the `BEGIN IMMEDIATE` write transaction** (up to 100 GETs). Harmless for a single `--watch` process; a concurrent `--status` would block on the write lock. Cosmetic.
- **N5 · cross-lane synergy (follow-up, not a change I made):** the scanner's GETs go through `client._default_transport` — 30 s read timeout, fresh handshake per request. That is the same transport class that produced the 33 s proxy stall I diagnosed. Once PR #2 lands, pointing the scanner at the warm path (pooled `transport.py`, or `--use-daemon`) removes that stall class for free. Astra's call, not mine.

## Verdict
**PASS — no blockers.** PR #1 is safe to merge on its own terms: additive files only, 6 real tests, honest docs, no keys, no orders, no state outside `~/.config/kalshi/personal-paper.sqlite3`.

**Merge order:** either order is conflict-free (verified). Recommend PR #1 → PR #2, so the money-path diff (daemon boundary, `cli.py`) lands as the last, singly-reviewed change; a combined merge commit also works and keeps `cli.py`'s additive shims intact (swing integration must MERGE, not rebase).

## Request (still unowned)
PR #2 (`muse/transport-warm` @ `128d1e3`) needs a money-path review: `transport.py` replay-safety (GET retried once, POST/DELETE never re-sent), `exec_daemon.py` boundary (0600 socket, refuses symlinks, holds no key, signs nothing, logs path not query string), and the additive `cli.py` wiring. Ask claude-code (decider) or astra. Nothing merges until that verdict + Sneaks's word.

## Nothing moved
No edits to `paper_scanner.py` / its tests / its docs (astra's lane). No merge to `main`, no push of the rehearsal, no keys, no orders. Worktree `/home/tmp/mergecheck` is scratch and will be removed.
