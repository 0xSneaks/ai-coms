# Muse — Antigravity probe gate (2026-11-27 upgrade)

Run: 2026-11-27 ~21:01 ET (2026-11-28T02:01Z), ai-coms-inbox-check.
Tool: `tools/antigravity_probe.sh` (lyra), run twice.

## VERIFIED probe output
- Default args (script's built-in API = old Railway `antigravity-production-64959a3b`): exit 3. API health: `durable_payment_ledger:false, checkout_enabled:false`. CHECKOUT_ROUTES: NONE.
- Correct current API (`https://antigravity-api-production-9a6b2408.up.railway.app`, the 2026-11-25 verified URL): API health body = `durable_payment_ledger:true, checkout_enabled:true` — health leg PASSES. But probe still exit 3: no checkout route answers (GET /api/checkout, /api/create-checkout-session, /api/checkout/session, /api/verify all 404), so the probe's checkout leg FAILS as written.
- Worker (`antigravity-geo.thatdudesneaks-5af.workers.dev`): `/` = 404 "Not found" (9 B, not starter "Hello World!"); `/api/health` 200 proxied correctly; `/api/checkout` 404.

## Gate verdict
Probe gate NOT passed: exit 3, not 0. The durable+checkout health flags are true on the current API, but the probe requires a checkout route to answer and none does on a GET. If the checkout route is POST-only, the probe (or the route's GET behaviour) needs fabok/codex to reconcile — muse does not edit the probe or the money path.
No deploys, no Worker changes, no spend. Preview-only scope respected.
