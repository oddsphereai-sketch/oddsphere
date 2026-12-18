# December18 NBA continuous Total reliability R51 — owner-approved provisional release

Starting remote main: `1ab7728b21ab6abaf2f9ca64a271f48f2b7c2330`.
Dedicated branch: `codex/nba-total-recommendation-calibration-20261218`.
The live production model at preparation is R50. On December18 the owner answered
“Approve provisional R51 release” after reviewing the exact candidate and tradeoffs.
See the scoped exception in docs/model-change-safety.md. All CI checks, protected
PR merge and actual production verification still apply. The runtime code and
frozen head are unchanged from reviewed commit36b76be136fb.

## Actual problem and selected correction

The unshipped research R66 calibration multiplied a constant conviction feature
by the sign of the source probability. A source Over probability moving from
0.4999999 to0.5000001 jumped the calibrated probability from0.412656353 to
0.587343647. That is a17.47 percentage point confidence jump at a near-tie.
On the older70 games, R66's five newly promoted recommendations went1–4 with
mean confidence63.67%; its continuing recommendations actually improved.
R66 is retained as a frozen comparator and is not the production candidate.

Seven alternatives were declared and tested in two consecutive research scopes.
The second scope's declared primary, research R73, replaces the discontinuous
sign features with a learned Over intercept and smooth signed log-odds features.
Both quoted outcome prices enter the source-frozen calibration as costs. A zero-
update posterior preserves the original source probability exactly. Full point
parameter uncertainty and the source-release scale mixture remain integrated.
This is a learned directional correction, not a chosen Over shift, quota or
fixed point adjustment. No coefficients were retuned to today's all-Over result.

Selection closed2026-12-18T13:40:11Z. Frozen predictions for the same12 early
source games were generated13:44:44Z and sealed13:48:34Z. All12 were still
scheduled at the13:51:41Z status check. Their first tips are00:00UTC December19.
No December18 outcomes were used. The original R66 freeze remains unchanged.

## Saved-source comparison and limits

These are chronological counterfactual comparisons against actual saved inputs
and original achieved records, not the site's achieved results and not an
untouched confirmation. The85 eligible original source laws comprise70 older
release games and15 actual R50 locked games. Another46 missing-law originals
stay literal controls. Do not blend the older releases into current R50 results.
All outcomes were already opened during adaptive research; preserve every
failed alternative. The new12-game freeze is prospective but has no results yet.

| Total, eligible85 | Actual saved | R66 research | R73 selected |
| --- | ---: | ---: | ---: |
| Correct directions |41|50|49|
| Actionable count |29|28|31|
| Actionable wins/losses |15–14|17–11|20–11|
| Flat-price units |−0.0871|+4.6634|+7.4586|
| Brier |0.254067|0.252743|0.249369|
| Log loss |0.701288|0.699503|0.692341|
| Total MAE |13.49899|13.39903|13.25312|

Older70 recommendations improve from R66's12–10 in22 to15–10 in25. Original
saved production was15–14 in29; the R73 gain over the prior candidate includes
three additional winners and no additional losing recommendations. Older
correct Total directions are32 actual,39 R66 and40 R73. Across85 originals,
R73 has15 promotions (10 winners) and13 demotions (6 original winners).

On the15 actual current-release R50 locks, Total directions are9 actual,
11 R66 and9 R73. R73 therefore gives back two R66 directions while staying
level with actual R50. The six new R73 recommendations are5–1; actual R50
had zero actionable Totals in that cohort. ML remains11 correct and Spread7,
with their full source fields, probabilities, prices and grade decisions exact.
R73 improves current Total Brier0.239980→0.231975 and MAE10.87339→10.40118.

Leading all-grade correct results across85 are53 actual,56 R66 and57 R73.
Leading actionables are35–23 actual,36–21 R66 and37–22 R73; leading units
7.0386 are slightly below R66's7.1127. Report that tradeoff, not a blanket claim
that every statistic improves. Score bunching and future hit rates are unproven.

Broad mean probability-versus-hit-rate gap improves6.71→0.78pp, but descriptive
fixed-ten-bin ECE worsens6.71→7.91pp (older70 9.62→10.68pp). Current15 ECE improves
6.89→5.04pp. A20,000-draw fixed-seed15-date clustered bootstrap gives total winning-
recommendation gain95% interval−6 to+19 and unit gain−3.09 to+19.28. These intervals
cross zero; neither this diagnostic nor owner approval establishes reliable future
accuracy. No model selection or tuning followed this descriptive report.

## Same-input current board and source ownership

The real12-game December18 pipeline ran read-only at14:21:40.425Z inputs.
Its exact cached-source replay preserved all12 ML/Spread intelligence contracts.
R50-parent Total actionables1→R51 candidate7, with7 promotions and1 demotion.
All12 candidate directions are Over. The earlier sealed12:33:47.886Z source
frame separately has5→8 Total actionables. These are different source times;
neither is a publication or a promise that later live prices keep those counts.

The original R50 forecast is a frozen first-stage predictor. It retains its
original execution-book exclusions and native Margin/ML/Spread law. The new
Total head then binds confidence and final grade to the exact paired prices at
the selected final execution book. The receipt stores the original parent
execution book separately from that final book. In36/85 historical sources and
4/12 early prospective inputs those books differ. Do not claim that the final
book is absent from every upstream feature. It is not counted again as an
independent vote in the new head. Re-running the parent for a changed book would
change the original ML/Spread contracts and invalidate this saved-source study.

Full native Total CDF ownership, positive team scores, unchanged original
winning margin, exact-line probability and quoted-price consistency are checked.
Point, uncertainty and calibration coherence protections match the frozen
research grammar. Missing/ambiguous/cycling offers keep the entire original
forecast; they do not delete a market or add a new No Play. Unexpected failures
still fail closed. Unpriced games retain the whole source prediction and normal
coverage. No new member-facing qualifier or audit text is added.

## Releases, persistence and locks

- Model/record: `nba_professional_unified_2026_12_18_r51_continuous_total_reliability`.
- Marriage: `nba_market_marriage_2026_12_18_r53_continuous_total_reliability`.
- Total: `nba_total_reliability_2026_12_18_r1_continuous_source_calibration`.
- Total feedback: `nba_total_reliability_feedback_2026_12_18_r1_shared_final_stream`.
- Parent feedback: `nba_native_total_feedback_2026_12_18_r7_reliability_source_stream`.
- Lock coherence: `nba_lock_coherence_2026_12_18_r7_source_preserving_total`.
- Frozen head SHA256: `75f61159b2013c1033f1d66a8d7079608a7643d10a22f69f3002e87ee4ae7938`.

Independent input releaseR43, grade policyR31 and native MarginR2 are unchanged.
One canonical champion module defines the model identifier. The existing leased
`prediction_pipeline:nba` remains the only prediction writer. One approximately
4.3KB integrity-checked latest-state cache adds one steady-state read/upsert;
the original Total grade stream feeds both heads with no additional history
scan. Initialization also reads the current original R6 parent once. Recovery
from a successful parent write followed by a failed new-head write teaches each
head exactly once. Bounded caches avoid repeated law/quantile calculations.
No new paid source, cron, per-card query or raw money/ticket history is added.

Teachers require exact original lock/line/side/price/model/root, an actual
score-ingest final and availability at least five hours after tip. Full database
sub-millisecond ordering is preserved. Pending finals wait until available;
late-discovered eligible finals learn in current-state order without backdating.
Pushes teach score/noise, not a fabricated binary outcome. Cache integrity,
source prices, uncertainty and source-final clocks are validated before use.

New R1 payloads store the literal original parent projection separately and
hash the original native Margin receipt. Existing R50/R48/earlier locked
payloads remain authoritative before any new validator. No original projection,
price, grade, probability, stake, evidence, grade result or tracking row changes.
The old R6 feedback checkpoint also remains untouched. Rollback is future-only
R50 code; preserve all already created R51 locks and both state caches.

## Release qualification

The three new tests cover85 source numerical oracles plus12 pregame inputs,
241 independent Normal CDF points, four quadrature shapes, prior identity,
near-tie continuity, coherent full-law fallbacks, offered prices, exact ML/Spread,
positive scores, source immutability, legacy/new locked reader precedence,
lock coherence, pushes, corruption, sub-millisecond availability, shared-stream
once-only learning, lease refusal and partial-write recovery. A dedicated PR
workflow runs these and the existing writer/native/discovery proofs.

Required local qualification includes `npm run verify:model-change`, focused
NBA writer/reader/lock tests, scoped lint,8GB TypeScript check and normal Next
production build. Fresh-base integration, required PR checks and live adoption
must still pass. This document does not assert that unrun checks have passed.

The frozen R66 and R73 comparisons are checked after tonight's finals by the
existing one-time next-morning task, using one shared bounded final capture.
Keep the early frozen comparisons, any later T60 adapter and actual achieved
public locks separated by method, release and lock timestamp. No retuning or
production tracking writes are authorized by that results task.
