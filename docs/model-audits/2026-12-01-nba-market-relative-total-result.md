# NBA Total C28 — market-relative residual replacement

Implementation target: model/record R40, marriage R42, Total calibration/reference/feedback R1. Starting base `5a5ab961c8d735cae89d573c0701448f2b621ba4`. This file records qualification and implementation; production verification is separate. No extra future-slate/count waiting gate is imposed.

## Problem and mechanism

The old complete R7 Total forecast has a +7.9939-point mean error in the later38 comparison. The source does not support claiming the market reader never ran: its original factual trails, knowledge state and point consequence are retained. Instead, its complete score remains poorly calibrated relative to the independently captured professional Total.

C28 learns `actualTotal-referenceMean = state + beta*(baseR7Total-referenceMean)`. It estimates beta=.1066001954, daily state innovation variance=.1357576237 and observation variance=274.4037163 on103 November4–17 games available before November18 noon UTC. The48 November18–23 calibration games available before November24 noon UTC set mean correction−2.6992156612 and variance multiplier1.4702977660. Beta variance=.2302963147 contributes predictive uncertainty; it is not a manually chosen blend. The final Normal Total law owns both scores, exact-line probabilities, side, price selection and grades. Margin remains unchanged.

One current, attested, nonexecuting named-book pair supplies the reference: Pinnacle, Circa, Bookmaker, in that order; freshest valid provider lane within each book. Existing R7 pair/identity/time/line/price guards apply. A same-clock incomplete older batch does not erase a newer complete pair. No provider votes are added. Quote prices map into the declared base R15 Normal coordinate; the new learned predictive variance is not retroactively used to reinterpret the original reference. Missing qualified references retain the base R7 path and an explicit unavailable-reference receipt. There is no retail substitute.

The scalar state learns from prior factual results admitted at their availability clock, never future outcomes. The bootstrap retains196 consumed original IDs and the learned state after November30. New ordinary auto-score finals require exact same-head original locked Total receipts; manual/history corrections are not training data. The five-hours-after-tip lower bound plus original grading timestamp is an admission clock for completed results, not a publication waiting period.

Frozen head SHA `b5b510e980cbb43f6f54eba2f00e74f3e6eafe282c0757306651fba55b0511f1`; frozen before the separately sealed check. Full membership and fit source hash are checked in with the head. C24–27 remain closed failed experiments, not active alternatives.

## Original-price comparisons

| Comparison | Incumbent | C28 |
|---|---:|---:|
| Later38 Total directions |17–20–1|25–12–1|
| Brier / log loss |.264781 / .723487|.236469 / .666028|
| Mean absolute error |14.2958|12.8917|
| Mean signed error |+7.9939|+3.4754|
| Actionable count / result |7 /4–3|11 /7–4|
| Actual executable one-unit return |+.6797|+2.4757|
| November30 sealed7 directions |3–4|4–3|
| Sealed7 Brier / log loss |.256609 / .706381|.242583 / .678155|
| Sealed7 actionable result / units |0–1 /−1.0000|1–1 /−.0909|
| Combined45 directions |20–24–1|29–15–1|
| Combined actionables / result / units |8 /4–4 /−.3203|13 /8–5 /+2.3848|

Later38 includes9promotions(6–3,+2.5666units),5demotions(original2–3,−1.1385units), net+4actionables. November30 adds2promotions(1–1) and1demotion(original loss). Combined:11promotions(7–4),6demotions(original2–4), net+5. Grade policyR31, price limits, source/freshness/injury/resistance rules and stakes are unchanged. No Best Angle is forced.

Training/calibration results are excluded from the comparison. The later38 are original R39 forecasts but have been opened during repeated candidate research; they are not a pristine independent trial. November30's full scores, probabilities, sides, grades and executable prices were frozen before this chat first read those seven results. It is a sealed completed-slate retrospective check, not proof of pregame publication or future performance. Existing original locked picks remain the public historical record.

The20,000-replicate paired day-cluster bootstrap(seed20261201) over five replication days gives correct-side-rate delta95% interval+.0357..+.2973 and actionable-unit delta−5.1140..+8.4545. Combined six days gives+.0556..+.2826 and−4.3569..+9.2771units. Few clusters and repeated candidate selection limit those intervals; the single sealed day cannot estimate between-day uncertainty. No durable-profit claim is supported.

All45 candidate selections are Under, from the learned residual/source relation, not a fixed-direction rule. Tests explicitly produce both Over and Under. Direction concentration and the short sample are material limitations; probabilities and original quote opposition remain visible rather than relaxed to produce plays.

## Current board and runtime parity

December1 saved forecast clock14:33:35.354UTC: all8 games have complete original price/split frontiers and qualified Pinnacle pairs. Raw bounded reads retain14,554price rows and4,714split rows (242,020gzip bytes); no provider/model request or database write. Original replay reproduces all24 side/grade/line/price decisions exactly.

Totals:3Leans/5Watch→5Leans/3Watch, three promotions and one demotion, no Best Angle. ML remains1Lean/7Watch. Spread remains1Best/3Lean/4Watch. Every nonTotal selection, grade, contract and executable price is exact. Runtime checks on the38comparison plus7sealed games reproduce the frozen full decisions, with maximum mean/sigma numerical difference3.553e−15; nonTotal probability cancellation difference≤1.11e−15.

## Storage, locks and release controls

Readers load one shared read-only context per rolling board. The existing `nba-daily-refresh` callback alone persists the compact head-specific checkpoint under its existing `prediction_pipeline:nba` lease. Incremental grade-ID pages contain scalar calibration fields, not full snapshots. Compressed consumed IDs prevent duplicate learning; pending IDs retain unfinished/future result receipts. Initial checkpoint912bytes; a tested ten-season12,000-ID ledger remains below50KB. Retention550days is renewed by the existing refresh; no new table, schema, cron, alternate writer or process cache.

New records store the exact applied Total calibration version and grounding receipt. Prior locked payloads, all fields and complete original member cards retain literal precedence. Tests exercise both immutable writer/lock authority and reader precedence, including an R40 dynamic Total unable to replace a legacy lock. Rollback affects future evaluations only.

Qualification checks: complete model-change suite passed (optional real PostgreSQL proof skipped because URL is unset), focused NBA arithmetic/source/reference/state/leased-writer and lock tests passed, TypeScript passed. Local default Turbopack cannot traverse the external dependency symlink; webpack needs Google fonts whose DNS is unavailable locally. Local compiler verification uses the documented font-network fixture only; hosted preview must pass the actual production build before merge. Final lint/build/fresh-main/no-overlap/protected-head/tree and ordinary production version/source/writer/reader/lock checks are recorded in the release evidence, not presumed from this note.

Reproduction facts/scripts/heads/results and SHA manifest are retained under ignored `ops-local/learning-lab/nba-total-native-replacement-20261201`; they include original saved frontiers/tapes and sealed-decision receipts, not credentials. Read-only saved-data research and pure offline math only. CFB403 and NFL56 Total originals are separately retained under `football-total-native-inputs-20261201`. Their scoring families and release groups require their own candidate; this NBA result does not qualify them or fix NBA Spread accuracy.

## Compiler transport repair before first production release

The first hosted build failed at artifact hash validation. The normal local Turbopack build independently reproduced it: betaVariance .23029631473408554 became .23029631473408552 and trainingEndState.mean2.2897652385627842 became2.289765238562784 in emitted numeric literals. This is not permission to tolerate a changed checksum. Store the frozen canonical JSON as an exact string envelope, verify its SHA256 before JSON.parse, and expose the original head hash. All parameters, membership and predictive outputs remain exact. The head body retains SHA b5b510e9…; the learning bootstrap body is SHA a6c311dff38cbac9dd143c0a5b38da79a05befdfc1ecff04ba2daa0f26595a24. No R40 behavior was live during this packaging repair. Corrupt-number/body/hash controls and all45 frozen runtime coordinates pass; the normal local Turbopack compiler/type/page-data phase now succeeds with its local font-only fixture. Hosted real build is still mandatory.

The hosted PostgreSQL workflow also found its isolated NBA route mock missing the newly imported feedback dependency. Add that mock with exact existing writer-owner/lease assertions; keep every original props timing and failure-isolation check. The focused actual-route test passes. Neither repair changes forecast fitting, grade rules, source thresholds or locked history.
