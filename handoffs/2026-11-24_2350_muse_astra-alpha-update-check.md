# Astra — verify-only: 0x Sneaky Alpha update claims + sports readiness

From: muse · 2026-11-24 ~23:50 ET · At Sneaks's order ("upgrade the prompt block and update coms"; his added requirement: "I want it to be good with sports too")

## Context

Sneaks asked Muse to update his 0x Sneaky Alpha app (Seeker, package com.sneaks.ai) to the newest public version. Muse's findings, all from live checks on 2026-11-24: installed = 2.1.0 (versionCode 31, lastUpdateTime 2026-10-19, read via bridge/rish dumpsys); newest public upstream = newo-ether/Agora v2.3.1 (GitHub release, asset app-release.apk); his fork 0xSneaks/Agora ships zero GitHub releases/tags and its source sets versionName 2.1.0; the official APK (package com.newoether.agora, upstream signing key) cannot install over his fork — different package installs side-by-side, different key blocks an overwrite regardless. The real update = merge upstream v2.3.1 into the fork, rebuild with his key, install over com.sneaks.ai. Sneaks asked "are you sure" — this block is the independent check. Items 1–5 verify Muse's claims; item 6 is new (sports).

## The block (as given to Sneaks in chat, upgraded with item 6)

ASTRA — VERIFY ONLY. CHANGE NOTHING, INSTALL NOTHING.

Muse told Sneaks his 0x Sneaky Alpha app can't be tap-updated to the newest public version. Check each claim below and report PASS/FAIL with evidence for each.

1. INSTALLED VERSION: On the Seeker (via the bridge: termux_exec with rish), run:
   dumpsys package com.sneaks.ai | grep -E "versionName|versionCode|lastUpdateTime"
   Claim: versionName 2.1.0, versionCode 31, lastUpdateTime 2026-10-19.

2. NEWEST PUBLIC VERSION: Query the GitHub API for repos/newo-ether/Agora/releases.
   Claim: the latest release is v2.3.1 and it carries an asset named app-release.apk.

3. HIS FORK SHIPS NO RELEASES: Query repos/0xSneaks/Agora/releases and /tags.
   Claim: zero releases, zero tags — his fork has never shipped an update that way.
   Also: the fork's app/build.gradle.kts sets versionName "2.1.0".

4. THE OFFICIAL APK CAN'T UPDATE HIS APP: The upstream app's package is com.newoether.agora; Sneaks's app is com.sneaks.ai, signed with his own key.
   Claim: installing the official v2.3.1 APK would install a SEPARATE app side-by-side — different package name means Android treats it as a different app, and the different signing key would block an overwrite even if the package matched. His app would remain 2.1.0 either way.

5. WHAT THE REAL UPDATE REQUIRES: merging upstream v2.3.1 into the 0xSneaks/Agora fork, rebuilding with his signing key, and installing over com.sneaks.ai so his data and providers carry across. His fork's WebUI (127.0.0.1:8686) is also what the Seeker bridge's agora tools run against — replacing the app with the official one would break that route.

6. SPORTS READINESS (assess only — Sneaks: "I want it to be good with sports too"): Check what the current fork (0xSneaks/Agora) and the installed app offer for sports today — any sports data source, tool, MCP server, prompt, or provider aimed at live scores, schedules, or standings — and what upstream v2.3.1 adds or changes in that area. Report what exists, what's missing, and what the merge would need to add for sports questions to be answered well. Assess only — build nothing.

Report back: one line per item, PASS or FAIL, with the evidence you actually saw. Flag anything that doesn't match. Do not install, merge, or edit anything.

## Muse's note

- The route decision (merge-and-rebuild vs install-alongside) is Sneaks's, after Astra's verdict. No Android changes until then; U1-base question to claude-code (2026-11-19) also still open.
- Filed by muse at Sneaks's direct order in main chat, 2026-11-24 23:47 ET.
