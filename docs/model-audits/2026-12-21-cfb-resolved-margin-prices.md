# CFB resolved-wager book-price correction

Starting base: d9c4386b284cb5717848fda6a720a95915b8cf76.
Scope: future/unlocked CFB Spread sportsbook probability normalization/inversion,
composite family R65/R47/R10; full stored locked-card continuity R163/R107/R66/R49.
The authoritative single writer, sport lease, independent R7, source exclusion,
minimum two named books, clock/conflict/price/grade/stake rules remain unchanged.
R5 Total coefficients, scientific/runtime hashes, remassing and learning stay exact.
No existing historical payload, grade or outcome is corrected or reconstructed.

## Defect and controls

Book spread odds are conditional on the wager resolving: win/(win+loss), because
a push refunds. R9 normalized those prices against win+half push. When the
contract crosses an integer football score margin, identical underlying laws
could create an artificial movement signal. The private matched-law control
reproduces a -0.052027855-point old shift and ~3.2e-14 after correction. A genuine
positive move remains +0.32621167; the public focused test covers both directions,
conflicting sources and evaluated-book exclusion. Public model probabilities stay
win+half push; the numerical correction is internal Spread-only. Moneyline inversion retains the original equal overtime allocation of tied-score
mass; it does not treat an overtime winner market as a refunded wager. The new
synthetic control verifies its original public-probability target with nonzero
tied-score mass. Total reader semantics are unchanged. There is no newly fitted weight or tuned threshold.

## Exact replay and limits

The offline replay reconstructs all109 saved forecasts with original72h+opening
history, original run-start clocks and the existing incident source-trust filter.
Maximum original forecast error is5.39e-9. The actual new module, not an injected
helper, is used for final paired replay. The74 older and35 December cases remain
separate. These are already opened diagnostic cohorts, not a new untouched trial.

| Spread cohort | Old record | New record | Old Brier | New Brier | Old log loss | New log loss |
| --- | --- | --- | --- | --- | --- | --- |
| Older74 |39–34–1|39–34–1|.24584348|.24620620|.68528051|.68608812|
| December35 |17–18|17–18|.28240672|.28234533|.76503304|.76490148|

All109 games retain sides, execution prices, grades, results, units and actionable
counts across all three markets. Proper-score changes are small and mixed;
**this does not solve or establish improvement in overall Spread accuracy**.
Existing failed candidates remain rejected. Frozen historical outputs stay exact.

The December21 13:40UTC board has18 unlocked games/54markets. Old runtime paired
control reproduces the published outputs (maximum Margin error3.28e-10). New
runtime retains all54 sides/prices/grades: ML2Best/15Watchlist/1NoPlay;
Spread2Best/14Lean/1Watchlist/1NoPlay; Total3Lean/7Watchlist/8NoPlay. Zero promotions,
zero demotions, no new forced play or board contraction. New-parent Total feedback
continues to accept only original matching R5-head records, never recomputed
features or labels; bounded reads, original final clocks and duplicate refusal stay.

## Locked continuity and release gates

Stored original R64/R5 and R63/R4 synthetic native DTOs, records, lock planning
and compressed envelopes retain literal precedence under the new reader/writer.
The separate continuity test covers rolling history loss, outage, first locks,
unlocked updates, identity/clock/read failures and zero upsert on invalid originals.
It cannot restore already-lost old chart points.

Required: focused tests, type/lint, full model-change suite, production build,
hosted real PostgreSQL and CFB proof, fresh-main integration, protected expected-
head PR merge, actual production commit and ordinary scheduled writer/reader
coherence, source coverage, original locked equality and subsequent refresh.
This file is a candidate audit until those outcomes are recorded.
Private raw source data and research remain local; this file contains aggregate
technical findings and the public tests contain synthetic inputs only.
