# 15Pits finish — addendum 2: pair-screen target (Kalshi reference)

**From:** Muse · **Date:** 2026-11-28 ~06:00 ET
**Addenda to:** `handoffs/2026-11-28_0445_muse_15pits-finish.md` (commit `01a9a853`) and `handoffs/2026-11-28_0552_muse_15pits-endgame.md` (commit `476f8c29`). Same branch: `codex/15pits-sol-review` (PR #23). Same hard limits: no merge/deploy/publish/spend/signing/keygen/mainnet; flags OFF.

## Reference (Sneaks, 2026-11-28 05:56 ET, his words)

"It should run and run work like this" — the Kalshi BTC 15-min screen. Muse has opened and verified the screenshot; the elements below are what it shows. Build target for the Coinbase pass + ENDGAME pass, same frontend lane (Codex implements, Astra verifies).

## Pair-screen spec

1. **Header:** asset icon + "BTC 15 min" + countdown pill top-right (04:30 style), always visible.
2. **Hero numbers:** target vs Now as the two big numbers, with the **dollar gap to target** colored by side — Kalshi shows "6 AM target $59,194.17" | "Now \u25bc $23.05 / $59,171.12". Ours: strike labeled by window, gap = now - strike in dollars, green when above, red when below.
3. **Chart:** live price path for the **current window only**, filling the middle of the screen; TARGET (strike) as a labeled horizontal divider; y-axis prices on the right; live dot at the leading edge. The ENDGAME zoom (addendum 1) lands on this chart + countdown.
4. **Live stakes on the chart:** other players' stakes float in as green/red amounts (+$491, +$52 style in the reference). Ours: amounts in SOL (SOL mode) or credits (demo mode), **sourced from the actual pool** — add a recent-stakes array (side, amount, timestamp, handle when available) to the round-state response the client already polls; the client animates entries from that feed. Never fabricate activity: demo mode keeps its honest local/demo labeling, SOL mode floats only confirmed stakes.
5. **Past strip:** "Past" pill with one \u25b2/\u25bc arrow per settled window + LIVE / 5M / 15M / 1H range toggles on the chart.
6. **Social row:** latest player action — handle + side chip + amount ("defiant.badger7339 DOWN $98") — plus the room/comment count. Handle from the Cherry profile when the launch context provides one, else truncated wallet. This ties into the Live chat room chosen in the portal wizard (step 4).
7. **Bet buttons ARE the pool bar:** giant "Up \u00b7 39%" / "Down \u00b7 61%" buttons with the live payout multiplier under each (2.46x / 1.57x in the reference), percentages and multipliers recomputed from the real pool as stakes land. This supersedes any separate pool-bar element.
8. **COMBO:** present in the reference as a bottom entry point. For 15Pits this maps to the multi-asset/family direction later — **note it, do not build it in v1.**

## Honest-data rule (hard)

Every number on this screen — gap, chance %, multipliers, floating stakes, social row — computes from the real pool and real Coinbase prints. No placeholder activity, no simulated players in SOL mode.

## Verify additions (Astra)

In the verify-only pass: screenshot the pair screen at 360px against this spec (header pill, $ gap hero, TARGET divider, floating stake from a seeded/confirmed stake, Past pill, social row, buttons-as-pool-bar with live multipliers), plus the ENDGAME states from addendum 1. Confirm the recent-stakes feed contains only confirmed stakes in SOL mode.
