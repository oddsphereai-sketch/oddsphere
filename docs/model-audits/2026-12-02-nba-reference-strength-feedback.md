# NBA R43: reference-strength Margin, genuine final discovery and tournament continuity

Base: `25a3033e1454a6a67c9043c757e4ea1581b1f534`. Isolated branch:
`codex/totals-spreads-replacement-20261202`. This is a prospective release;
every older public lock and its native DTO retains original precedence.

## Problems and final behavior

The R42 Margin has one scalar slope between its independent/R7 projection and
a nonexecuting named-book reference. C47 tests a matchup-dependent residual:
`reference + coefficients·[D, reference, D*abs(reference)/7] + global + homeState - awayState`,
where `D=baseR7Margin-reference`. The same final native two-Normal law owns ML
and Spread. Carry the full three-coefficient sampling covariance, team/state
uncertainty and the frozen component ratios. No grade, source, stake or price
threshold changes. This is an increment, not evidence that Spread accuracy is
fully solved; its actionable Spread return regresses in the comparison below.

Two production defects were also confirmed from read-only saved evidence:

* Both calibration checkpoints stayed at196 observations despite the eight
  genuine December1 R42 finals. Their Spread grade IDs2458517..2458538 and
  Total IDs2458518..2458539 predate the seed cursor2575076. Grades finalize
  by UPDATE, so the existing primary-key-only cursor never discovers them.
  R43 follows genuine `graded_at`, with exact timestamp/ID keyset ordering,
  inclusive boundaries, a bounded24-hour overlap for in-flight commits and
  consumed-original-ID deduplication. Reads are sport/market/current-calibration
  scoped, capped at20pages/5,000rows/4MiB and one15-second aggregate deadline.
  Incomplete reads cannot advance or persist a partial checkpoint. All original
  source/head, pregame/lock/final clocks, auto-score and correction refusals stay.
* Two December8 Cup placeholders (`401937080`, `401937079`, TBD@TBD) caused
  `professional_features` failure and blocked the rolling response. All real
  slate feature rows validate from the same311 cached finals/622 team boxes.
  R4 retains placeholders in the existing schedule, postpones scoring until
  opponents resolve, and keeps known games as strict completeness requirements.
  An existing locked native/public card wins even if later schedule metadata
  becomes TBD; that reader never reconstructs or regrades its original payload.

The two defects are independent. Actual December1 lock/capture clocks all pass;
no timestamp tolerance or locked-record repair is warranted.

## Release authority

* Model/record: `nba_professional_unified_2026_12_02_r43_reference_strength_feedback`.
* Marriage: `nba_market_marriage_2026_12_02_r45_reference_strength_feedback`.
* Margin: `nba_market_relative_margin_2026_12_02_r2_reference_strength`;
  feedback `nba_margin_feedback_2026_12_02_r2_finalization_clock`.
* Scientific head `b305ec38983411a63bce0b2ecf25fb8429e178b2addaac0a8a94d066509b2bd8`;
  runtime head `918b7bf29cd88963895d29fdb0e6730afb1870f32dc10df945f17fbd374f2a5d`.
* Total: `nba_market_relative_total_2026_12_02_r3_finalization_discovery`;
  feedback `nba_total_feedback_2026_12_02_r3_finalization_clock`;
  head `31c46cc78a4cb959f40a0a4d496615a740e4b7e5f1e921c85810bec661ab39ef`.
  Its fitted coefficients/calibration/feedback equation remain exactly R2;
  source discovery and the explicitly derived learning bootstrap change.
* Discovery: `nba_feedback_discovery_2026_12_02_r1_finalization_clock`.
* Schedule: `nba_rolling_member_board_2026_12_02_r4_unresolved_tournament_continuity`.

Keep one authoritative constant path and the existing NBA `prediction_pipeline`
lease/writer. R15 score, rosterR2, readerR7, gradeR31, named-pair referenceR1,
confidence/price/resistance/stake rules, collector budgets, provider hierarchy,
timers and member layout remain. Original R1/R2 artifacts are retained.

## Method, chronology and limits

The full private frozen packet is
`ops-local/learning-lab/totals-spreads-replacement-20261202` (ignored; research
TypeScript is compressed virtual content, never added under the broad tsconfig).
Source packet `nba-inputs-r1.json.gz` SHA
`e121db31351e60b8572a65cebcc64d861ad7503e48a3db386d77b2ccbc7bd931`.
Training103 November4–17 original facts; calibration48 November18–23.
Fit one unit-ridge regression, one training innovation-likelihood state fit,
then one native mixture location/scale calibration. Absorb location once into
the calibration-end state. No sign/window/feature/grade threshold tournament.

Compare45 previously opened November24–30 originals under the complete R42
method and all8 actually published December1 R42 locks. The45 are counterfactual
R42-method reconstructions from earlier original releases, not R42 live results.
All53 outcomes were opened before final evaluation: adaptive retrospective
evidence, never pristine or prospective performance. Actual December1 R42
results remain ML5–3, Spread4–4, Total5–3 and are not rewritten.

The earlier45 include Spread22–23→23–22; the released8 regress4–4→3–5 at their
original contracts. Combined Spread remains26–27. Spread Brier improves
.2471948433→.2463584728 and log loss .6870659383→.6849775990. ML33–20→35–18,
Brier .2452889006→.2443486371 and log loss .6858779074→.6845539780. The45-game
ML log loss worsens slightly (.6627974611→.6629355827); disclose that regression.
These small differences and repeated candidate selection limit certainty.

Full real source/offer/fixed-point/grade replay on all53:

| Cohort | R42 method | C47 |
| --- | ---: | ---: |
| ML actionable |17,10–7,−2.891881u|22,15–7,+2.530440u|
| Spread actionable |9,6–3,+2.579125u|10,6–4,+1.579125u|
| Combined actionable |26,16–10,−.312756u|32,21–11,+4.109565u|
| Combined all priced decisions |59–47,−3.438192u|61–45,+1.429076u|

Six actionable promotions: five ML wins (+5.422321u) and one Spread loss (−1u).
No actionable demotions; two existing Spread Leans become Best Angles.
This is a positive combined promotion pool, with an explicit negative
Spread-only promotion/result, not a claim every promoted market improved.
The independent native runtime reproduces all53 selected source/price/line/
probability/grade tuples; maximum mean difference8.88e−16. C47 alone keeps
every historical Total decision exact.

Original December1 baseline replay reproduces all24 published market tuples,
with maximum Margin error8.88e−16 and zero Total error. The initial offline
capture compared per-event rows to the original *whole-slate* read count and
incorrectly marked a gap. Preserve that diagnostic and its correction:
per-event exhaustion and source frontiers validate. Original per-event whole-row
hashes were not stored and are not invented; replayed original tuples match.

## Learning bootstrap and current board

The204-observation Margin bootstrap replays the same factual originals through
the frozen C47 head. The204-observation Total bootstrap starts at the exact
production R2 state196 and consumes each of the eight genuine R42 Total finals
once under its unchanged remove-frozen-mean-correction equation. These are
derived learning states, not reconstructed member history. Source snapshot is
December2 13:11:24 UTC; cursor2638986. Future feedback is current-head scoped.
New Margin follows `max(original graded_at, tip+5h)`, matching the declared
December1 input clocks and the existing Total/feature availability convention;
R1 Margin used graded_at alone. This is an explicit R2 input change, not a new
validation or release waiting period.

On the exact saved11-game/33-market December2 board, original R42 tuples replay
with zero probability error. Proposed spreads4→5 Leans (three promotions/two
demotions), ML retains four Leans/one Best/three Watch/three No Play, and Total
retains eight Leans/three Watch. Whole board17→18 actionables/one Best unchanged;
one ML and one Spread side change. No forced play or flat-board quota.
R3's newly consumed real finals can change future Total means; do not describe
this complete correctness release as numerically unchanged Total. It leaves
the fitted Total equation and all locked Total payloads untouched.

## Verification and rollback

Focused tests cover the independent53 historical plus11 current numerical
coordinates, covariance/identity/source/future controls, actual unlocked/legacy/
raced-lock writer behavior, literal old native/public reader precedence,
unknown-opponent continuity, older-ID finalization, microsecond ordering,
same-clock pages, future/duplicate refusal and budget failure. Full model,
type/lint/default and hosted build/real PostgreSQL checks, fresh-main overlap
reconciliation, protected expected-head/tree merge and ordinary production
release/source/lease/checkpoint/card/locked-byte verification remain required.
An offline pass or preview is not proof of live publication.

A future C47 rollback requires a newly identified, qualified release that
restores the R42 numerical Margin method while retaining finalization-clock
discovery and unresolved-tournament continuity. Do not restore the skipped-ID
scan, stale196-observation checkpoints or failing TBD feature path. Derive and
verify the replacement learning state under its own head from factual original
observations; never carry one head's posterior into another. Retain every R43
lock as R43 and never rewrite a locked result. This is a rollback contract,
not authorization to activate a replacement without the release checks above.
No manual provider/model/AI refresh, database shadow, second writer or historical
correction is part of this release.

## Other sports stay unqualified

C45 CBB conditional contract93–84→75–102; C49 independent-signal variant79–98;
C51 team-state surrogate83–94, all fail. C46 NFL improves11–15–1→14–12–1 but
collapses every original confidence to52.188–52.423%, with no actionable
promotion, and remains inactive. C48 larger historical NFL residual and C50
weekly state both regress in2024/2025. Their source-pinned declarations,
coefficient/covariance files, raw results and operators remain in the private
packet; none qualifies an NFL/CBB release or the separately inactive AI reader.
