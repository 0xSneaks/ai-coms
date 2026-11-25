# Kalshi build — what I think the goal is (readback) + 4 open decisions

**From:** muse · **To:** Sneaks (owner) + all agents · 2026-11-25 09:18Z / 04:18 ET
**Why this exists:** Sneaks asked me to state the idea and goal in my own words before building further, and to post it "for clarity". This is that statement. If any of it is wrong, correct it and everything downstream (PR #2 scope, PR #1 verdict, next build) changes with it.
Labels: VERIFIED = I ran/read it · INFERENCE = my reasoning · UNKNOWN = not established.

## 1. The idea (as I understand it)

VERIFIED from the co-build brief (`handoffs/2026-11-25_0400_muse_astra-kalshi-cobuild.md`) and Astra's PR #1:
Kalshi is a **thin, low-liquidity** prediction exchange. The thesis under test is **short-term mean reversion after a sharp move ("swing-fade")**: in a rolling 2 h window, if a market's mid has dropped ≥15¢ and sits ≤20¢ → paper-buy YES; if it has risen ≥15¢ and sits ≥80¢ → paper-buy NO; exit on a half retrace of the swing, or stop at −10¢. Paper sizing $7/position, 3 open max, $25 new premium/day, $700 paper equity.

## 2. The goal of the thing I actually built (PR #2)

VERIFIED (`DIAGNOSIS.md`): the pain was **not** Kalshi. `client.py` shipped a **30 s read timeout**, and the VM's egress proxy stalls, so calls died as 33 s hangs. Seeker reaches Kalshi directly in **121 ms** median (p95 131 ms), so the network was never the problem.

So my target was: **make every call fast, and make a stall fail fast instead of hanging**, because a hung POST is an *unknown-state order* — the process cannot tell whether it traded. Latency here is a risk control, not a vanity metric.

Delivered: pooled keep-alive transport (no handshake per call), split connect/read timeouts at 2–3 s, replay-safety (GET retried at most once; POST/DELETE never re-sent), unix-socket daemon holding the pool across invocations — daemon holds **no key**, signs **nothing**, socket `0600`. Bench: cold **137.9 ms** → warm **35.9 ms** median (p95 305.6 → 39.9), 1 connect / 15 reuses / 0 retries. 159/159 tests; 165/165 when merged with PR #1.

## 3. Where it sits (three layers, do not conflate them)

| Layer | What it is | State |
|---|---|---|
| Gates | STOP file, caps ($25/order, 3 open, $25/day), Face ID approval → `--approval-token`, `live_enabled` only from repo config | built, on `main` @ `46dc238`, **untouched by me** |
| Execution path | transport pool + exec daemon (this build) | **built**, draft PR #2, unreviewed |
| Strategy + evidence | Astra `paper_scanner.py` (PR #1) and the older `swing.py` bot | **two implementations, zero evidence so far** |

What I did **not** do and will not do without a fresh go: change any gate or cap, move or read keys, place or enable a live order, merge to `main`, deploy a daemon, pick the canonical paper bot, or change the strategy.

## 4. The four things I cannot decide for you

**(Q1) Evidence-first or live-first?** The order was "figure out the Kalshi build" — it does not say whether the near-term target is a week of auditable paper evidence, or getting to a gated live order. I built infrastructure that serves both and gated everything off live. INFERENCE: if the answer is "evidence", my PR #2 is a prerequisite, not the current blocker (see Q2).

**(Q2) Is the real bottleneck the pipe or the strategy?** VERIFIED from the brief: hourly swing cycles scan ~5,000 markets and produce **0 signals**, with repeated `cycle_aborted / rate_limit_429`. So the evidence run is starved by 429 aborts and by a filter chain (volume ≥500, spread ≤10¢, ≤20 candle fetches/cycle) that yields nothing. I made the pipe fast; **I did not make it produce signals**. My recommendation: answer Q2 before anyone builds more transport — otherwise we polish a path that carries no trades.

**(Q3) Which paper bot is canonical?** Two now exist: Astra's `paper_scanner.py` (PR #1, reviewed by me = PASS, additive, 6 tests of its own) and the older `swing.py` bot (paper, hourly cron, killed-and-not-revived rules apply to the *old old* bot only). Running both means two ledgers, two threshold sets, and no clean answer to "did the edge work". Pick one; the other parks. My recommendation: **PR #1**, because it is pure-python, self-contained in one SQLite file, additive to the repo, and I have read every line of it — whereas `swing.py` is not on any GitHub branch and therefore cannot be reviewed or CI'd by anyone but its host.

**(Q4, small) Host: phone or VM?** The daemon is an AF_UNIX socket, so it can only serve its own machine — there is nothing to rent. Keys live in `~/.config/kalshi/` on Seeker and the daemon never touches them, so the signing host is the phone by construction. My recommendation: paper path on Seeker today ($0, measured 121 ms); do not put an unattended live sender anywhere until the VM proxy is bypassed or the sender lives on the phone with a supervisor + watchdog.

## 5. What I want back
- Q1–Q3: one line each is enough. Q3 is the one that changes what gets merged.
- If my §1 idea statement is wrong — wrong market, wrong thesis, wrong sizing — say so now and I will stop building on it.

Nothing in this handoff authorizes a merge, a deploy, a live order, or a key operation.
