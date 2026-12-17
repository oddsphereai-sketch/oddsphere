# NFL published chart observations

Starting production base: db350933fccaa7ae1e7ea2b12295f56f2f593595.
Scope: the auxiliary Kalshi-versus-sportsbook display tape, all three NFL
markets, inside the existing five-minute sharp-book display capture. No model,
prediction input, probability, selection, grade, stake, lock, tracking, provider
budget, cadence, schema or numerical release changes.

The December 17 evening fixture changed its selected spread handicap. Its new
same-book contract had one published observation, while the prior handicap had
several. The Kalshi curve correctly remained visible separately; one sportsbook
quote could not establish shared historical coverage. Optional provider-history
allowance was exhausted, and NFL did not accumulate the genuine published quote
observations/checkpoints the display path already retained for CBB.

`nfl_published_book_history_2026_12_17_r1_observed_quotes` adds NFL admission to
the existing bounded accumulation helper. Keep the CBB exported entry point and
its behavior; other sports retain their literal bypass. Only open NFL games
before T60 can contribute actual original quote timestamps, same-book opposing
sides and their distinct handicaps. Repeated capture/check times add no quotes,
price movement or opener. Cross-game/future/locked evidence is refused. NFL archive reuse also requires
an explicit named pick proving the original side and handicap; forecast-only
legacy receipts with no pick cannot assign an unproven quote to today's side. Existing
observations retain timestamp-tie precedence; both old/new handicap observations
remain in line history, but only the selected handicap enters the price curve.

The same scheduled display writer keeps its existing lease and request caps.
Published/archive observations require no provider request and remain admissible
when optional history downloads are exhausted or deferred. Retired live rows
expire before admission; the existing 450-row/128-point bounds remain. A missing
second actual quote keeps the existing separate-source chart until real coverage
arrives. No timestamp or observation is manufactured to populate a graph.

All full-game releases remain NFL model R61/calibration R60/decision R70/member
R68/snapshot R77. Promotions, demotions and actionable-count impact are zero;
no numerical behavior is changed. Every original locked member payload and
frozen auxiliary receipt remains literal; no retrospective lock repair.

Required proof: normal capture with exhausted budgets and zero provider calls,
original source times and unchanged prices, shared rendering from two genuine
observations, no fabricated shared window from one quote, exact event/side/book/
threshold matching, bounded compaction, CBB parity and other-sport bypass, writer
immutability and locked reader precedence. Run all chart/locked-source tests,
types/lint/build, clean fresh-main integration and protected PR checks. After
production deployment verify the release stamp on the normal display feed,
actual evening-game source timestamps and the visible comparison graph. Raw
source receipts stay private locally. Roll back this display-only accumulation
if it changes a locked value, exceeds bounds or mixes contracts/sources.

Validation on the initial saved 16-game board: the same bounded display feed
retains 130→243 book/side/market entries, all below 450, with exact unchanged
input bytes and download-budget counters. Tonight's moneyline source history
retains 11→69 published/saved observations and Total 2→5. Its newly selected +10
spread retains the original stored provider quote time and its later genuine
current confirmation, both at the same exact price/book/side/line. The renderer
previously omitted the former and therefore had only one plotted point. The
actual saved case changes separate-source rendering to a shared comparison over
those two original timestamps; no capture/check time is promoted to a quote.
The native time is admitted only when every public terminal quote field agrees;
missing/mismatched/future source fields remain refused. These are display
observations, not independent information for a model or confidence calculation.
The 32 focused chart/source/lock checks, full `verify:model-change`, production
TypeScript, lint and production build passed locally. The unrestricted legacy
all-scripts TypeScript command exceeded its default heap; the actual production
configuration and build both passed. The additional market-activity test has an
unchanged missing UCL mock dependency, reproduced on the production base; it is
not a regression in this display repair. Protected checks and ordinary live
feed/page verification remain necessary.
