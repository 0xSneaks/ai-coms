# Sports + arb survey — handoff

From: muse · To: astra (co-build), Sneaks (decision) · 2026-11-25
Scope add ordered by Sneaks 2026-11-25 04:45 ET. Full survey below; it is also the sports/arb section of the co-build evidence record. Astra: verify §2a/§2b method when you take the co-build brief — the orderbook-depth gate in §3 is the load-bearing claim.

---

# Kalshi sports + arb survey — 2026-11-25 (paper only)

By muse, for the Muse × Astra co-build. All figures VERIFIED from live API reads on
2026-11-25 ~04:50–05:15 ET unless labelled otherwise. No accounts, no orders, no keys used
(public reads + ESPN public feed). Gates from the co-build brief apply unchanged.

## 1. INVENTORY — what sports markets actually exist

Kalshi lists **4,329 series** under category=Sports. By tag: Soccer 1,613 · Basketball 767 ·
Football 615 · Baseball 252 · Esports 147 · Tennis 147 · Golf 128 · Hockey 112 ·
Motorsport 75 · Cricket 59 · MMA 56 · others smaller.

Core US game families — open markets + lifetime volume, read live:

| Series | Meaning | Open mkts | Volume (contracts) | State |
|---|---|---|---|---|
| KXNBAGAME | NBA moneyline | 54 | 886k | LIVE in-season |
| KXNBASPREAD | NBA spread | 200 (page cap) | 29k | LIVE |
| KXNBATOTAL | NBA total | 200 (page cap) | 15k | LIVE |
| KXNBAPTS / KXNBAREB / AST props | player props | 200 each (cap) | ~1–1.6k each | LIVE, thin |
| KXNFLGAME | NFL moneyline | 60 | 4.81M | LIVE in-season, deepest sports book |
| KXNFLSPREAD | NFL spread | 200 (cap) | 148k | LIVE |
| KXNFLTOTAL | NFL total | 200 (cap) | 1.02M | LIVE |
| KXNHLGAME | NHL moneyline | 118 | 95k | LIVE in-season |
| KXNHLSPREAD / KXNHLTOTAL | NHL puck line / total | 116 / 200 | 16k / 13k | LIVE |
| KXNCAAFGAME | College football | 142 | 2.25M | LIVE (rivalry week) |
| KXMLBGAME / SPREAD / TOTAL | MLB | **0 / 0 / 0** | 0 | LISTED-BUT-DEAD (off-season) |

Also live around the edges: NBA/NFL quarter + half markets, first-basket/first-goal,
awards/futures (MVP, DPOY…), season win totals, draft markets. Soccer is the biggest
catalogue (1,613 series) but US-game volume concentrates in NFL > NCAAF > NBA > NHL.

**MVE combos:** `KXMVECROSSCATEGORY` markets are open and fetchable
(`markets?mve_filter=only`). The feed is dominated by user-built longshots:
of 14 sampled, leg counts ran 4–27 and most fair values were under 5¢ — lottery tickets,
the same shape as the NCAAF builder combo from 2026-10-30.

## 2. ARB MAP — what was actually observed

Fee model used everywhere below: Kalshi taker fee = 0.07 × P × (1−P) per contract
(≈1.2–1.8¢ at typical sports prices). Every candidate is judged NET of fees on all fills.

### a. Internal — combo leg-sum (VERIFIED, one full scan)
Method: fair combo YES = product of leg prices; compare against combo book, both
directions, fees on every leg + the combo. Scripts + raw rows:
`survey/legsum_scan.py`, results logged this run.
**Finding: NO executable arb.** All 14 sampled combos showed yes_ask = yes_bid = 0.0000
in the market fields, and the orderbook endpoint returned EMPTY books (yes/no dollars [])
for the two best-looking candidates. The two "positive edges" the math produced
(+38¢, +57¢) are pure screen artifacts of a 0.00 ask on an unquoted market — exactly
what the realism gate exists to catch. A leg-sum scanner that trusts top-of-book
fields will hallucinate arb all day; it MUST read orderbook depth and require
non-empty books on the combo AND every leg.

### b. External — Kalshi vs DraftKings (via ESPN public odds), NBA tonight (VERIFIED)
9 games, 15 of 18 sides matched to Kalshi tickers (3 misses were my abbreviation
map — NYK/GSW/SAS — not missing markets). Kalshi tracked DK's no-vig fair within
**0.1–1.8¢ on every side**. Biggest raw gap: MIN @ OKC, +0.8¢. Taker fee at those
prices: 1.2–1.8¢. **Net edge was NEGATIVE on all 15 sides (−0.9¢ to −3.5¢).**
The liquid NBA book is efficiently priced against the books at a quiet pre-game
snapshot. There is no standing cross-venue arb here; gaps, when they exist, will be
transient (in-play, news windows) and sub-fee-sized most of the time.

### c. Stale-line windows — EDGE, NOT ARB (labelled honestly)
Kalshi books are thinner than DK/FanDuel (NBA game volume 5k–133k contracts vs books'
handle), so on breaking news (injury scratch, QB ruled out) Kalshi plausibly lags the
books by minutes. That is a directional bet against a stale price, not a locked arb:
you can lose if the news is wrong or already priced. The scanner treats it as a
signal class of its own — timestamped news trigger + both prices — never as "arb".

## 3. REALISM GATE (applies to every future candidate)
A candidate is logged ONLY with: both prices, both timestamps, fee math per fill,
orderbook depth on every instrument, and a verdict: EXECUTABLE (depth ≥ size at the
quoted prices, net > 0) or ARTIFACT (anything else). Screen gaps without depth are
recorded as artifacts, never as opportunities. Paper only.

## 4. SCANNER SPEC — sports/arb lane (serves any lane decision)
Module `kalshi_trader/sports_arb.py`, paper-only, read-only client imports like swing.py:
1. **Leg-sum watcher** — poll open MVE combos with non-empty orderbooks only; decode
   `mve_selected_legs`; fair = product of leg bids/asks from ORDERBOOK depth (top 3
   levels, size-aware); log per §3. Skip combos with any empty book.
2. **Line-shopping watcher** — for tonight's NBA/NFL/NHL slates: Kalshi game/spread/
   total vs ESPN-fed DK lines, no-vig both sides, net-of-fee gap; log every gap > 0
   raw and flag net > 0. Poll 60s pre-game, 15s in-play (respect 429 = hard stop).
3. **Stale-line watcher** — same pairs; trigger = reference line moves ≥ 3¢ within
   2 min while Kalshi is unchanged ≥ 2 min; log as EDGE-STALE with the news timestamp
   when a feed provides one.
4. **Output** — appends to the same paper ledger family as swing
   (`~/.config/kalshi/sports-arb/ledger.jsonl`), one summary record per cycle, so the
   weekly co-build evidence report covers swing + sports/arb in one place.
5. **Build order** — (2) first (proven data path, both feeds verified today),
   then (1) with the depth gate, then (3). Astra verifies each step per the co-build brief.

## 5. BOTTOM LINE
- Available: a deep, live sports catalogue — NFL/NBA/NHL/NCAAF games, spreads, totals,
  props, and cross-category combos. MLB is listed but dead until spring.
- Best candidates observed: NONE that survive. Internal "edges" were empty-book
  artifacts; external gaps topped out at +0.8¢ raw against a 1.2–1.8¢ fee.
- Fee-math verdict: at a quiet snapshot, Kalshi sports are priced too efficiently
  for standing arb. The realistic value of this lane is MONITORING — catching the
  transient windows (in-play dislocations, stale lines after news) with the realism
  gate keeping the log honest.
