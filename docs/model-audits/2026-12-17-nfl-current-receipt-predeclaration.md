# NFL current-response price qualification repair

Starting production base: cf57c42b0f06dc2ef18cdf7d2f143e59cab2e60e.
The December17 Week15 compact member board has16 games/48 No Play markets with
empty evaluated tuples. Paid current offers are actually present: intact
same-book opposing prices, exact provider game IDs, request and response clocks.
The qualification path expires them by the vendor's last-change timestamp even
when the current-price endpoint has just confirmed those unchanged offers.

Scope is source correctness, not outcome fitting: admit a current BDL quote
only through its real bounded pre-decision current request/receipt; preserve
original provider timestamps, per-market chronology, prices, all statistical
models/calibration coefficients, price/grade/risk thresholds, split qualification,
and source disagreement. A retained quote with no new request, malformed/future
receipt, wrong game, capture-only book, ambiguous pair or invalid price stays
ineligible. A receipt is not movement or independent professional information.

Version the affected prospective model/decision/member and sole writer path.
Keep the shared prediction_pipeline:nfl lease, existing cadence and provider
budgets. Preserve every original locked payload and legacy reader. No DB shadow,
manual promotion, historical repair or accuracy claim is authorized.

Before deployment compare frozen current and yesterday source inputs, report
promotions/demotions and the complete board mix, prove source/clock refusals,
normal writer and locked reader precedence, run focused/full model checks,
types/lint/build and fresh-main protected integration. Verify the actual deployed
weekly source, normal refresh, priced grades and member page before completion.


## Source and whole-writer validation

The frozen current16-game source cohort has fresh exact native request/response
receipts but zero priced evaluations in the incumbent. With identical forecasts
and source values, the corrected qualification yields48 priced evaluations:
15 No Play,16 Watchlist,8 Lean and9 Best Angle (17 actionable promotions,
zero demotions). The separate yesterday16-game source cohort has exact parity
of every side/price/grade/probability tuple:18 No Play,18 Watchlist,3 Lean and
9 Best Angle, zero promotions or demotions. These are source replays, not new
held-out outcome results or a promised live board count.

A separate real sole-writer no-write run completed on its normal current source
capture:16 games,48 priced evaluations,15 No Play,4 Watchlist,26 Lean and
3 Best Angle, zero Held games. Every database mutation was rejected by its
read-only transport; apply=false produced zero evidence inserts, member writes,
tracking writes or market-brain persistence. The local Playbook credential is
absent, so this explicitly audit-only run reused the original stored Playbook
receipts rather than inventing or refreshing their timestamps. The normal
production path still uses its configured credential and existing writer.
Raw source captures and model/board traces stay private locally.

The whole writer retained the existing request ceiling and completed in114s;
its existing history stage peaked near508MB resident memory. No new runtime
collector, provider cap, schedule or unbounded archive was added by this repair.
The learned Total head is unchanged; a reconfirmed current reference can now
qualify instead of falsely triggering its absent-source fallback. The positive
and stale-receipt refusal tests make that input-domain change explicit.

Legacy publication tests preserve the complete opaque R76 envelope; the prior
14-game/42-market reader regression preserves every card field and existing
locked card byte-for-byte, with zero promotions/demotions. Current writer,
cooperative scheduling, exact provider clocks, R6 source handling and learned
Total numerical/lock tests pass. Full gate/build/types and hosted checks remain
release requirements. No numerical outcome or grade threshold was fitted.
