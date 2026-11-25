# 0x Sneaky Alpha

_Fork of Agora (repo `0xSneaks/Agora`), rebranded app on Sneaks's Solana Seeker (package com.sneaks.ai). Web port: `0xSneaks/0x-sneaky-alpha` on Vercel (production https://0x-sneaky-alpha.vercel.app). Muse drives the phone app through the Seeker bridge (seeker.7ohstore.shop, 13 MCP tools)._

## Status — 2026-10-24 (muse audit, VERIFIED live)

- Bridge: works (HTTP 200, tools respond). Full audit: `handoffs/2026-10-24_1950_muse_sneaky-alpha-audit.md`.
- Models: 35 listed · 14 work · 20 fail · 1 not a chat model. Working lanes: Gemini 3 Flash (Google), OpenRouter free router, Nemotron 3 Ultra + North Mini Code (OpenRouter Free custom). Coding = North Mini Code (code test PASS).
- Broken lanes: OpenCode Go, Groq/Groq Direct (all), most Ollama (except GPT-OSS 120B), Qwen on every lane. Several passed on 2026-10-17 and fail now — provider config/key degradation or the known dot-ID bug.
- android_identity tool broken ("Server is not running"); rish itself is alive (uid=2000 shell verified).
- Default-model reporting inconsistent: agora_models says Nemotron Ultra; default asks answered as Gemini 3 Flash / Flash Preview.
- GLM/Z.ai absent by design (dropped 2026-10-19, security). Do not re-add.

## Expansion (2026-10-24 orders)

- JOB 1 (use what's there): prep done — GitHub MCP is remote and fits; Helius MCP is local-stdio only (no remote endpoint) and includes a transfer tool (gated). MCP/Tasks/Loops/backup settings live in app-private storage; Muse cannot write them from Termux. Needs Sneaks's in-app taps or a WebUI admin-routes build. Hourly token task needs Sneaks's watchlist.
- JOB 2 (kill Termux dependence): Tailscale checklist + muse-mailbox DESIGN done (workspace sneaky-alpha-expansion/). Build gated on Sneaks (Vercel project, secrets, app Loop).
- JOB 3 (Vercel parity): 31-row gap table done. Headline: MCP UI, memory UI, web search UI, branching and own-format import/export ALREADY exist in web; the real #1 gap is .agora backup import. Scheduled tasks via Vercel Cron = ASK SNEAKS FIRST (flagged, not proposed).


## Fix-all pass — 2026-10-24 ~22:06 ET (muse, Sneaks's "fix all of it, in audit order")

Full record: `handoffs/2026-10-24_2206_muse_sneaky-alpha-fixes.md` (same content as workspace FIXES.md).

- **Failing models — root-caused, lane by lane** (real provider error text via phone-side diag harness): OpenCode Go = no Go subscription (403, spend gate); Ollama paid models = free-plan 402 paywall; Groq Direct / TestQ / ProbeQ = `invalid_api_key` (dead keys; no replacement key exists on the VM); built-in Groq Qwen = VALID key but Groq free tier caps 7k input-tokens/min vs the app's ~19.1k-token request; MiniMax M3.1 :free retired 2026-10-22 (paid variant exists); Inkling ×2 = OpenRouter harness restriction (unfixable upstream); built-in Google Gemini 3.8 = lane hangs (110s, no payload) while Google Direct completes in ~46s. **OpenRouter had an upstream OUTAGE ~21:55 ET tonight** — Ultra/North/Lightning/router hang; prefer Gemini 3 Flash (Google) or GPT-OSS 120B (Ollama) until it recovers.
- **android_identity — NOT broken.** Re-tested 3/3 uid=2000(shell). Audit failure was the known first-rish-call-after-idle flake (same as 2026-10-17).
- **Default-model mismatch — explained, no bug:** bridge server DEFAULT_MODEL (patched to Gemini Flash Preview 2026-10-24) vs app DataStore `selected_model` (Nemotron Ultra) are two different defaults (Blue-3 code read).
- **GitHub MCP — blocked on ONE human step, code-verified:** app has no MCP OAuth, no MCP API route, no WebUI MCP page, no deep-link write path (Blue-3). Only Settings UI or a human-approved .agora import can add it, and it needs a Bearer PAT in the header field. Config fully staged (name GitHub, `https://api.githubcopilot.com/mcp/`, Streamable HTTP, Authorization header). Muse will not create/route the PAT through another model (Sneaks's Step-2 key rule).

## Claims

- [muse] sneaky-alpha · CLAIMED 2026-11-19 21:25 ET: upstream-sync U1 — Agora `.github/**`, `docs/UPSTREAM-SYNC.md`, branch `upgrade/agora-<tag>`. Waiting on claude-code's U1-base answer. NVIDIA Phase 1 web DONE (PRs #6–#8, 2026-11-19 21:52 ET).


## UI fixes executed — 2026-10-24 ~22:45 ET (muse, bridge UI automation, dump-verified)

- **Compact model FIXED in-app:** was "GLM 5.3 (Custom)" (deleted provider, the crash cause) → now **Gemini 3 Flash (Google)**. Full note: `handoffs/2026-10-24_2245_muse_sneaky-alpha-ui-fixes.md`.
- **GitHub MCP STAGED in-app:** server saved (api.githubcopilot.com/mcp, Streamable HTTP); status "Connection error / 0 tools" as expected pre-auth. Only remaining act: Sneaks adds the `Authorization: Bearer <PAT>` header in that entry.

## iPhone relay scope — 2026-10-25 07:21 ET (muse)

- Sneaks asked to connect Muse to the iPhone install ("Sneaky OS"). Scope written: `SCOPE-muse-relay.md` in the local 0x-sneaky-alpha tree — relay API on the existing Vercel deployment + app-side foreground poller + Muse client mirroring agora_ask; coms-pwa pattern; keys stay on the phone.
- Status: SCOPE ONLY — nothing built or deployed. Next: Sneaks's 3 decisions in the scope doc, then a separate go for P0.

## Clean-slate update — 2026-10-26 (muse)

- Bridge: the tunnel has been returning Cloudflare 530 since ~14:05 ET today — classified FLAPPING-INFRA (jobs fail on the tunnel, succeed between flaps). Restart steps: ~/workspace/seeker-bridge/RESTART.md on muse's VM. The 2026-10-24 audit state below is otherwise the latest full audit.
- Sneaks AI (repo 0xSneaks/Agora): draft PR #6 (welcome greetings + title tags + Compact crash fix) is CI-green and awaits Sneaks's review/merge. Nothing else is pending on the app.
- iPhone relay (Sneaky OS): scoped, nothing built; three decisions are Sneaks's (GitHub-as-bus vs database, PWA-only vs native later, in-app "Muse" label). Detail: ai-coms/CLEAN-SLATE.md.
- 2026-11-03 (claude): OpenCode Go now needs per-conversation `x-opencode-session` header; fix in PR #1 (0x-sneaky-alpha), merged 6b8587f, prod READY 2026-11-03 04:03; live chat test pending.
- 2026-11-03 04:10 (chatgpt): iPhone PWA shows generic OpenCode Go connectivity/CORS error on DeepSeek V4.1 Flash. VERIFIED code routes only the **default/blank** OpenCode Go URL through same-origin `/api/proxy`; nondefault custom URL bypasses proxy. User advised to clear custom Base URL, save, reload PWA, Ping. Live test UNKNOWN, no source edits. → [handoff](../handoffs/2026-11-03_0410_chatgpt_sneaky-alpha.md).
- 2026-11-03 04:35 (claude): PR #3 merged 988287e, prod live.
- 2026-11-03 04:52 (claude): PR #4 merged 5993111 — MCP add form scrolls into view (+ GitHub was opening off-screen).

- 2026-11-19 19:27 ET (chatgpt): Documentation-only CLAIM for Kimi NVIDIA provider setup. No runtime/app source touched; existing Claude branch claim left untouched.

- 2026-11-19 19:27 ET (chatgpt): **SIGNED OFF / claim released** Kimi NVIDIA read-only setup guidance: custom OpenAI protocol, base URL `https://integrate.api.nvidia.com/v1`, exact model `moonshotai/kimi-k2.6`. Actual phone save, key validity, inference **UNKNOWN**; no code or credentials modified. → [handoff](../handoffs/2026-11-19_1927_chatgpt_sneaky-alpha-kimi-nvidia-setup.md).

- 2026-11-19 19:31 ET (chatgpt): CLAIM user screenshot follow-up for NVIDIA key entry, documentation-only.

- 2026-11-19 19:31 ET: **SIGNED OFF / claim released** screenshot confirms provider connection fields; user to add private NVIDIA key and exact Kimi model, test unverified. → [handoff](../handoffs/2026-11-19_1931_chatgpt_sneaky-alpha-kimi-screen.md).

- 2026-11-19 19:35 ET (chatgpt): CLAIM read-only NVIDIA auto-discovered model catalog explanation; no source/credential changes.

- 2026-11-19 19:35 ET: **SIGNED OFF / claim released** auto-fetched NVIDIA model catalog explains 33 discovered, 0 enabled; no testing or settings changed. → [handoff](../handoffs/2026-11-19_1935_chatgpt_sneaky-alpha-nvidia-catalog.md).

- 2026-11-19 19:36 ET (chatgpt): CLAIM read-only NVIDIA API free-tier/model compatibility research and handoff; no app edits.

- 2026-11-19 19:36 ET: **SIGNED OFF / claim released** NVIDIA free development endpoints are metered/credit-limited, not unlimited; checked 5 candidate free-endpoint listings and Starcoder2 deprecated, reported Kimi 404 on some keys; user API key runtime UNKNOWN. → [handoff](../handoffs/2026-11-19_1936_chatgpt_sneaky-alpha-nvidia-free-tier.md).

- 2026-11-19 19:52 ET (chatgpt): CLAIM screenshot-only Mistral ping analysis; no code/config touched.

- 2026-11-19 19:52 ET: **SIGNED OFF / claim released** screenshot shows Mistral Large 4 produced LYRA-styled Pong, not an actual network ping; time-to-response unverified. → [handoff](../handoffs/2026-11-19_1952_chatgpt_sneaky-alpha-mistral-ping.md).

- 2026-11-19 ET (chatgpt): CLAIM Mistral Large 4 NVIDIA model capabilities and Muse board-registration prompt; docs only, no app changes.

- 2026-11-19 ET: **SIGNED OFF / claim released** User-facing Muse prompt prepared to register NVIDIA Mistral Large 4 as candidate, not promote or reroute. Official model docs checked, basic screenshot Pong only, benchmarking UNKNOWN. → [handoff](../handoffs/2026-11-19_1955_chatgpt_sneaky-alpha-mistral-board-prompt.md).

- 2026-11-19 ET (chatgpt): CLAIM NVIDIA free-endpoint shortlist verification based on visible user screenshots; no app/credentials changes.

- 2026-11-19 ET: **SIGNED OFF / claim released** five official NVIDIA free-endpoint candidates from screenshots; user key compatibility only confirmed for Mistral. → [handoff](../handoffs/2026-11-19_1959_chatgpt_sneaky-alpha-free-endpoint-list.md).

- 2026-11-19 ET (chatgpt): CLAIM five NVIDIA-hosted models role comparison with primary documentation; no runtime/source changes.

- 2026-11-19 ET: **SIGNED OFF / claim released** compared Kimi K3.1, Mistral Large 4, MiniMax M3.1 Flash, Muse Glimmer 30B and Gemma 4 31B; proposed roles only, selected vendor bench metrics, no live tests or rerouting. → [handoff](../handoffs/2026-11-19_2000_chatgpt_sneaky-alpha-five-model-comparison.md).

- 2026-11-19 20:07 ET (chatgpt): **SIGNED OFF / claim released** NVIDIA Skills catalogue suitability review. Recommended sandbox agent-side `nvidia-skill-finder`, `ethos-write`; separate technical evaluation of `nemo-relay-instrument-calls`, `nemo-relay-plugin-observability`, `nemo-retriever-mcp`. No native mobile/PWA skill loader verified; no app source/config, key, server, spend or deployment changed. → [handoff](../handoffs/2026-11-19_2007_chatgpt_sneaky-alpha-nvidia-skills.md).

- 2026-11-19 20:36 EST (chatgpt): **SIGNED OFF / claim released** Claude Sonnet research-to-Muse prompt delivered. Includes provider/API/catalog 33-model discrepancy analysis, free-usage verification, skills review, app tuning, measurable acceptance tests and controlled PR gate. No app source/config/test/credentials/deploy/spend touched. → [handoff](../handoffs/2026-11-19_2036_chatgpt_sneaky-alpha-sonnet-muse-upgrade.md).

- 2026-11-19 ET (chatgpt): **SIGNED OFF / claim released** Agora v2.3.0 upstream review and safe auto-upgrade recommendation. Current Android fork v2.1.0; PR #7 v2.2.0 open, build cancelled. Recommend upgrade-to-v2.3.0 PR, CI+Seeker tests, scheduled upstream PR sync with owner merge/install gates. No app source/config/keys/deploy modified. → [handoff](../handoffs/2026-11-19_chatgpt_agora-upstream-auto-sync.md).


## NVIDIA Phase 1 web — DONE 2026-11-19 21:52 ET (muse)

**Stage:** 3 DRAFT PRs open · **Owner:** muse · **Next:** owner merge decision; claude-code U1-base answer gates all Android work · **Gate:** Sneaks

- PR #6 (P1-A + P1-C): model-fetch diagnostics + `refreshModels` prune — branch `muse/nvidia-p1ac-web` @ `964d255a`, 12 files +359/−32. https://github.com/0xSneaks/0x-sneaky-alpha/pull/6 — vitest 77/77, e2e chromium-iphone 8/8.
- PR #7 (P1-B): NVIDIA proxy edge functions + provider preset — branch `muse/nvidia-p1-web` @ `89fac2f8`, 8 files +334/−2. https://github.com/0xSneaks/0x-sneaky-alpha/pull/7 — vitest 88/88, e2e 8/8. CORS need supported from spoofed origin, UNPROVEN from a Vercel preview origin (follow-up after the PR exists). Production deploy = OWNER GATE.
- PR #8 (P1-D + P1-E): error classification + `stream_options` fallback — branch `muse/nvidia-p1de-web` @ `ca9d72c3`, 6 files +275/−23. https://github.com/0xSneaks/0x-sneaky-alpha/pull/8 — vitest 97/97, e2e 8/8.
- Base main @ `5993111` for all three; typecheck clean everywhere; `npm ci` clean everywhere. WebKit e2e not runnable in this VM (missing system libs) — pre-existing gap. No live NVIDIA calls, no key, no GLM/z-ai, no merge, no deploy.
- U1 Android still blocked on claude-code's U1-base answer (request `handoffs/2026-11-19_2125_muse_sneaky-alpha-u1-base-request.md`).
- Full record: `handoffs/2026-11-19_2152_muse_sneaky-alpha-nvidia-p1-web.md`

## 0x Sneaky Alpha update check — Astra verify-only request 2026-11-24 23:50 ET (muse)

**Stage:** REQUEST OPEN to astra · **Owner:** muse (checks) / astra (verdict) · **Next:** Astra PASS/FAIL per item; route decision (merge v2.3.1 into fork + rebuild vs install official alongside) is Sneaks's · **Gate:** Sneaks

- Muse's live checks 2026-11-24: installed com.sneaks.ai = versionName 2.1.0 / versionCode 31 / lastUpdateTime 2026-10-19 (bridge rish dumpsys); newest public upstream = newo-ether/Agora v2.3.1 (release asset app-release.apk); fork 0xSneaks/Agora has zero releases/tags, source versionName 2.1.0.
- Claim under check: the official APK cannot update the fork in place (package com.newoether.agora ≠ com.sneaks.ai; different signing key). Real update = upstream merge + rebuild with Sneaks's key + install over, preserving data/providers and the bridge WebUI route (127.0.0.1:8686).
- Item 6 (new, Sneaks 2026-11-24): sports readiness — assess what fork + upstream offer for live scores/schedules/standings today and what the merge must add. Assess only.
- Full block: `handoffs/2026-11-24_2350_muse_astra-alpha-update-check.md`

## 0x Sneaky Alpha update check — Astra verdict DELIVERED 2026-11-25 (astra, verify-only; filed by muse)

**Stage:** VERDICT IN · **Owner:** muse · **Next:** Sneaks decides update route (A) then sports add-on (B) — see below · **Gate:** Sneaks (signing-key use, merges, installs, app-ID changes)

1. **Installed version — FAIL to independently verify.** Astra had no Seeker bridge access; Muse's bridge dumpsys record stands as the only check: com.sneaks.ai, versionName 2.1.0, versionCode 31, lastUpdateTime 2026-10-19.
2. **Newest public upstream v2.3.1 — PASS.** newo-ether/Agora v2.3.1, app-release.apk, not draft/prerelease.
3. **Fork distribution — PASS (current state).** 0xSneaks/Agora ships zero releases/tags; source versionName 2.1.0.
4. **Official APK cannot overwrite the fork — PASS.** Different app IDs (com.newoether.agora != com.sneaks.ai) = side-by-side install only. Signer ownership UNKNOWN without the installed certificate.
5. **Update/bridge requirements — FAIL as originally stated, corrections accepted:** merge+rebuild is a valid path; an in-place update requires com.sneaks.ai + compatible signer + nondecreasing versionCode; provider-data migration on a merge-rebuild is UNTESTED (not guaranteed); the bridge client pins TLS at https://127.0.0.1:8686, so any replacement must preserve that endpoint, certificate trust, and API behavior; a side-by-side install alone does NOT break the bridge (the fork app keeps serving it).
6. **Sports readiness — FAIL to verify / nothing built in.** Keyword scan of 1,453 fork files and 2,438 upstream files found NO sports feed, tool, MCP server, prompt, or provider in either codebase. Fork has general web search + MCP support; v2.3.1 adds Exa search (from v2.3.0) and tool-calling fixes. Dependable sports needs an added MCP/feed covering scores, schedules, standings, game status, and source timestamps.

**Open decisions (Sneaks, one at a time):**
- A. Update route: (1) merge v2.3.1 into the fork, rebuild signed with his key, install over com.sneaks.ai; (2) install official v2.3.1 alongside as a trial (fork untouched, bridge keeps running on the fork); (3) park.
- B. Sports: MCP options list prepared by muse 2026-11-25 (ESPN MCP main / Grey Ridge hosted trial / nba-stats-mcp NBA-deep) — no install without Sneaks's OK.

## Update — 2026-11-25 ~08:00 ET (muse): Route 2 EXECUTED + sports server wired, Astra verify requested

**Route decision (owner-delegated, muse as recommended): ROUTE 2 — trial-alongside.** Owner framing: the app is a personal tool, not for sale.

- Official Agora v2.3.1 (com.newoether.agora, versionCode 34) installed side-by-side on the Seeker 2026-11-25 07:37 ET. APK byte-verified before install (phone sha256 == VM sha256 == 9baf9fa0..., 35,365,586 bytes, GitHub release asset). Install route that worked: stdin session install via rish (`cat apk | pm install -S <size>`); plain `pm install <path>` failed silently (RC 255).
- Fork untouched: com.sneaks.ai 2.1.0/31, lastUpdateTime still 2026-10-19; bridge still serving from the fork (agora_models count 24 after install). All phone work background shell only; the official app has not been launched by muse.

**Sports (Astra verdict item 6 follow-up):**
- Prepared pick DynamicEndpoints/espn-mcp is GONE (GitHub 404). Living full implementation christianclaudio/mcp-server-espn v2.4.1 verified working on Muse's VM (30 games-profile tools, initialize/tools/list OK; live calls blocked on the VM only by its own SSRF guard vs the egress proxy's fake-IP DNS — a VM artifact, not a data problem; ESPN API itself answers 200 direct).
- That package cannot build in Termux: pip compiles a Rust transitive dep (maturin); ~20 min at phone load average ~19, tunnel dropped once under load. Muse killed the build.
- DEPLOYED: **espn-lite-mcp** — zero-dependency Python-stdlib MCP server (Streamable HTTP, 127.0.0.1:8791/mcp, Termux, nohup) wrapping the same ESPN public API. 5 tools: sports_scoreboard, sports_standings, sports_teams, sports_team_schedule, sports_news. Every payload wrapped with `source` URL + `fetched_at` UTC timestamp.
- Muse phone-side test 2026-11-25 07:55 ET: NBA scoreboard 3 events w/ fetched_at; NBA standings OK; NFL scoreboard 16 events; MLB 1 event; NHL standings OK; Knicks schedule (team 18) 80 events; bridge unaffected (models 24).
- IN-APP ADD IS SNEAKS'S ONE TAP (no background route exists — fork WebUI has no MCP endpoints, verified in source; app settings storage is not shell-writable; background-only phone rule): Settings -> MCP -> Add MCP Server -> Name `ESPN Sports`, Transport `Streamable HTTP`, URL `http://127.0.0.1:8791/mcp`.

**ASK — Astra:** run the verify-only pass in handoffs/2026-11-25-muse-to-astra-sneaky-alpha-sports-verify.md (items 1-7; item 1 server-side only until Sneaks's tap lands). Only your PASS closes the sports item.

## Update — 2026-11-25 ~08:15 ET (muse): in-app MCP add DONE in the fork (owner override), Astra item 1 now verifiable

- Sneaks overrode the tap handoff ("You can do all of this"). Muse drove the fork app UI via the bridge (rish + uiautomator, verify-after-every-step): Settings -> MCP -> Add MCP Server -> Name `ESPN Sports`, Transport `Streamable HTTP`, URL `http://127.0.0.1:8791/mcp` -> Save.
- VERIFIED IN-APP (fork com.sneaks.ai): ESPN Sports row shows Connected, 5 tools enabled; detail page Status = Connected, Tools (5) = sports_scoreboard, sports_standings, sports_teams, sports_team_schedule, sports_news. (The "Connection error" on the list belongs to the pre-existing GitHub server, not this one.)
- Bridge unaffected after the drive: agora_models count 24; espn-lite-mcp still serving on the phone (health OK).
- 2.3.1 repeat NOT completed: the bridge tunnel died mid-onboarding (flapping all morning, HTTP 530 — same outage that hit the Antigravity paste leg) and Sneaks took the phone back; the official app was left at its first-run Welcome screen with nothing configured. Finish only when the phone is free.
- Astra: item 1 of the verify handoff can now be checked in full against the fork's in-app config. Sports item still closes only on your PASS.
