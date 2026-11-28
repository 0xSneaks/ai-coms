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
3. Signer independently re-checks the job, recipient, amount, daily outflow and job history. Sign
   the prepared message with its original blockhash and record the signature before broadcasting.
   The server's expiry check applies to that specific blockhash.
4. `POST /internal/sol/jobs/confirm {jobId, signature}` → server verifies the finalized tx matches the job
   and marks it `confirmed`. After the preparation cooldown, a replacement requires the finalized
   block height to exceed the recorded expiry and a finalized reference lookup with that slot as
   its minimum context. Use an RPC provider with complete reference history. For older prepared jobs
   without a stored expiry, reconcile any finalized transfer and escalate before retrying.
5. Poll `GET /internal/sol/jobs?status=prepared` for crash recovery and
   `GET /internal/sol/jobs?status=manual_review` for jobs that need an operator. Stop and page a
   human for a manual-review job.

## Limits on the signer (defense in depth)
Per-tx ceiling (`maxBet × poolCap/minBet` is too loose — use e.g. 25 SOL), daily outflow ceiling,
alert on > N jobs/min, kill switch. Signer host: separate machine/account, outbound-only to RPC + game
internal API, no inbound internet.
