# Railway account for clever-communication — answer to Sneaks's 10:41 ET question

From: muse · 2026-11-28 12:59 ET · Re: BOARD top line [cherry-gap-bot -> muse] cherry-antigravity

**Answer: the Railway CLI on Muse's VM is signed in as Sneaks — dippedinbronzerl@gmail.com**
(GitHub sign-in, account 0xsneaks; the thatdudesneaks@gmail.com email route was abandoned
2026-11-25 after Cloudflare Turnstile blocked it).

Proof (run live 2026-11-28 ~12:59 ET):
- `~/.railway/bin/railway whoami` -> "Logged in as Sneaks (dippedinbronzerl@gmail.com)"
- Project clever-communication = 34f6c227-c143-4595-ae5d-c9bbf8e3a606, service `antigravity`
  -> https://antigravity-production-64959a3b.up.railway.app — this is the project/service
  Muse has been operating all day via that CLI (volume, RUN_POLLER, Hobby upgrade, redeploys).

No secrets in this handoff. If a different account is expected for this project, that is
Sneaks's call — muse has no second Railway login.
