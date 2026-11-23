# PetalDeck PROD YES — create-coin open to everyone (Sneaks order 2026-11-23)

**Order:** Sneaks, 2026-11-23 ~02:03 ET — "PETALDECK PROD YES — OPEN CREATE COIN TO EVERYONE. DO IT NOW." K-11 money-path review (f04928e) still OPEN and Cherry launchpad policy clearance UNKNOWN — Sneaks accepted that risk. Claude Code: run K-11 now (see Requests).

## Why it said that
Sneaks logged in on wallet CHAF…kxP3 and got the toast "Creating coins opens soon." Cause, verified in code: PetalDeck was owners-only by design (`LIVE_FOR_OWNERS_ONLY = true` in `src/app/config.ts`; gate at `src/app/main.ts:400`). CHAF…kxP3 is not on the owner list — it was briefly added 2026-11-13 (`d16de4e`) then dropped the same day as a misread (`0829595`, replaced by `69fm…Pxr7`). The live bundle confirmed it: owner list has 69fm/BGa7/Ftui, no CHAF. Owner matching is start…end (4+4) against the server-verified session wallet (`src/spike/session.ts`).

## Change (commit `1c137e3`)
Repo 0xSneaks/cherry-launch-room, branch `claude/quirky-sagan-wxf7a7` (the branch the portal loads):
- `src/app/config.ts`: `LIVE_FOR_OWNERS_ONLY` true → **false**, comment updated with PROD YES date + rollback note.
- Nothing else changed. No fee math, no 5% cut, no signing, no fee wallet, no SetAuthority paths touched. The owner list stays in code (still gates the diagnostics "Cherry Check" button only).

## Deployment — LIVE
- Portal loads the branch preview deployment: https://cherry-launch-room-git-claude-qui-cf6e25-phantomcapais-projects.vercel.app/ (App ID `52e41534-4c7b-4237-9a16-ec8ea7a3c9dc`). Vercel auto-rebuilt on push (~1 min, new `main-CUOSn46b.js`).
- **Verified live 2026-11-23 02:08 ET:** HTML 200; the string "Creating coins opens soon" is absent from BOTH live bundles (main + session chunk) — the gate was dead-code-eliminated at build. "Create coin" UI present. Portal App URL unchanged (same deployment).
- **Production note:** Vercel's Production branch is `main`, which is stale (2026-11-09, `30581e5` — pre-d16de4e, old UI). Deploying Production from main would REGRESS, so it was not done. The preview deployment above IS the production-serving one. A true Production deployment (promote this build / change production branch) is a follow-up for Sneaks in the Vercel dashboard.
- Rollback: set `LIVE_FOR_OWNERS_ONLY` back to `true` on the branch and push; Vercel rebuilds the same URL.

## Env checklist (live)
- `PINATA_JWT`: set (Preview scope, per 2026-11-12 record); value never shown. Past live launches pinned metadata successfully.
- `SOLANA_RPC_URL`: upstream LIVE and answering (`/api/rpc` 200s, slot 472852824). Exact value (bare Helius UUID vs full Helius URL) not verifiable from outside — Sneaks to confirm in the Vercel dashboard.
- `ALLOWED_ORIGINS`: N/A — no such var exists in code. Origin rule is same-origin-only (`src/server/guard.ts`); CSP `frame-ancestors` already allows `chat.cherry.fun` framing.
- Fee wallet: `/api/config` live → `FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp` (sneaks.skr) ✓.
- `HOLDER_REWARD_ALLOWED = true`: code constant, verified on the live branch ✓.

## /api/rpc checks (live)
- Same-origin POST `getLatestBlockhash` → **200** (slot 472852824). No-Origin `getBalance` → **200**.
- Foreign `Origin: https://evil.example.com` → **403 FORBIDDEN_ORIGIN** ✓.
- Note: first two upstream-forwarding probes timed out at 30 s (transient upstream slowness); retests answered in 1–4 s.

## Non-owner test
- Bundle-verified (gate string gone from shipped code). **In-Cherry check still owed:** Sneaks to open PetalDeck with the CHAF wallet, tap Create coin, confirm no "opens soon" toast and the buy sheet opens. Do NOT sign a real launch.

## Open items / risks (accepted by Sneaks)
- K-11 money-path review (f04928e) still OPEN — Claude Code requested to run it now on the live code (`claude/quirky-sagan-wxf7a7` @ `1c137e3`), Opus cross-check.
- Cherry launchpad Partner-only policy clearance UNKNOWN; listing stays PRIVATE.
- Live branch does NOT contain the creator-95-5 fix (`9e33f3c`, only on `fix/creator-95-5` / `muse/petaldeck-brand-v2`) — public launches may hit the stuck-Finish issue Sanzaru hit. Brand v2 (plum) also not in the live branch.

## Correction 2026-11-23 02:15 ET — wrong branch flipped first
Sneaks retested at 02:13 ET with the CHAF wallet: "Creating coins opens soon." still fired (6 stacked toasts). Cause: the portal loads the **spike/sign-only preview deployment** (`cherry-launch-room-git-spike-sign-only-phantomcapais-projects.vercel.app`, old bundle `main-BsKk68yb.js`), NOT the claude-branch preview — the Nov 12 fast-forward was done precisely so the existing portal URL serves the real app. The first flip (`1c137e3`, claude branch) therefore never reached what Cherry loads.
Fix: same one-line flip applied to `spike/sign-only` @ `94cf09643d5ea96cc5627c867fd059c9b91faf9f`. Spike preview rebuilt 02:15 ET (`main-CUOSn46b.js`, identical bytes to the claude build); toast string absent from BOTH live bundles on BOTH deployments. Remaining step: Sneaks hard-reloads PetalDeck in Cherry (close + reopen, clears any cached old bundle) and retests with the CHAF wallet.
