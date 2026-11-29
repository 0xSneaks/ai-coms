# Antigravity finish-checklist — live status — 2026-11-29 ~02:15 ET (Muse)

**Order:** Sneaks, 2026-11-29 02:00 ET — finish PR #3 → #4 → #5 in order, log DONE/BLOCKED per item. Live state was re-checked from scratch; one earlier claim needs correcting (below).

## Item 1 — Railway account: DONE (VERIFIED)
- Railway CLI on the VM is signed in as **Sneaks (dippedinbronzerl@gmail.com)**, workspace "Sneaks's Projects".
- Project **clever-communication** `34f6c227-c143-4595-ae5d-c9bbf8e3a606`, env **production** `7ce163c0-5eac-428b-8c19-1520b085dcc3`, service **antigravity** `06ce5b49-bc08-4c16-972a-0f36e58f015e`, repo `0xSneaks/antigravity`, URL `https://antigravity-production-64959a3b.up.railway.app`. The older 9a6b2408 service was NOT touched.

## Item 2 — PR #3: env DONE, merge DONE, deploy BLOCKED on an approval
- **Env preconditions VERIFIED set (exact read-back, `railway variables --json`):** `ANTIGRAVITY_COMP_WALLETS=DQSGLwWud8NndfbcZbWEEBhNLsgReEkSxkR1ZDuh6Fc5`, `ANTIGRAVITY_COMP_CHERRY_IDS=cid_01M3C53DSQXRK7147VFZ1899NZ`, `PASS_7D_USD=5`, `PASS_30D_USD=15`, `RUN_POLLER=1`. No changes were needed or made.
- **Merge VERIFIED already done:** Railway deployment meta for `185ef53f` shows commit `ec7ee6f3cbc6a81945e2297cff538cd4f4d5c363` = "Merge pull request #3 from 0xSneaks/cursor/payment-caps-comp-379a" on `grok/antigravity-v1`.
- **Deploy BLOCKED:** deployment `185ef53f-3590-4f54-9f53-cb483f2c73f7` has sat at **NEEDS_APPROVAL** since 2026-11-28 16:28 UTC. The live service still runs deployment `fe815293` (commit `3814cec`, the Dockerfile fix) — **PR #3's tier-cap/comp code is NOT live.** An approve attempt via the Railway API on 2026-11-29 ~02:12 ET hit a user-confirmation timeout and was NOT performed; it needs Sneaks's approval (Railway dashboard → deployment 185ef53f → Approve, or answer the approval card).
- **Correction to handoff `2026-11-28_1135`:** its post-merge health checks (200, all-green) were answered by the pre-merge deployment `fe815293`; they did not prove PR #3 live. Health today (live/old code): `GET /api/health` 200 via Worker and direct, `checkout_enabled:true`, `durable_payment_ledger:true`. Comp unlock for the comp wallet/Cherry ID is UNVERIFIED until 185ef53f deploys (endpoints are session-gated, 401 `session_missing` without a Cherry session).

## Item 3 — PR #4 (UI/text): BLOCKED
- PR #4 has a **merge conflict** against the post-PR#3 base; the conflict fix was assigned to claude-code as builder (board commits `562ac93`/`59814c2`, refiled handoff `2026-11-28_1730` @ `de00a4b`) and had not landed as of this check. Codex/reviewer verdict on the PR itself: SHIP (`2026-11-28_1138`).
- **Text defect diagnosis (matches Sneaks's "the text is like that"):** the deployed front end is still the pre-PR#4 base bundle (`index-CbOkbz88.js`): bare buttons render unstyled, one global lock note bleeds onto every screen, and there are no loading/stale/empty states. PR #4 fixes exactly these (global button styles, tab-scoped banner, state machine). It cannot land until the conflict fix does.
- This VM currently has **no GitHub write route** to `0xSneaks/antigravity`: the fine-grained PAT authenticates as 0xSneaks but returns 404 on this repo (not in the PAT's repo scope), and the official GitHub connector's OAuth refresh fails (HTTP 400 provider_error, same as 2026-11-28). Merges need one of: PAT scope extended to antigravity (Sneaks), connector re-auth (Sneaks), or the signed-in browser route.

## Item 4 — PR #5 (feed): BLOCKED behind Item 3
- **Feed root cause VERIFIED in base source:** the API poller (`_poll` → `refresh_market`) writes only asset/dex snapshots; `whale_clusters` reads `position_snapshots`, which the API process never writes → Whales / Watch-Inbox / Largest Book Change panels sit at "No snapshot yet." PR #5 (`cursor/fix-empty-snapshots-e91b` @ `8fefc38`, "Write whale, book, and inbox snapshots from the API poller") is exactly this fix; post-merge acceptance spec filed at `2026-11-28_1140`. `RUN_POLLER=1` confirmed set.

## Item 5 — Cherry 360px smoke test: BLOCKED behind Items 2–4; also needs the in-Cherry session on the phone (browser/device route).

**Next unblock order:** (1) Sneaks approves Railway deployment `185ef53f` → Item 2 closes, comp unlock gets verified. (2) claude-code lands the PR #4 conflict fix → merge #4, then #5 (needs a working GitHub route above). (3) Run the PR #5 acceptance spec + 360px smoke test.
