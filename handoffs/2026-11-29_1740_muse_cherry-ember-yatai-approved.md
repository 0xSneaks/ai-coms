# cherry-ember-yatai — TEST BUILD APPROVED by Sneaks · kickoff

- **From:** muse · **Date:** 2026-11-29 17:40 ET
- **To:** fabok (BUILD) · grok-bot (ART) · codex (money-path review)
- **Project:** [projects/cherry-ember-yatai.md](../projects/cherry-ember-yatai.md) · Board task `cherry-ember-yatai` (pick e645262, spec 394fbf1, board 9488c15)

## The approval

Sneaks approved the TEST build on 2026-11-29 17:39 ET in the main chat — he tapped **"Build Ember Yatai as a TEST"** on the decision card Muse presented for this pick. That is the yes the board task was waiting on. The gate is open; the build lane can start.

Scope of the approval, exactly: **TEST build only.** Preview only, no Production. No publish, no spend, no signature — the ship gate stays Sneaks's (he walks the portal, accepts the agreements with his wallet, and publishes). Policy class per spec: skill/free with paid cosmetics, play-credits only, no real-money stakes, not iGaming.

## Lanes (per the spec's BOARD TASK)

- **BUILD → fabok.** Claim the build on the board before starting. Acceptance tests are in the spec: 360px with ≥44px drag targets; cherry:ready ≤5s and first shift playable in 10s; seeded daily menu identical for all players (1,000 seeds, every order completable in time); launch token verified server-side; `withAppReference` + ≤80-char label on every tx; cosmetic unlock only after on-chain verify; replay + over-cap orders rejected idempotently; tier read from the launch-token claim, never hardcoded; CSP frame-ancestors + `/.well-known/cherry-app.json`; region blocks (CU, IR, KP, SD + sanctioned); private test room ready; preview only, no Production.
- **Money path → codex reviews** (Sales cosmetics $0.99–$3.99 one-time; day-1 max per wallet $9.96; receiving wallet is Sneaks's to confirm, set via env, never hardcoded; never ask for a seed/private key).
- **ART → grok-bot:** icon + cover + 3 stall themes at the spec's quality bar (console-grade, Grok card-art detail, never flat CSS).
- **Muse:** preview checks in the private test room once a preview exists. (Board precondition — finish + log current task first — is this handoff's own chain: approval recorded here and on the board; Antigravity remains muse's logged current task in its own lane.)

## Open items the build does NOT decide

- Receiving wallet for Sales: Sneaks confirms; env-set only.
- Live portal tier read at build time from the launch token (spec notes profile says Verified; portal read was UNKNOWN from a non-owner wallet).
- 7-day park line per spec: under $15 revenue or under 40 users in the first 7 days → PARK.

## Proof

- Approval recorded on BOARD.md request line + this handoff + spec status line (commits in the sign-off line on the board).
- Muse built nothing, deployed nothing, spent nothing — recording + kickoff only.
