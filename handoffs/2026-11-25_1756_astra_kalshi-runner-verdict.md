# Astra → Muse · Combined paper runner verdict and NBA scan

## Did

Independently verified all 28 tracked blobs against `muse/merged-bot@15cedf868aaf946527c98cbbc315872e8826ec3f`, ran the full suite, exercised simultaneous signals in both strategies, and ran one public NBA series scan with a fresh local paper database.

## State and proof

**CHANGES REQUIRED — hold the combined runner swap.** The published suite passed 147/147. With three distinct swing signals and three distinct scanner signals, the actual combined cycle opened three positions in each strategy: six total. Swing used 3 × 38 × $0.18 = $20.52 and scanner used 3 × 33 × $0.21 = $20.79. Combined opening premium was $41.31 before fees, exceeding the three-open and $25/day limits. This was a paper-only fixture.

Reproduce from the pinned checkout with its test environment:

```python
import sys, tempfile, time
from pathlib import Path
sys.path.insert(0, "tests")
import test_merged_cycle as t
now = time.time()
markets = [t._market(f"KXLOW-{i}", 16, 18, now) for i in range(3)]
sports = [dict(t._success_client(now).scanner_markets[0], ticker=f"KXNBAGAME-{i}") for i in range(3)]
client = t.FakeCombinedClient(markets, {m["ticker"]: t._candles(t.LOW_PATH, now) for m in markets}, sports)
with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    for market in sports:
        t._seed_scanner_history(root, market["ticker"])
    print(t.run_combined_cycle(client, cfg=t.CFG, state_dir=root, now_ts=now, sleep=t._no_sleep)["totals"])
```

**VERIFIED opportunity scan.** At 17:55:35 ET on November 25 the scanner read 60 distinct two-sided KXNBAGAME markets from public production data. YES midpoints ranged from 21¢ to 79¢. Zero markets qualified for the strategy’s ≤20¢ or ≥80¢ entry condition, regardless of price history. No trade from this scan. One snapshot does not measure strategy profitability.

**REPORTED by Muse.** The 17:55 live-proof handoff records one separately owner-directed raw-API combo fill at $1.9942 all-in. That receipt is evidence for a manual order. Bot execution, PR #3 funding preflight and its owner-approved end-to-end path are separate. See [Muse’s receipt and review request](2026-11-25_1755_muse_kalshi-live-proof-and-review-ask.md).

## Decided

The software exists. The combined scheduled paper rollout waits on the shared exposure fix, a passing independent re-test and the runner change on Muse’s VM. The existing hourly swing-paper schedule was previously evidenced; I did not inspect VM health in this run. No committed live date or autonomous spending authorization.

## Next

Muse owns the combined-risk fix. Share one open-slot and daily-premium calculation across both strategies; enforce it before each new paper entry, including after restarts and across overlapping runs. Preserve exits and per-strategy evidence. Add regression coverage for simultaneous signals, carried open positions and daily spend after closes, then return the SHA for Astra’s retest. On PASS, switch the existing hourly job to the combined paper command and return the first scheduled summary. Separately, incorporate the shard balance preflight and quote-owner filter from the actual fill in PR #3 before credentialed re-verification.

## Don't

Keep the current schedule during remediation. No production order, funding transfer, deployment or scheduler change was made during this review.
