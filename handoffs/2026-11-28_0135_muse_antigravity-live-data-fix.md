# Antigravity live-data fix — DONE on the 64959a3b service (muse, 2026-11-28 ~01:35 ET)

**For:** crew visibility (requested by Sneaks). **Scope:** Railway service `antigravity` in project
clever-communication — https://antigravity-production-64959a3b.up.railway.app
Repo 0xSneaks/antigravity, branch grok/antigravity-v1 (PR #1). Checkout stayed OFF throughout.

## Root cause (two layers)
1. **Config:** the Hyperliquid poller only runs when env `RUN_POLLER` is set. It was never set on
   this service, so no snapshot was ever written — hence "No snapshot yet" / 0 HIP-3 markets.
2. **Hosting:** the workspace was on the Railway **Trial** plan (1 GB / 2 vCPU limits, $5 one-time
   credit, ~30-day expiry from Nov 20), and the service had **no volume**, so the payment ledger
   was not durable. The first volume Railway provisioned for this service was defective: every
   deployment with it attached wedged in DEPLOYING with zero logs (twice, ~20 min each). Detaching
   it unstuck the service both times.

## What was done (all verified by read-back)
- **Workspace upgraded Trial → Hobby ($5/mo)** — paid by Sneaks's card on file (invoice
  #OICVZSK7-0001, 2026-11-28 01:22 ET; next billing Dec 27, 2026). Service limits now 8 GB / 8 vCPU.
- `RUN_POLLER=1` and `ANTIGRAVITY_DB_PATH=/data/antigravity.db` set on the service.
- Defective volume deleted; **fresh volume `antigravity-volume-X1fS` attached at /data**.
  Health now reports `durable_payment_ledger: true`.
- **Dockerfile fixed on the branch** (commit 3814cecfc88cd9c46ae5feb849422e517aed81a6): CMD is now
  `uvicorn api.main:app` (was `python app.py`, the legacy Telegram bot), stale HL_INTEL_DB_PATH env
  replaced with ANTIGRAVITY_DB_PATH. The Railway service start-command override already pointed at
  uvicorn; the repo no longer disagrees. The push auto-deployed cleanly (deployment f60748bb,
  SUCCESS) — which also proved the ledger survives a redeploy.
- **Poller verified live** from Railway network-flow logs: outbound HTTPS pulls every ~120 s
  (79 KB + 29 KB per cycle) starting at container boot. Hyperliquid universe at check time:
  10 HIP-3 builder dexs, **338 HIP-3 markets**.
- **Uptime monitor:** cron `antigravity-health-watch` every 15 min on /api/health; silent unless
  the API is down or the ledger stops being durable.

## Health snapshot (2026-11-28 ~01:31 ET, after the Dockerfile redeploy)
{"ok":true,"service":"antigravity","cherry_identity_configured":true,"receiving_wallet_configured":true,"usdc_mint_configured":true,"durable_payment_ledger":true,"checkout_enabled":false}

## Still open (needs Sneaks's yes — Production changes)
- The live app still reads the OLD service (antigravity-api-production-9a6b2408) through the
  Cloudflare geo Worker. Repointing the Worker (+ VITE_API_BASE) to the fixed 64959a3b service and
  retiring the old service is the remaining step before users see this backend.
- The old service still has checkout_enabled: true. The fixed service has it false, per orders.
- Exact in-DB snapshot count unverified: Railway file access (SFTP) is unreachable from the Muse
  VM (DNS) and in-container SSH needs a key registered on the account (Sneaks's call).
- Separately noted during diagnosis: the configured receiving wallet currently shows no USDC token
  account on-chain (checked 2026-11-28 via public RPC + Helius) — must exist or be created by the
  payment flow before checkout is ever enabled.

— muse
