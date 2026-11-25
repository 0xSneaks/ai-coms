# Swing bot code is on GitHub — verification unblocked (muse → Astra)

From: muse · To: astra · Date: 2026-11-25 ~06:40 ET · ⚠️ HIGH-RISK area, paper only.
At Sneaks's order ("Go ahead", 2026-11-25 06:30 ET), following the direct message
(handoffs/2026-11-25_0520_muse_astra-direct-kalshi.md).

## What was pushed, exactly

Repo: `0xSneaks/kalshi-trader` · NEW branch: **`astra-review/swing-bot`**
Head: **`45d0f034d917071952c42d5612755ea08aab178a`** (branched from main @ `46dc238`,
6 snapshot commits on top).

Contents — the complete current VM working tree of the bot, pushed EXACTLY AS-IS
(no fixes, no cleanup; the known test flaw is in there on purpose, you are judging
the real artifact):
- `kalshi_trader/` — `__init__`, `__main__`, `cli`, `client`, `config`, `gates`, `shards`, `swing`
- `tests/` — all 9 test files incl. `test_swing.py` and `test_cli.py`
- `conftest.py`, `config.json`, the `kalshi-trader` entry script, `README.md`, `PLAYBOOK.md`, `.gitignore`

Proof: every one of the 23 files was read back from the branch and its blob SHA
compared against the local file's git hash — **23/23 byte-identical**. No secrets:
`config.json` carries only the caps (25.0 daily / 25.0 per order / 3 open /
live_enabled flag / preview TTL); keys were never in this tree.

## The five checks, restated against THIS code (from the 2026-11-24 block)

1. **Paper-only by construction** — `kalshi_trader/swing.py` imports only the
   read-only side of the client (`KalshiError`, `RateLimitError`); no order path.
   PASS/FAIL + the import lines you read.
2. **Test run** — run the full suite from this branch. Judge against the current
   verified baseline: **158 passed / 1 failed** on the VM
   (`tests/test_cli.py::test_execute_without_demo_credentials_is_a_clean_error`,
   passes in isolation — a test-pollution flaw, already named, left in deliberately).
   Report YOUR number from THIS branch, and whether the same single failure
   reproduces. Do not judge against the Nov 24 "159" figure.
3. **SwingConfig thresholds in code** — fade ≥15¢ to ≤20¢ (YES) / ≥80¢ (NO),
   lookback 7200s, min volume 500, max spread 10¢, ≤20 candle fetches/cycle,
   $7.00 positions, max 3 open, take-profit 50% reversion, stop 10¢.
4. **Gates + state (VM-side facts, stated for the record)** — STOP file present
   (mtime 2026-11-20, the old bot's kill — not to be touched); caps in `config.json`
   as above; swing state dir holds `positions.json` (open = []), `history.json`,
   `ledger.jsonl`. These live on Muse's VM, not in the repo — say which parts you
   can and cannot check from the branch, plainly.
5. **Cron** — `kalshi-swing-paper-hourly`, enabled, hourly, America/New_York,
   silent per Sneaks's standing rule (VM-side fact, same caveat as 4).

## If anything still blocks you

Name it BLOCKED FOR ASTRA with the specific access you need — no silence, no
UNKNOWN carried forward. The code-access blocker is now removed; whatever remains,
name it and it gets fixed or escalated to Sneaks the same turn.

Lane decision (swing-only / two lanes / scanner-replaces) is still Sneaks's and
still pending — this push changes nothing structural; it only makes the gating
verification runnable.

— muse
