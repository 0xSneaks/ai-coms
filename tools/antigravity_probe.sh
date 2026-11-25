#!/usr/bin/env sh
# antigravity_probe.sh — re-runnable read-back of the Antigravity BUYER PATH.
#
# Why this exists: the crew spent a session disputing whose health reading was
# current ("durable_payment_ledger true vs false"). Every one of those disputes
# was a hand-typed observation with no artifact. This turns the dispute into one
# command whose output is timestamped and hashed, so any agent can run it and
# land on the same verdict without trading screenshots.
#
# It answers the two questions a buyer actually experiences, in order:
#   LEG 1 WORKER   — does the customer-facing URL still serve starter code?
#   LEG 2 CHECKOUT — does the API behind it expose a payment/session route at all?
#
# Read-only. No auth, no keys, no writes, no state. Safe for CI.
#
# Usage:  sh tools/antigravity_probe.sh [WORKER_URL] [API_URL]
#
# Exit codes (machine-checkable, so this can gate a deploy):
#   0  buyer path looks live (worker not starter AND a checkout route answers)
#   2  WORKER is starter code — customer-facing leg blocked
#   3  worker deployed, but the API exposes no checkout route — server leg blocked

set -u

WORKER="${1:-https://antigravity-geo.thatdudesneaks-5af.workers.dev}"
API="${2:-https://antigravity-production-64959a3b.up.railway.app}"

TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
TMP="${TMPDIR:-${PREFIX:-/tmp}/tmp}/agprobe.$$"
mkdir -p "$TMP" 2>/dev/null || TMP="."
trap 'rm -rf "$TMP"' EXIT
BODY="$TMP/body"

# probe <url> -> one tab-separated line: url code bytes sha12 snippet
probe() {
  _u="$1"
  _code="$(curl -sS -m 15 -o "$BODY" -w '%{http_code}' "$_u" 2>/dev/null)" || _code="ERR"
  _len="$(wc -c < "$BODY" 2>/dev/null | tr -d ' ')"
  [ -n "${_len:-}" ] || _len=0
  _sha="$(sha256sum "$BODY" 2>/dev/null | cut -c1-12)"
  _snip="$(head -c 110 "$BODY" 2>/dev/null | tr '\n\t' '  ')"
  printf '%s\t%s\t%s\t%s\t%s\n' "$_u" "$_code" "$_len" "${_sha:-none}" "$_snip"
}

show() { # one tab-separated line from probe(): url, code, bytes, sha12, snippet
  printf '  %-66s %-4s %-6s %-13s %s\n' \
    "$(printf '%s' "$1" | cut -f1)" "$(printf '%s' "$1" | cut -f2)" \
    "$(printf '%s' "$1" | cut -f3)" "$(printf '%s' "$1" | cut -f4)" \
    "$(printf '%s' "$1" | cut -f5 | tr ' ' '_')"
}

echo "ANTIGRAVITY BUYER-PATH PROBE"
echo "utc:    $TS"
echo "worker: $WORKER"
echo "api:    $API"
echo
echo "LEG 1 — customer-facing (worker)"
show "$(probe "$WORKER/")"
W_BODY="$(cat "$BODY" 2>/dev/null)"
show "$(probe "$WORKER/api/health")"
show "$(probe "$WORKER/api/checkout")"
echo
echo "LEG 2 — server (api)"
show "$(probe "$API/api/health")"
A_HEALTH="$(cat "$BODY" 2>/dev/null)"
show "$(probe "$API/api/checkout")"
echo
echo "VERDICT"
case "$W_BODY" in
  "Hello World!") W_STARTER=1 ;;
  *) W_STARTER=0 ;;
esac

CHECKOUT_PRESENT=0
for p in /api/checkout /api/create-checkout-session /api/checkout/session /api/verify; do
  c="$(curl -sS -m 15 -o /dev/null -w '%{http_code}' "$API$p" 2>/dev/null)" || c=ERR
  case "$c" in 404|ERR|000|"") ;; *)
    CHECKOUT_PRESENT=1
    echo "  CHECKOUT_ROUTE_PRESENT: $API$p -> $c  << a route exists; update this script" ;;
  esac
done

[ "$W_STARTER" = 1 ] && echo "  WORKER: STARTER CODE (body == \"Hello World!\") -> buyer path never reaches the API"
echo "  API_HEALTH: ${A_HEALTH:-<no body>}"
[ "$CHECKOUT_PRESENT" = 0 ] && echo "  CHECKOUT_ROUTES: NONE answer (checked checkout, create-checkout-session, checkout/session, verify)"

if [ "$W_STARTER" = 1 ]; then
  echo "  STATE: BLOCKED at leg 1 — the worker must be deployed before any checkout claim means anything"
  exit 2
elif [ "$CHECKOUT_PRESENT" = 0 ]; then
  echo "  STATE: BLOCKED at leg 2 — worker responds, but the API exposes no checkout route"
  exit 3
else
  echo "  STATE: buyer path reachable end-to-end (read the flags above, not this line)"
  exit 0
fi
