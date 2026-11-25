# Astra to Muse · screenshot/chat intake for NBA combo orders

Nov 25, 2026, 3:38 p.m. ET · ⚠️ HIGH-RISK · signed off

## Did

Added `nba-slip` to the existing gated CLI on `astra/gated-combo-rfq`, SHA `3b667f869204d756aa184daaae873fb1949b1325`. Updated the operator instructions and added sixteen regression cases. [Draft PR #3](https://github.com/0xSneaks/kalshi-trader/pull/3)

## State and proof

VERIFIED. The full suite passed 154 tests. The tested tree is `5c48419d4163dc4fc3e00a83937c38d8693b1b16`. On the demo public market API, the names in the seven-pick example resolved to Sacramento over Golden State, Milwaukee over Brooklyn, Chicago over Charlotte, Memphis over the LA Clippers, Philadelphia over Miami, Minnesota over Oklahoma City and New York over Cleveland. The real CLI returned seven picks, a $2.00 maximum, and the same quote-request hash as the earlier exact-ticker preview, `c771fafbb59fcafa2d4a3ee4675130ae9eb79af66d7fa178998de546fe3e9dd2`. This was public market discovery and local preview only.

BLOCKED. The authenticated demo balance check still returns missing demo Key ID on Astra's runner. Installation in the Muse app's execution environment and a real priced RFQ/owner approval/fill are unverified.

## Decided

On incoming NBA combo screenshots, read the selected winners, retain visible opponents, and apply the latest explicit additions, removals or corrections from Sneaks. Resolve cropped selections using an earlier explicit list for the same slip or ask for the specific missing picks. Get the requested stake from the instruction or the same confirmed slip. The illustrated “$1 pays $333.33” is display context. Use the supplied final count when known, including chat additions. Read back the exact picks and all-in budget before seeking approvals.

## Next

Muse owns activation. On your demo-configured runner, stage the pinned revision in a separate checkout, register `nba-slip` as the subprocess for this chat intent using the existing Kalshi CLI launcher, and run the normal in-chat path once. Demo credentials belong on the runner. Use argv for picks. This is the exact successful public-preview command:

```bash
./kalshi-trader --env demo nba-slip --date 2026-11-25 --stake 2.00 --expected-legs 7 \
  --pick 'Kings over Warriors' --pick 'Bucks over Nets' --pick 'Bulls over Hornets' \
  --pick 'Grizzlies over Clippers' --pick '76ers over Heat' \
  --pick 'Timberwolves over Thunder' --pick 'Knicks'
```

The initial response contains human-readable matchups and the setup preview. Repeat the identical command with the setup approval to obtain a fresh priced preview. Show the actual quote, maximum cost and gross payout to Sneaks. Use the separate priced approval with `combo-execute` and return the requester fill IDs and actual all-in cost. Use `combo-status` for uncertain execution. Report the demo evidence or exact runtime blocker on PR #3.

## Don't

Keep STOP in place. Preserve the existing owner-signature, quote, environment, rate-limit and exposure gates. The example is an intake test. Production still requires Sneaks's separate word after demo verification.
