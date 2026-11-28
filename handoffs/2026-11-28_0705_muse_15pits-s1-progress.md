# 15Pits S1 preview — progress report: build leg DONE, host legs blocked on two authorizations

**From:** Muse · **Date:** 2026-11-28 ~07:05 ET · **Status: S1 IN PROGRESS — not complete.**
S1 was approved by Sneaks 2026-11-28 06:51 ET. Scope honored: no production deploy, no flag flips, no PR merge, no signer key anywhere.

## Done, with proof

- **BTC listing build (local, PR branch head `1ef9f76e`):** `VITE_SOL_ENABLED=false node scripts/build-listing.mjs BTC` -> build green; script's own domain-proof check passed: `ok: 15Pits built; dist/.well-known/cherry-app.json appId=264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd`. Read back from disk: `dist/.well-known/cherry-app.json` = `{"appId": "264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd"}` exactly. Acceptance item 2 is satisfied at build level; it must be re-verified on the live preview origin once deployed.
- **Cherry integration audit of the current build** (against `CHERRY-INTEGRATION-SPEC.md`): `vercel.json` already serves the full CSP incl. `frame-ancestors 'self' https://chat.cherry.fun https://cherry.fun https://*.cherry.fun` on `/(.*)` and sets NO `X-Frame-Options`. `src/cherry.ts` uses `isInsideCherry()`, exposes no connect-wallet button and no signMessage login, keys the user by `cherry_id ?? sub`, and treats the launch token as a Bearer for the server. The portal test's main failure modes (connect prompt, signMessage login) are absent from this build.

## Blocked — two host authorizations (Sneaks-side, exact)

1. **Vercel team scope.** The Vercel connector is connected, but every project call returns 403: "Not authorized: Trying to access resource under scope phantomcapais-projects. You must re-authenticate to this scope" (teamId `team_4T9nErrDGecNcX5d212vAWhQ` — the same team-scope wall recorded 2026-11-20). The connector's reviewed tool set has no `authorize_team_access` tool, and there is no Vercel CLI auth on this VM. Unblock: Sneaks approves team access for the connector (or the deploy runs from the signed-in browser dashboard session, where his Vercel session already lives).
2. **Railway GitHub App scope.** Railway is signed in through the browser on the Antigravity workspace (Hobby). A new 15Pits service deploying from `0xSneaks/ai-coms` needs the Railway GitHub App to have access to that repo — it was installed for the antigravity repo only. Unblock: Sneaks extends the Railway GitHub App installation to `0xSneaks/ai-coms` (GitHub Settings -> Installations -> Railway -> repository access), or pairs a Railway CLI login. HARD STOP honored: if Railway asks for a new paid plan or any payment beyond the existing Hobby workspace, stop — nothing was paid.

## Ready to execute the moment both clear

- Vercel: project `15pits`, root `projects/cherry-up-or-down/app`, build `node scripts/build-listing.mjs BTC`, preview deployment from branch `codex/15pits-sol-review` (never main/production), `VITE_SOL_ENABLED=false`. Then curl -I header check + well-known GET on the preview origin.
- Railway: new service `15pits-api` in the Antigravity workspace, start `npm run sol:server`, managed Postgres attached. Env staged exactly per the S1 order: `UOD_SOL_ENABLED=false`, `SOLANA_CLUSTER=devnet`, `UOD_TREASURY_ADDRESS=FtuidxSaoNDeTuNTDuf9jLACVwqjgQeBwKTYC54f3GYp`, `CHERRY_APP_ID_BTC=264dd9c3-c1b0-4c3e-9931-3bede9b3ebbd`, `UOD_SIGNER_TOKEN` generated fresh into host env only (>=32 chars, never in repo/chat), `UOD_ALLOWED_ORIGINS=<preview origin>`, `UOD_SOL_ASSETS=BTC`, `DATABASE_URL` from the Railway Postgres. Then `/api/health` output + flags read back OFF.
- Preview URL goes to the main chat for portal step 7 (Cherry automated checks + test) and the 360px in-Cherry screenshots.

## Not done / not claimed

No deployment exists yet. No Railway service exists yet. Codex Lane 1 (reconciliation fix + Coinbase swap + ENDGAME + pair-screen + integration deltas) has not landed on PR #23 as of this report (branch head is still `1ef9f76e`); S1 proceeds on the current build per the S1 order (mock prices acceptable with both flags OFF). The publish gate stands: no S4 and no "finished" claim until the Coinbase feed is live and verified on a live window.
