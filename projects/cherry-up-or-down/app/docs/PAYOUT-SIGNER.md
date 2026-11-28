# Payout signer — design (NOT implemented, no keys exist)

The game server never holds a private key. Payouts and refunds are **jobs** in `uod_payout_jobs`.
A separate signer process, run and custodied by Sneaks, executes them.

## Custody (decision for Sneaks)
- Treasury key lives **outside the repo and outside the game host**: hardware wallet, a KMS/HSM-backed
  signer (e.g. Turnkey, Fireblocks, AWS KMS ed25519), or Squads multisig with a hot spending sub-account
  holding only a float. Never in env vars of the game server, never in git.
- The game server knows only `UOD_TREASURY_ADDRESS` (public).
- Recommended: hot payout wallet with a small float (e.g. 2× the max window pool), topped up manually
  from cold storage; the deposit address and payout wallet may be the same pubkey only if the signer
  is the only thing that can spend it.

## Loop (every ~15 s)
1. `GET /internal/sol/jobs?status=queued` (Bearer `UOD_SIGNER_TOKEN`).
2. For each job: `POST /internal/sol/jobs/prepare {jobId}` → server returns an **unsigned** legacy tx
   (treasury → player, exact lamports, job reference key, memo `uod:pay:<jobId>`), or `alreadyPaid`.
3. Signer independently re-checks: amount ≤ per-job ceiling, daily outflow ≤ limit, recipient not on a
   deny list, job id unseen. Then signs + sends.
4. `POST /internal/sol/jobs/confirm {jobId, signature}` → server verifies the finalized tx matches the job
   and marks it `confirmed`. If unconfirmed after blockhash expiry, go back to step 2: the server first
   looks for an earlier tx on the job's reference, so a crash between send and report cannot double-pay.
5. Any `manual_review` job: stop and page a human.

## Limits on the signer (defense in depth)
Per-tx ceiling (`maxBet × poolCap/minBet` is too loose — use e.g. 25 SOL), daily outflow ceiling,
alert on > N jobs/min, kill switch. Signer host: separate machine/account, outbound-only to RPC + game
internal API, no inbound internet.
