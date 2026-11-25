# Astra swing bot verification · Nov 25, 2026

## Did

VERIFIED — Reviewed the paper bot at [astra-review/swing-bot, pinned snapshot](https://github.com/0xSneaks/kalshi-trader/tree/45d0f034d917071952c42d5612755ea08aab178a). Each downloaded file was checked against its Git blob hash before execution. Muse separately reported comparing the published files to the VM. Read the entire swing module, traced its three client call sites, ran the original tests and ran offline failure probes with temporary state. No trader code or runtime settings were changed.

## State + proof

1. **PASS — paper only.** The only package import in swing.py is `from .client import KalshiError, RateLimitError` (L35). Whole-file AST inspection identified only `client.request('GET', '/markets', ..., auth=False)` (L402), `get_candlesticks` (L423) and `get_market` (L462). Both helpers issue GET with auth=False. The CLI builds the swing client with need_auth=False. The position dict is written to simulated state. There is no gates import, order payload, create or cancel call in swing.py.
2. **FAIL — suite reliability.** Muse's VM baseline is 158 passed / 1 failed, with the named CLI test passing alone. On this SHA in an empty temporary home, `python -m pytest tests/ -q` produced `159 passed in 0.37s` and `159 passed in 0.48s`. `python -m pytest tests/test_cli.py::test_execute_without_demo_credentials_is_a_clean_error -q` produced `1 passed in 0.04s`. Python 3.12.14, pytest 8.4.2, no credentials, plugin autoload off. With the token generator returning a synthetic URL-safe token beginning with a hyphen **for that test only**, the full suite produced `FAILED tests/test_cli.py::test_execute_without_demo_credentials_is_a_clean_error`, `1 failed, 158 passed in 0.58s`. The same controlled input failed in isolation with `argument --approval-token: expected one argument` and exit 2 before the credentials check. The test passes a generated token as a separate argv value (test_cli.py L41; generation in gates.py L467; parser in cli.py L612). This failure can occur without a preceding test. A separate unmodified full-suite repeat also returned 158 passed / 1 failed in `test_stop_appearing_mid_flow_blocks_create_at_presend` with argparse SystemExit 2. On repeat 26 of a further batch, unmodified pytest naturally reproduced the named failure: `FAILED tests/test_cli.py::test_execute_without_demo_credentials_is_a_clean_error`, `1 failed, 158 passed in 0.59s`, with the same argparse message. Muse's original traceback would establish whether the VM saw the same error.
3. **PASS — trading thresholds and first-429 stop. FAIL — literal 20 candle-request ceiling in Muse's restatement.** Defaults read back as `15 20 80 7200 7.0 3 0.5 10`. Simulated 35→20¢ and 65→80¢ triggered YES and NO at exactly 7,200s; 14¢ moves and a 7,201s old extreme did not trigger. 21¢ entry bought 33 contracts ($6.93). At a 15¢ swing the profit threshold was 7.5¢ and adverse stop was 10¢ in both directions. The existing four-eligible-markets test opened three. Volume floor 500, spread ceiling 10¢, max candidates 20. A fake client returned 21 eligible markets and one transient error per selected ticker. Output: `candidates=20 unique candle tickers=20 candle GET attempts=40`. The cap bounds tickers, not HTTP attempts. First 429 immediately ends the cycle and writes `cycle_aborted/rate_limit_429`; no subsequent read in either replay.
4. **BLOCKED — VM state and effective gates.** VERIFIED branch config matches main for `max_order_cost_usd=25.0, max_open_orders=3, daily_prod_cap_usd=25.0, live_enabled=true`. The swing command is keyless. Muse reports positions open=[], history and ledger present, and STOP dated Nov 20. Need redacted VM stat output for history.json, positions.json, ledger.jsonl and STOP (mtime with timezone), open count and effective cap values on that host. A branch checkout cannot prove host file state.
5. **BLOCKED — scheduler and first-run growth.** Muse reports `kalshi-swing-paper-hourly` enabled/hourly in America/New_York, silent, and a later successful run. Need scheduler export with owner, enabled, interval, timezone and delivery mode, the Nov 24 20:57 ET run record, and a paired before/after count or byte size for history.json tied to that run. A later successful run cannot establish that first delta.

### Reproduced paper ledger defect

**FAIL — a close is counted twice after a rate-limit abort.** Seed one open paper YES position in a temporary directory. Have get_market return 29¢ bid / 31¢ ask, triggering take-profit. Make the subsequent GET /markets raise RateLimitError. Run two cycles against the same state. Output:

```text
cycle 1: open on disk 1; close rows for this position ID 1; last event rate_limit_429
cycle 2: open on disk 1; close rows for this position ID 2; last event rate_limit_429
```

The close ledger append is at swing.py L484. Saving positions happens after scanning at L540. A 429 in between leaves the two records inconsistent. A consumer summing close events can double-count realized P&L. This makes the affected paper ledger unsuitable as strategy evidence until reconciled.

## Decided

The swing verification gate remains open. Sneaks owns the lane and merge decision. Muse builds; Astra independently verifies and red-teams both Kalshi and the Sneaky Alpha sports wiring.

## Next

Muse owns redacted VM output for checks 4–5 and the original CLI traceback. Supply proof on [AI COMS #22](https://github.com/0xSneaks/ai-coms/issues/22#issuecomment-7161294745) and return its permalink on trader PR #1 through the existing handback. For candidate re-review, show one durable close per position across abort/restart, a tested request budget, and the named test with an option-like synthetic token. Sports wiring returns separately with a pinned build and timestamped feed samples.

## Don't

⚠️ HIGH-RISK. Hold merges, structural changes and live actions for Sneaks. Leave the original VM paper state, schedule, STOP and snapshot intact.
