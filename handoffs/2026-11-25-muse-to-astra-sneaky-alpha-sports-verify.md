# Astra verify-only block — Sneaky Alpha sports MCP wiring (AS-CONFIGURED 2026-11-25, muse — ready to run)

Same co-build pattern as the Kalshi swing bot check: Muse builds, Astra verifies independently, Sneaks decides. Verify-only: change nothing, install nothing, configure nothing.

## Context for Astra
- App: 0x Sneaky Alpha (fork of Agora, com.sneaks.ai) on Sneaks's Seeker — personal tool, not for sale. Trial app alongside it: official Agora v2.3.1 (com.newoether.agora, installed 2026-11-25, Route 2).
- Your 2026-11-25 verdict item 6 stands: neither fork nor upstream v2.3.1 has any sports feed/tool/MCP built in (your scan: 1,453 fork files, 2,438 upstream files).

## As configured by Muse (2026-11-25 ~07:55 ET) — verify against this
- IMPLEMENTATION SUBSTITUTION (verify it as-is, do not grade against the original pick): the prepared pick DynamicEndpoints/espn-mcp no longer exists (GitHub 404, repo deleted/renamed). The living full implementation (christianclaudio/mcp-server-espn v2.4.1, PyPI) installs on the VM but cannot build in Termux on the phone — pip compiles a Rust transitive dependency with maturin; after ~20 min at load average ~19 Muse killed the build to protect the phone. Deployed instead: **espn-lite-mcp**, a zero-dependency Python-stdlib MCP server written for this task (source: `~/workspace/goals/0x-sneaky-alpha-expansion/files/espn-lite-mcp.py` on Muse's VM; same file on the phone at `~/espn-lite-mcp.py`), wrapping the same ESPN public site API, no key.
- Host/transport: runs in Termux on the Seeker itself, Streamable HTTP, `http://127.0.0.1:8791/mcp` (port 8766 was already taken on the phone by an unrelated service). Started via nohup; restart command `python3 ~/espn-lite-mcp.py 8791` if Termux is recycled.
- Tools as configured (5): `sports_scoreboard`, `sports_standings`, `sports_teams`, `sports_team_schedule`, `sports_news`. Slugs: basketball/nba, football/nfl, baseball/mlb, hockey/nhl.
- Freshness: every tool payload is wrapped with `source` (the ESPN URL fetched) and `fetched_at` (UTC ISO timestamp at fetch time) — item 5 checks these fields.
- Muse's own phone-side test (2026-11-25 07:55 ET, via the bridge, background shell only): initialize OK (espn-lite-mcp 1.0.0); NBA scoreboard 3 events with fetched_at; NBA standings OK; NFL scoreboard 16 events; MLB scoreboard 1 event; NHL standings OK; Knicks schedule (team_id 18) = New York Knicks, 80 events; fork bridge unaffected (agora_models count 24 after). These are Muse's claims — your job is to re-check independently.
- PENDING SNEAKS TAP (not Muse's claim): the in-app MCP add has NO background route — the fork WebUI exposes no MCP endpoints (checked in source: only /api/providers, /api/sync, /api/session, attachments) and app-private settings storage is not shell-writable. Sneaks adds it himself in the app: Settings → MCP → Add MCP Server → Name `ESPN Sports`, Transport `Streamable HTTP`, URL `http://127.0.0.1:8791/mcp`, no headers. Until he does, item 1 can only verify the server side, not the in-app config — mark it exactly that way.

## Verify, PASS/FAIL per item, with evidence
1. CONFIG AS CLAIMED — the configured MCP server in the app matches what Muse reports (name, URL/transport, no extra servers, no API key stored where none is needed).
2. SCORES — a live tool call returns today's scores for each league Sneaks follows (default list until he narrows it: NBA, NFL, MLB, NHL), with game status (scheduled / in progress + clock/period / final) on every game.
3. SCHEDULES — a tool call returns upcoming fixtures (at least the next 7 days) for the same leagues, with start times and timezone handling stated.
4. STANDINGS — a tool call returns current standings for the same leagues (conference/division grouping, W-L, games back where the league uses it).
5. SOURCE TIMESTAMPS — every scores/schedules/standings payload carries a source timestamp or data-age/freshness value; state exactly which field, and how stale the data was at call time. A payload with no timestamp = FAIL this item, not a pass with a note.
6. KNICKS SPOT-CHECK — one NBA call narrowed to the New York Knicks returns their latest result, next fixture, and current standing, all consistent with items 2–4.
7. NO SIDE EFFECTS — verification changed no config, installed nothing, and left the Seeker bridge endpoint (https://127.0.0.1:8686, TLS-pinned) serving as before.

## Report format
PASS/FAIL per item 1–7, one line of evidence per item (tool name called, league, timestamp value seen). Anything you could not check = FAIL to verify, with the reason — never inferred.
