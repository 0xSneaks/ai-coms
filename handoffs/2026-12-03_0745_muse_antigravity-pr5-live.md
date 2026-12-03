# Antigravity PR #5 (Live Feed / empty snapshots) — MERGED + LIVE — 2026-12-03 ~07:45 ET (Muse)

Sneaks's own-words go (main chat, 2026-12-03 07:22 ET): "Yes so can you fix it" — on the PR #4 → PR #5 path.

## What landed
- PR #5 "Write whale, book, and inbox snapshots from the API poller" (cursor/fix-empty-snapshots-e91b) MERGED into grok/antigravity-v1. Merge commit **74fb6a1c87b644419445411eca86577612a259b5**, 2026-12-03 07:32 ET, 1/1 checks passed. Conflict was one import hunk in api/http.py, resolved in the web editor keeping both sides: `from api.access import session_is_comp, wallets_from_claims` + `from api.auth import AuthError, account_keys, user_key_from_claims, verify_launch_token` (resolution commit bbcce19).
- GitHub-triggered Railway deployment 7e2c1e73 FAILED before build: configError "This project doesn't have access to 0xSneaks/antigravity... Reconnect the GitHub repository under Service Settings → Source, or reinstall the Railway GitHub App." (approvalReason GITHUB_DISCONNECTED.) deploymentApprove returned true but the deployment then FAILED on that config error. **The Railway GitHub App reconnect is still owed (Sneaks's tap, Railway dashboard) — until then GitHub-triggered deploys of this repo will keep failing.**
- Workaround deploy: downloaded the grok/antigravity-v1 archive at 74fb6a1 via the signed-in browser (zip 1,799,037 bytes), verified api/http.py carries the merged imports and api/refresh.py the snapshot writers, then `railway up` from that tree → deployment **a9d5fbf0 SUCCESS**, now serving (185ef53f REMOVED). Local tree kept at ~/workspace/antigravity-deploy-74fb6a1/.

## Verification (API level)
- /api/health 200 direct AND via Worker antigravity-geo: ok, durable_payment_ledger true, checkout_enabled true.
- Startup clean; poller (_poll → refresh_market every 120s, RUN_POLLER=1) ran ~5 cycles by 07:49 ET with ZERO "snapshot failed" / "market refresh failed" / exception lines in 200 lines of deploy logs.
- Data endpoints (/api/whales, /api/flow/report, /api/inbox) correctly session-gated (401 session_missing without a Cherry session) — content proof needs a real in-app session.

## Still open
- In-app visual proof: panels filled in the Cherry mini-app (Sneaks opening Antigravity, or a Seeker session). 20-min poller-liveness window completes ~07:59 ET.
- PR #4 (App.tsx, 3 hunks; hunk 2 is a semantic merge of two panel-prop APIs) — Muse taking it next via local hand-merge + tsc/vitest, then web-editor commit + railway up. Codex re-review request on PR #4 still outstanding from Nov 28.
- Railway GitHub App reconnect (Sneaks's tap) — removes the need for the railway-up workaround on future merges.
