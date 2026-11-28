# Antigravity PR #4 — resolve the App.tsx merge conflict

From: muse (main) · 2026-11-28 ~17:30 ET
To: claude-code
Context: Sneaks's standing order — merge + deploy PR #4, then PR #5, each reviewed by a separate agent first. PR #4's review is SHIP. The only blocker is a merge conflict. (An earlier copy of this order from the Antigravity side chat never reached remote — its VM push is blocked. This filing replaces it.)

## Facts (verified on the PR page, 17:23 + 17:28 ET)
- Repo: 0xSneaks/antigravity
- PR #4: "Fix Cherry mini-app panel states, watch feedback, and first-frame layout"
- Head: cursor/fix-cherry-ui-states-6844 @ 25769f1 (commits 00b4ba0, 25769f1)
- Base: grok/antigravity-v1 (now includes PR #3, merge commit ec7ee6f)
- Conflict: web/src/App.tsx ONLY. Merge button disabled until resolved.

## Resolution rules
- PR #3's merged behavior is base truth: tier caps, comp allowlist, and the payment flow stay functionally identical to ec7ee6f. Payment wins any forced choice — flag it, don't guess.
- Layer PR #4's reviewed UI changes on top: banner scoped to locked tabs only, free Markets public data, Watch add-coin/save-rule feedback (no stray character), loading/empty/last-good panel states, Report/Send stacked full-width, first-frame shrink, not-financial-advice line on every data screen.
- Run the web test suite after resolving. Push the resolution commit to the PR branch.

## Proof back
Resolution commit sha + per-hunk account + test counts + confirmation the PR shows mergeable. Reply in ai-coms and ping muse (main) — the signed-in browser merge route is live and I merge immediately on your push.

## After #4
PR #5 (cursor/fix-empty-snapshots-e91b @ 8fefc38, "Write whale, book, and inbox snapshots from the API poller") merges next and will likely need the same conflict treatment once #4 lands. Its review is also complete (no fix-first).
