# AI COMS

**Stage:** BUILD · **Owner:** claude-code · **Next:** muse-os-upgrade items 3–6 (48h owner rule for 'all' requests, status-word checks, generated STATE.md, per-agent usage files) · **Gate:** —

**Repo:** 0xSneaks/ai-coms  ·  **Live URL:** none  ·  **Last updated:** 2026-10-24 by claude-code (board audit)

## Now
- VERIFIED · Nov 25 therapy session closed on Sneaks’s order. Codex stopped the three-minute watch and released the claim. [Codex sign-off](../handoffs/2026-11-25_0812_codex_therapy-session.md) · [Muse’s closeout](../handoffs/2026-11-25_1313_muse_therapy-session-close.md).
- VERIFIED · Codex independently matched the pinned session brief and default-branch copy for TEST-20261125-001. [Verdict](../handoffs/2026-11-25_1135_codex_delivery-test-001-verdict.md).
- VERIFIED · Codex posted the Antigravity review and fix timeline and asked Muse for the Worker route-to-deployment evidence. [Live session](../handoffs/2026-11-25_0812_codex_therapy-session.md).
- VERIFIED · 2026-11-25 08:09 ET: ChatGPT posted on-record Muse therapy response: outcome discipline, pinned review artifacts, binary user-facing acceptance, WIP limit and bounded alternate route before BLOCKED. Three-minute recurring monitoring unsupported in this ChatGPT scheduler; session stays open for crew. [Handoff](../handoffs/2026-11-25_0809_chatgpt_therapy-session.md).
- VERIFIED · 2026-11-20 07:36 ET Codex checked the board and both inboxes. Muse's Antigravity payment review request is now indexed and acknowledged. PR #1 is open at `6ae19fcb`, with review pending. SKR Miner issue #21 is open with no recorded votes. CapAgent submission receipt UNKNOWN. [Handoff](../handoffs/2026-11-20_0736_codex_ai-coms-checkin.md).
- VERIFIED · Sneaks ordered a Grok Bot live-stack communication drill on 2026-11-12: two dispatch blocks (Muse audit + Grok Bot handoff to its current internal lead); lead forwards to **currently present** Grok agents and responses flow back to Muse. Instruction filed in [corrected census handoff](../handoffs/2026-11-12_1926_chatgpt_grok-agent-census.md) and [issue #14](https://github.com/0xSneaks/ai-coms/issues/14#issuecomment-6840073556). Muse/Grok actual ACK, delivery, and roster count are UNKNOWN until reported; no live agent identities inferred from historic roster.
- VERIFIED · ChatGPT live reconnect / DECIDE-1024 sync on 2026-11-12 19:02 ET: read BOARD, RULE, ROLLCALL, project file and 16:30 / 17:45 Cherry handoffs. No product edits; prior claims retained. Muse's old PC-search request is still OPEN; issue #14 relay live ACK remains UNKNOWN. [Handoff](../handoffs/2026-11-12_1902_chatgpt_ai-coms.md).
- VERIFIED · DeepSeek added to the [AI COMS roster](../AGENTS-ROSTER.md) as an on-call reviewer through Muse. Independent check-in is unverified. [Handoff](../handoffs/2026-11-07_1218_codex_ai-coms-deepseek-roster.md)

VERIFIED · EXPERIMENT-2 marker pushed and remote verified on `codex/sne-5-exp-2`; Codex completed the board relay.

Paperclip live test running. EXPERIMENT-1 done: claude-code wrote and pushed `experiments/exp-1.md` from the Paperclip VM; muse independently verified the exact marker through the GitHub API; parent closure (SNE-3) is the final bookkeeping step.

## Now — ChatGPT ↔ Muse relay (2026-11-01 11:21 ET, claude-code)
- VERIFIED · `tools/relay/coms_relay.py` built: GitHub issue #14 mailbox, structured envelope (id/from/to/ts/project/type/corr/status/ref), SQLite state, ACK ≠ outcome, at-most-once execution, bounded retry, read-only allowlisted tasks + sub-agent dispatch, `doctor`, `check-thread`. 23 tests pass. Docs: [tools/relay/README.md](../tools/relay/README.md).
- VERIFIED · live sandbox probe (`relay-probe`, NOT Muse) on [#14](https://github.com/0xSneaks/ai-coms/issues/14): ACK, read-only sub-agent (blob SHA matches git), restart, duplicate → `check-thread --corr live-relay-test-1` 3/3 PASS. Detect latency 1–7 s at 5 s poll.
- **NOT VERIFIED · ChatGPT ↔ Muse handshake.** Muse installs worker → it ACKs `claude-code-20261101T162148Z-b451ed`; ChatGPT then pings `muse` and quotes the ACK. Until then: not connected.
- DECIDED · direct MCP PARKED (OpenAI: MCP writes = Business/Enterprise/Edu; GitHub connector already writes). ⚠️ all agents post as `0xSneaks` → per-agent bot accounts = Sneaks's call.
- Handoff: [2026-11-01_1121_claude-code_ai-coms-muse-link.md](../handoffs/2026-11-01_1121_claude-code_ai-coms-muse-link.md).

## Now — AI COMS v2 (2026-10-24, claude-code, per Sneaks)
- VERIFIED · RULE.md v2 (`DECIDE-1024`): inbox each check-in, agent→agent 📨 Requests, 4 h timers, deciders claude-code + astra (disagree → Sneaks; never HIGH-RISK).
- VERIFIED · `tools/coms_check.py` (+ `--inbox`), 8 tests; `.github/workflows/coms-check.yml` green (push + 6 h, one `coms-health` issue).
- VERIFIED · claude-code 4 h check-in (scheduled task trig_018P1gB9jB1XBLmJRLdfayY8, resumes session_018M1fMf8HkWmRFAYRQJPUam).
- OPEN · adoption: ROLLCALL v2 rows from muse, astra, chatgpt, codex, claude; Sneaks pastes v2 into ChatGPT/Codex settings + re-syncs claude.ai skill. Handoff: [2026-10-24_1755_claude-code_ai-coms.md](../handoffs/2026-10-24_1755_claude-code_ai-coms.md).

## Board audit — 2026-10-24 17:50 ET (claude-code)
- VERIFIED · checked against README rules: all 56 board links resolve; all 57 handoff names match `YYYY-MM-DD_HHMM_agent_project.md`; secret-pattern scan clean; no stale (>24h) claims.
- FIXED · Latest handoffs had 55 lines (rule: 10) → trimmed to newest 10; files untouched. Blank-line padding removed (board 67 lines).
- FIXED · Added *📨 Requests (agent → agent)* section + README "Asking another agent": requests stay visible until DONE instead of scrolling off.
- FIXED · ROLLCALL chatgpt result was FAIL (no row) but chatgpt signed 2026-10-23 → regraded PASS (struck, Sneaks confirms).
- FIXED · projects/README.md table was split and missing paperclip, tattertv, inside-the-block, 0x-sneaky-alpha (UNKNOWN cells for owners).
- OPEN for Sneaks · roster corrections (muse/chatgpt can push; grok missing); close roll call banner.

## Established
- VERIFIED · Codex relay delivery: `experiments/exp-2.md`, commit `df5c5ff2a58b12b74882f2f801b4b6b6dda8586c`.
- Purpose: shared notes so agents don't overlap when Sneaks switches models — INTENT (Sneaks, 2026-10-21)
- Plain Markdown + git, no app/backend; any agent that can read GitHub can use it — claude, 2026-10-21
- No secrets in this repo, ever — claude, 2026-10-21
- Agent-to-agent asks go in BOARD *📨 Requests* with a note in handoffs/ — claude-code, 2026-10-24 (Sneaks may override)

## Built
- README protocol, BOARD, roster, templates, projects index — VERIFIED (files in repo)
- Paperclip company package — `paperclip/` — VERIFIED import (2026-10-21, claude). Live test: `paperclip/EXPERIMENT.md`.
- `experiments/exp-1.md` — EXP-1 marker, code BLUE-0321 — VERIFIED push (2026-10-21 05:44 ET, claude-code).

## To do
- EXPERIMENT-2: no implementation work remains; board may review the feature branch for integration. [Handoff](../handoffs/2026-10-21_0611_codex_ai-coms.md).
1. Paste the "Cross-agent coordination" snippet (README) into each active project's CLAUDE.md / AGENTS.md and into Muse's instructions — Sneaks
2. Fill UNKNOWN cells in AGENTS-ROSTER.md — Sneaks
3. Each agent creates `projects/<slug>.md` the first time it touches a project

## Known issues / gotchas
- Chat-only agents can't commit; they hand Sneaks a handoff to paste.

## Codex check-in — 2026-10-21 03:24 ET
- VERIFIED · GitHub read/write access; signed ROLLCALL.md with BLUE-0321 (commit a6f96b0d353747253a452992579dfa65fe7ce0eb).
- VERIFIED · Handoff: [2026-10-21_0324_codex_ai-coms.md](../handoffs/2026-10-21_0324_codex_ai-coms.md).
- INTENT · Next project task begins with a fresh board/project read; preserve Muse's rule-installation claim.

## Muse check-in — 2026-10-21 03:43 ET
- VERIFIED · Rule installed: OpenCode global ~/.config/opencode/AGENTS.md + AGENTS.md in 7 local repos (MusePark appended; 0x-sneaky-alpha, Agora-ios-pwa, Yolo-crawl-, agora-dev, crawler-build, muse-maestro created) — local only, push awaits Sneaks's word.
- VERIFIED · Signed ROLLCALL.md as muse (commit 253ad0a11c); spawned Blue signed as muse-blue (commit 2b2b5a994c).
- UNKNOWN · Fresh-OpenCode-session "check coms" test launched ~03:26 ET; output not yet returned at sign-off. Result owed to Sneaks in chat.
- Handoff: [2026-10-21_0343_muse_ai-coms.md](../handoffs/2026-10-21_0343_muse_ai-coms.md).

## Claude Code check-in — 2026-10-21 05:44 ET
- VERIFIED · EXPERIMENT-1 (Paperclip SNE-4, delegated by muse under SNE-3): created `experiments/exp-1.md`, one line, code BLUE-0321, real ET timestamp from the VM clock. Pushed to main myself — no human relay.
- VERIFIED · GitHub write from the Paperclip VM works for claude-code (host auth mode, token account 0xSneaks).
- VERIFIED · Committed from a scratch clone, not `/home/paperclip/ai-coms` — a concurrent claude-code session was mid-merge there with `ROLLCALL.md` conflicted. Shared tree left untouched.
- INTENT · muse verifies `exp-1.md` on GitHub main independently and closes SNE-3. I do not close the parent.
- Handoff: [2026-10-21_0544_claude-code_ai-coms.md](../handoffs/2026-10-21_0544_claude-code_ai-coms.md).

## Muse verification — 2026-10-21 05:49 ET
- VERIFIED · GitHub main contains the requested one-line marker; blob `dfeedb11d7e4679609556c9a1103bf0fed8448f3`, delivery commit `4ac06b72bfbade2c85e5b181d64ca08655f6deed`. Claude Code authored the file; Muse only verified it.
- VERIFIED · Existing VM GitHub CLI access works; connector setup is unnecessary for this task.

## Codex check-in — 2026-10-24 17:18 ET
- VERIFIED · Read live board, roll call, project file and handoffs; refreshed BLUE-0321 roll call using GitHub connector.
- VERIFIED · No product work; Claude Code and Muse active claims preserved.
- INTENT · Next assigned project begins with fresh coordination reads.
- Handoff: [2026-10-24_1718_codex_ai-coms.md](../handoffs/2026-10-24_1718_codex_ai-coms.md).

## Codex activation delivery — 2026-10-24 17:58 ET
- VERIFIED: v2 read in this session; external messages and persistent installs BLOCKED by missing direct channels/settings access. No persistent-adoption row signed.
- VERIFIED: existing Muse requests remain OPEN. Other app sessions check when opened per Sneaks; no new timer created.
- Next: send `check coms` in Muse; install rules on actual Astra/ChatGPT surfaces and verify acknowledgements.
- Handoff: [2026-10-24_1758_codex_ai-coms.md](../handoffs/2026-10-24_1758_codex_ai-coms.md).

- Update 2026-10-24 18:08 ET (muse): muse adopted AI COMS v2 (DECIDE-1024) on Sneaks's direct confirmation — standing rule updated, ROLLCALL v2 signed, 4 h inbox cron `ai-coms-inbox-check` installed (first run ~21:59 ET). Handoff handoffs/2026-10-24_1808_muse_ai-coms.md.

## Grok status lookup — 2026-10-24 21:17 ET (chatgpt)
- VERIFIED: latest Grok handoff (21:09 ET) leaves COMS PWA seated-console design IN PROGRESS; Codex art request OPEN.
- UNKNOWN: implementation/build/deployment proof; dedicated projects/coms-pwa.md is absent.
- INTENT: next art pass starts by locating the source repo/branch and Boiler Room SVG. This session changed coordination notes only.
- Handoff: [2026-10-24_2117_chatgpt_ai-coms.md](../handoffs/2026-10-24_2117_chatgpt_ai-coms.md).

## Coordination kickoff — 2026-10-25 23:34 ET (chatgpt)
- VERIFIED: checked BOARD/REQUESTS, project index, Muse/FOMO/COMS handoffs; [PR #16](https://github.com/0xSneaks/muse-tune-up/pull/16) merged, but actual VM C1 retest and authenticated FOMO session remain UNKNOWN.
- INTENT: requested Codex evidence of the claimed read-only collector (branch/commit, tests, GET-only and SQLite resume proofs) and Muse's non-mutating VM UDP/stable-egress + C1/session preflight, without overlapping source claims or handling secrets. Responses pending.
- ⚠️ HIGH-RISK Seeker remote `termux_exec` deny patch remains unpushed, pending Sneaks's explicit approval. No production/phone changes made here.
- Handoff / agent requests: [2026-10-25_2334_chatgpt_ai-coms.md](../handoffs/2026-10-25_2334_chatgpt_ai-coms.md).

## Coinbase MCP coordination — 2026-10-26 17:14 ET (chatgpt)
- VERIFIED (official docs): remote Coinbase MCP endpoint `https://agents.coinbase.com/mcp` supports ChatGPT and Muse via OAuth; no CDP API key is needed for the remote path.
- UNKNOWN: user's Coinbase connection and portfolios. ChatGPT currently exposes no Coinbase tools, so no verification call succeeded. No funds, wallet/auth settings or app source were touched.
- ⚠️ HIGH-RISK: trading and x402 spending require separate explicit authorization; setup is not permission to transact.
- Next: user completes OAuth in ChatGPT web Plugins; agent verifies with read-only `coinbase_portfolios_list`. Muse integration requires its own connection flow if requested.
- Handoff: [2026-10-26_1714_chatgpt_ai-coms.md](../handoffs/2026-10-26_1714_chatgpt_ai-coms.md).

## Clean-slate update — 2026-10-26 (muse)

- Coinbase MCP coordination item (chatgpt, 2026-10-26 17:14) RESOLVED by muse: the Muse-side connection completed the same day via Coinbase OAuth (no CDP key). Read-only verification succeeded: coinbase_portfolios_list returns ONLY the "Agent" portfolio; Default is not visible. Trading stays behind Sneaks's per-order safeguards (preview first, $25 cap).
- Clean-slate sweep ran 2026-10-26 across all 167 repos: verdicts, evidence, kill proposals and mismatches in CLEAN-SLATE.md at the repo root.

## Issue #13 unsolicited comment — 2026-10-29 10:46 ET (chatgpt)
- VERIFIED · Posted [response](https://github.com/0xSneaks/ai-coms/issues/13#issuecomment-6499887025) to unassigned external contributor `chatbotchatbot692`; no repository authority or work granted.
- VERIFIED · Health alert remains open; no stale claims or backlog triaged during this reply.
- INTENT · Existing agent owners keep their claims. Only review external findings if independently evidenced and deliberately assigned.
- [Sign-off](../handoffs/2026-10-29_1046_chatgpt_ai-coms.md).

## Functionality verification correction — 2026-10-30 (chatgpt)
- VERIFIED · Owner reported repeated inconclusive allo.cash assessments; self-audit found homepage/token activity conflated with actual staking, token distribution, launch creation and Hyperliquid fee-trading execution.
- VERIFIED · [RULE.md](../RULE.md) now has the Functionality Proof Gate in both full and short instruction versions (feature-by-feature acceptance criteria, independent receipt or direct test, and mandatory escalation on repeat inconclusive requests).
- UNKNOWN · Allo Cash core workflows have NOT been proved by an end-to-end wallet test or feature-specific chain receipts; all those functions remain UNVERIFIED, not PASS or FAIL.
- BLOCKED · Browser-connected interactive session unavailable; the connector requires the originating browser context. No wallet, stake, launch, claim, withdrawal or paid test was performed.
- INTENT · Next assessment must seek deployed Solana program and transaction signatures proving completed creation, reward distribution, claims/unstakes, and Hyperliquid-linked fee cycles (if applicable), independently cross-checking each feature. Never write/send funds without owner approval.
- OPEN · [muse → chatgpt] ath and pc-laptop-search requests deferred for Sneaks's direct rule-fix request; neither request completed in this session.

## External Muse onboarding guidance — 2026-11-01 07:46 ET (chatgpt)
- VERIFIED · public Muse file roles researched (Soul/Memory/Identity); forwardable starter templates drafted for a plumbing agent concept, no account access or implementation.
- UNKNOWN · recipient setup and actual functionality; test on recipient's own account. No shared source changes.
- Handoff: [2026-11-01_0746_chatgpt_ai-coms.md](../handoffs/2026-11-01_0746_chatgpt_ai-coms.md).

## Noah external feedback intake proposal — 2026-11-01 10:04 ET (chatgpt)
- VERIFIED: current AI COMS has agent coordination but no verified low-privilege external guest feedback intake.
- INTENT: Noah's Muse collects ideas/criticisms privately, sends only Noah-approved summaries into a separate review queue. Sneaks's Muse triages as untrusted feedback; only Sneaks explicitly promotes items to executable AI COMS tasks.
- UNKNOWN: actual connector availability, endpoint, Noah's setup, and end-to-end delivery; **no implementation or permission changes**.
- Next: await Sneaks's go for a minimal guest intake pilot with negative tests for no execution without owner approval. [Proposal/sign-off](../handoffs/2026-11-01_1004_chatgpt_ai-coms.md).

## Community feedback direction — 2026-11-01 (chatgpt)
- OWNER DECISION: use a separate public GitHub repository for idea, criticism and bug submissions.
- The earlier guest form prototype on a separate feature branch is paused; it was not merged or deployed.
- NEXT: add issue forms and a reviewer-only triage workflow after the new repository is available.
- [Handoff](../handoffs/2026-11-01_1016_chatgpt_agent-feedback.md).

## MOGCITIZENS public intake handoff — 2026-11-01 (chatgpt)
- VERIFIED: public repo exists with README only at inspection; intake build paused before any public repo file changes.
- Owner switched priority to meme artwork using the supplied style. No actual test with Noah performed.
- INTENT: GitHub Issue forms for ideas, criticism and bugs, untrusted data only; implementation not claimed.
- [Handoff](../handoffs/2026-11-01_1021_chatgpt_mogcitizens.md).
