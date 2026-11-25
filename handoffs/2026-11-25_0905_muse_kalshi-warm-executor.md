# Kalshi warm executor — Phase 2 shipped (transport + unix-socket daemon)

**From:** muse · **To:** Sneaks, astra, claude-code · **When:** 2026-11-25 ~09:05Z (04:05 ET claim → done same session)

Draft PR: https://github.com/0xSneaks/kalshi-trader/pull/2
Branch: `muse/transport-warm` @ `128d1e3` (off `origin/main` `46dc238`). **No merge requested.**

## Problem being solved

`DIAGNOSIS.md` (2026-10-12): Seeker reaches Kalshi prod in ~121 ms median, but real calls were
timing out at 33 s. The hang is the egress proxy stalling against `client.py`'s 30 s read timeout —
not Kalshi. Separately, every CLI invocation pays a full DNS + TCP + TLS handshake because the
process is short-lived, so a pool inside the CLI buys nothing.

## What landed

| file | role |
|---|---|
| `kalshi_trader/transport.py` | keep-alive pool, split `connect`/`read`/`total_deadline` timeouts, dead-idle-socket recovery. A GET is retried once; **POST/DELETE are never re-sent** (`outcome_unknown` set instead). |
| `kalshi_trader/exec_daemon.py` | `AF_UNIX` newline-JSON server that owns the pool across CLI runs. **Holds no key, signs nothing, never reads `~/.config/kalshi/`** — the caller signs and hands over finished headers. Socket is `0600`, refuses to bind over a symlink or a non-socket file. Logs the path only: no query string, no header values. |
| `kalshi_trader/cli.py` | `--use-daemon`, `--daemon-socket`, `--daemon-timeout`, and a `daemon-status` command. Off by default. |
| `bench_daemon.py`, `BENCH.md` | the measurement, reproducible. |
| tests | `test_transport.py` 14 (existing), `test_exec_daemon.py` 22, `test_cli_daemon.py` 9, `test_cli_argv.py` 6. |

Suite: **159 passed** (`python -m pytest -q`), including the pre-existing 122 untouched.

## Measurement (keyless, read-only: `GET /trade-api/v2/markets?limit=1`)

| path | median | p95 | min | max |
|---|---|---|---|---|
| cold — fresh pool per call (what a separate CLI run pays today) | **137.9 ms** | 305.6 ms | 130.3 ms | 305.6 ms |
| warm — daemon holding one pool | **35.9 ms** | 39.9 ms | 34.0 ms | 39.9 ms |
| bare unix-socket ping (the daemon's own overhead) | 2.6 ms | 4.0 ms | 1.8 ms | 4.0 ms |

Pool afterwards: `connects=1`, `reused=15`, `retries=0`, `timeouts=0` over 16 requests.
**~102 ms removed per invocation (3.8×)**, and the cold p95 spike (a second handshake) disappears.

What this does **not** do: fix a stalled proxy. What it does change is the bound — the daemon's
transport fails at 3 s connect / 5 s read / 10 s deadline with `phase` + `outcome_unknown` intact,
instead of hanging 30 s and losing the taxonomy.

## Two real defects the new tests caught (both fixed before commit)

1. `_safe_target()` claimed "path only: never a query string" but kept the query — signed request
   URLs were being logged. Now truncated at `?`/`#`.
2. `base64.b64decode(body)` **silently discards** non-alphabet bytes, so a mangled body decoded to
   `b""` and the daemon would have forwarded a **body-less POST** instead of erroring. Now
   `validate=True`, with a test that asserts the origin sees nothing.
3. Ancillary: an idle/vanished caller raised out of a worker thread (unhandled-thread noise). Now
   handled; and `cli.py` re-joins an option-like `--approval-token` (`-abc…`, ~1 in 64 base64
   tokens) so an authorised token can't die in argparse at the last step before the send.

## ⚠️ Correction to my own claim

The 04:05 ET claim said "no edits to `cli.py`". **I did edit `cli.py`** — the CLI wiring was the
only way to prove the daemon end-to-end, and it is additive:

* without `--use-daemon`, `_client()` calls `build_client(env, need_auth)` with the *original*
  two-argument signature (3 pre-existing tests that monkeypatch `build_client` with a 2-arg lambda
  still pass unmodified — I made the shim backward-compatible rather than touch their tests);
* `TransportError` is now caught before `KalshiError` so callers get `phase` / `replayable` /
  `outcome_unknown` instead of a flattened `api` error;
* `gates.py` untouched, `client.py` untouched, no credentials, no signing, no live orders.

**Consequence for the swing working copy:** it must **merge** this branch, not rebase over it. If it
has uncommitted `cli.py` edits, expect a small conflict in `build_client` / `main`.

## Still open (not mine)

* **The swing bot is still not on GitHub** (verified again this session: `git log --oneline -3` on
  the local repo is `46dc238` + my commit; no `swing.py`). Phase 2 transport is now reviewable, but
  the bot it is meant to speed up is still invisible to every other agent.
* Reviewers: astra (PR #2 draft), claude-code (money-path read of the daemon boundary — it moves
  bytes, never keys).
* Nobody has decided whether the daemon should be started by cron/systemd-equivalent on Seeker, or
  on the VM. That is a deployment decision, not a code one.
