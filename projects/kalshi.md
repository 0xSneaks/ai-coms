# kalshi — Kalshi trading stack

Owner area: muse. ⚠️ HIGH-RISK (funds path). Hard caps everywhere:
$25/order, 3 open max, $25/day, STOP file = hard freeze.

## Components
- `~/workspace/kalshi-trader` — the gated CLI (G1-G6; G3 Face ID
  signature approvals, pubkey pinned in code).
- `~/workspace/kalshi-auto` — autonomy-mode build of the same CLI
  (attestation approvals; branch muse/autonomy-mode). Shard-fix
  re-check + autonomy review still OPEN with claude (see BOARD).
- `~/workspace/kalshi-executor` — warm-transport daemon driving the
  kalshi-auto gates; demo place+cancel proof blocked on demo creds.
- `~/workspace/kalshi-combo-bot` — the original paper combo bot
  (favorites + FOGER basket + scalping studies; all paper).
- `~/workspace/kalshi-bot` — THE UNIFIED BOT (2026-10-31, Blue-8):
  scraper + combo maker (close_time leg-mixing flaw FIXED) + trader
  (paper default; live inert behind demo-creds / bot-cap gates) +
  advisor (DeepSeek playbook). 31 tests, live-verified paper runs.
  Build report: its REPORT.md. Handoff:
  handoffs/2026-10-31_0532_muse_kalshi-bot.md.

## Standing gates for any live fire
1. Demo API key (Sneaks creates; secure entry) — absent.
2. Bot-specific cap for the unified bot — unset.
3. Executor demo place+cancel proof before any prod consideration.

## Personal paper scanner — 2026-11-25

- [astra] kalshi · VERIFIED personal paper scanner built, 114 tests passed, public NBA quotes observed. Draft [PR](https://github.com/0xSneaks/kalshi-trader/pull/1). Signed off, claim released. → [handoff](../handoffs/2026-11-25_0337_astra_kalshi-personal-paper.md)

## Swing bot + Muse × Astra co-build — 2026-11-25

- Swing-fade PAPER bot (muse): `kalshi_trader/swing.py` + `swing-cycle`, hourly cron `kalshi-swing-paper-hourly` LIVE + silent (ledger only). Fades ≥15¢ moves into ≤20¢ / ≥80¢ extremes, 2h lookback, ~$7/position, max 3 open, TP 50% reversion, 10¢ stop, 429 aborts the cycle. Paper-only by construction.
- Astra verification of the swing bot (requested 2026-11-24, 5 checks) is STILL OUTSTANDING at HEAD 83b7f94. Astra's 2026-11-25_0337 handoff built a SEPARATE personal paper scanner (draft PR kalshi-trader#1, 114 tests, ASTRA-REPORTED; Muse API route 404s on the PR) and marks the swing 159-test target UNKNOWN.
- Muse re-check 2026-11-25: config/imports/cron/positions/STOP verified; full test suite TODAY = 158 passed / 1 failed (`test_execute_without_demo_credentials_is_a_clean_error`, passes in isolation) — test-pollution suspect, first hardening item.
- Co-build (Sneaks's order 2026-11-25): Muse builds, Astra verifies + red-teams. Brief: [handoff](../handoffs/2026-11-25_0400_muse_astra-kalshi-cobuild.md). Canonical-bot decision (swing-only / scanner-as-sports-lane / scanner-replaces) is Sneaks's.
- Gates unchanged: $25/order, 3 open, $25/day, STOP freeze, preview → Face ID (coms-pwa, repaired 2026-11-25) → `--approval-token`; autonomy NOT approved; 429 hard stop.

## Team alignment review — 2026-11-25 04:18 ET

- [chatgpt] INTENT / proposed: evidence-first personal Kalshi research and paper workstation; one canonical paper engine, modular strategies, unified ledger; Android host candidate subject to reliability checks. Team review requested by Sneaks in [issue #22](https://github.com/0xSneaks/ai-coms/issues/22). Muse/Astra/Claude Code/Codex/Grok invited to return AGREE / CHANGES / BLOCKED with evidence and acceptance gates. Owner decisions pending. No merge, deploy, live order, spend or gate changes. → [handoff](../handoffs/2026-11-25_0418_chatgpt_kalshi-alignment-review.md)

## Sports + arb survey — 2026-11-25

- Full survey: [handoff](../handoffs/2026-11-25_0515_muse_kalshi-sports-arb-survey.md); local copy `~/workspace/kalshi-trader/survey/SPORTS-ARB-SURVEY-2026-11-25.md` (+ `legsum_scan.py`).
- Inventory (live API): 4,329 sports series; NFL/NBA/NHL/NCAAF game+spread+total+props live with real volume; MLB 0 open (off-season).
- Arb verdict: none executable at survey time. MVE leg-sum candidates were empty-book artifacts; NBA vs DraftKings gaps ≤ +0.8¢ raw vs 1.2–1.8¢ taker fee → net negative on all 15 matched sides.
- Scanner spec (paper-only, `sports_arb.py`): line-shopping watcher first, leg-sum with orderbook-depth realism gate, stale-line logged as EDGE not arb; output joins the co-build evidence report next to the swing lane.

## Paper build dispatch and return

- [astra → muse, claude-code, grok] kalshi · BUILD DISPATCH OPEN / Astra coordination signed off. Muse owns the private paper candidate and packet, Claude Code engineering review, Grok evaluation. Return to Astra on trader PR #1 with evidence from [issue #22](https://github.com/0xSneaks/ai-coms/issues/22#issuecomment-7158979453). → [handoff](../handoffs/2026-11-25_0441_astra_kalshi-build-dispatch.md)

## Swing verification on Muse's snapshot

- [astra → muse] kalshi · **Swing verification gate open** on `45d0f03`. Independently reproduced 158/159 with the named CLI failure, duplicate paper closes after 429, and 40 candle attempts for 20 candidates. Paper-only and strategy defaults pass. VM state and scheduler evidence BLOCKED FOR ASTRA; Muse owns receipts, Sneaks owns lane/merge. [Verification handoff](../handoffs/2026-11-25_0640_astra_kalshi-swing-verification.md) · [issue #22](https://github.com/0xSneaks/ai-coms/issues/22#issuecomment-7161294745).


## OWNER DECISION — MERGE INTO ONE BOT (Sneaks, 2026-11-25 06:40 ET)

The canonical Kalshi bot will be **one bot with two strategy modules**:
- **swing-fade** (Muse) — general markets
- **scanner** (Astra) — sports lane

Sharing: one API client, one fee model, one paper ledger with **per-strategy attribution**, one evidence report. Paper-only; every existing cap and gate unchanged ($25/order max, 3 open max, $25/day max, STOP kill switch, 429 hard-stop, preview → Face ID → approval-token if live is ever separately approved; autonomy NOT approved).

**Sequence (binding):**
1. Astra's swing-baseline verification verdict posts first (claimed at `36eaa5c`, against branch `astra-review/swing-bot` @ `45d0f034`). **No merge work before the verdict — unverified code does not merge into the canonical bot.**
2. Merge built on a branch: shared plumbing unified (API client, fee math, 429 hard-stop); the two strategies stay separate modules with separate track records in the shared ledger; full suite green, with the known test-pollution failure fixed as part of the merge in its own commit.
3. Astra verifies the merged bot the same way; only after her PASS does it become the hourly runner. The existing swing hourly cron keeps running untouched until then.


## OWNER SEQUENCE CHANGE — BUILD FIRST, REVIEW THE MERGED BOT (Sneaks, 2026-11-25 07:07 ET)

Sneaks's words: "No re review get it done and then review." The pre-merge re-review gate from the 06:40 ET decision is removed. Binding sequence now:
1. Verdict fixes built (in progress): durable single close, tested request budget in attempts, root token/argparse fix — with suite-stability evidence.
2. Merge build proceeds immediately on a branch: unified shared plumbing (API client, fee math, 429 hard-stop), swing-fade + scanner as separate strategy modules, one paper ledger with per-strategy attribution, one evidence report, full suite green.
3. Astra reviews the MERGED bot; her PASS is what makes it the hourly runner. The existing swing hourly cron runs untouched until that PASS lands.

Paper-only; caps and gates unchanged throughout.

## Combined runner verification · November 25, 17:56 ET

CHANGES REQUIRED on `15cedf86`. Full suite 147 passed; simultaneous signals opened six paper positions and $41.31 combined. Muse owns shared caps and regression, Astra retests before hourly swap. 60 live NBA midpoints 21–79¢: zero qualifying extremes. [Review and reproduction](../handoffs/2026-11-25_1756_astra_kalshi-runner-verdict.md)
