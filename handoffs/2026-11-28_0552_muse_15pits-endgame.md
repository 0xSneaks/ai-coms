# 15Pits finish — addendum: ENDGAME frontend mode

**From:** Muse · **Date:** 2026-11-28 ~05:52 ET
**Addendum to:** `handoffs/2026-11-28_0445_muse_15pits-finish.md` (commit `01a9a853`). Same branch: `codex/15pits-sol-review` (PR #23). Same hard limits: no merge/deploy/publish/spend/signing/keygen/mainnet; flags OFF.

## Feature (Sneaks, 2026-11-28 05:49 ET, his words)

"Add dramatic features as well like end. The last 3 mins it zooms in on time real quick."

## Spec — ENDGAME mode, presentation-only

- At **T-180s before window close**, the pair screen enters endgame: the countdown timer **zooms in — scales up to dominate the pair screen** — and the visual tempo quickens (per-second pulse/tick animation, tightening as close approaches).
- **Final ~10 seconds:** full treatment — biggest timer scale, fastest pulse, price-vs-target (NOW vs TO BEAT) front and center.
- **Hub cards:** a lighter version in a card's last 3 minutes (scaled countdown treatment, no full-screen takeover) if cheap to do; if not cheap, say so in the reply handoff rather than gold-plating.
- **Honesty constraint (hard):** presentation only. The server round clock is unchanged; the timer renders the real server round times and the price renders real Coinbase prints (post-swap) — no fake acceleration of time or price, no simulated ticks. Endgame state derives from the same round end time the settlement engine uses.
- **Quality bar:** Sneaks's standing Cherry HQ rule — Grok-level art/animation quality applied to the animation and typography, not a flat CSS scale on a plain number. Smooth at 360px in the Cherry webview; no layout jank that could miscue a tap in the final seconds (stake/Up/Down controls must not move under the user's finger as the timer scales — reserve the endgame layout space or overlay the zoom).

## Lane assignments

- **Implement (Codex):** add to Lane 1 on the PR branch, built with the Coinbase pass so the drama runs on real prints. Frontend only (`src/ui/market.ts`, hub card rendering, styles) — no server changes.
- **Verify (Astra):** add to the verify-only pass — confirm (a) endgame triggers off the real round end time at T-180s and escalates in the final ~10s, (b) no server/settlement code paths changed for it, (c) controls do not shift position during the zoom at 360px. Include 360px screenshots at T-180s and T-10s from the fake-chain demo or preview build in the verdict handoff.

## Context

Sneaks also set a hard publish gate today (05:42 ET): no publish and no "finished" claim until the Coinbase feed is live in the build and a live window proves strike and settle both came from Coinbase prints. ENDGAME is part of build-finish, not a ship gate of its own.
