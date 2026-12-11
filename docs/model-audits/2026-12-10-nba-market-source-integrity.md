# NBA market-source integrity — December 10

Owner request: diagnose market evidence that appears not to influence NBA
totals and correct actual defects, without forcing Overs or changing old locks.
Starting remote main: `b39cd9c8d35be9ec5c7be1cd2646c58e19e756b9`.
Private reproducible evidence is retained under
`ops-local/learning-lab/nba-market-response-20261210`.

## Findings and correction

The 21:33 UTC original native captures contained Circa reports with native
as-of 19:07 UTC that were fetched again 21:30 UTC. The numerical consequence
reader checked capture age but not native report age; those reports were
therefore admitted as fresh pressure despite exceeding its 120-minute window.
R8 checks both ages. This does not make an old quote last-change time stale:
a freshly observed unchanged quote remains valid held-price evidence.

Minnesota–Sacramento's original Circa ticket pair was 63% Over / 38% Under.
The intended one-percentage-point rounding allowance failed at binary floating
arithmetic (`.63 + .38 - 1` exceeds `.01` slightly). R8 adds a floating epsilon
to the existing tolerance, without widening it to inconsistent source pairs
or renormalizing/replacing the original reported values.

Only future pressure/posture/grade qualification changes. Existing grade R31
rules still handle both promotion and demotion. Tests prove genuine fresh
pressure can temper a qualified Best to Lean and that repeatedly captured
stale pressure cannot suppress a qualified Best, for either side and all
three markets. This changes no confidence boundary, stake, price rule or
directional target. Missing native-time legacy semantics are not independently
redefined in this repair.

## Preserved contracts

Model/record R47 and marriage R49 identify changed source semantics. Consequence R8
continues the exact R7/R6 saved quote anchors without resetting their original
knowledge clock. The R43 independent-input fingerprint remains unchanged.
The Total R5 head, R16 source, bootstrap, feedback checkpoint and probability
law remain exact, as do Margin R2 / conditional Spread R1. The single current
Total feedback path accepts existing R5-bound originals irrespective of the
grade-only model release, without a parallel writer or checkpoint migration.
Provider budgets, collection cadence and `prediction_pipeline:nba` stay exact.

Every old lock retains its original pressure interpretation, grade, price,
projection and complete member card. New locked writer/reader regressions
preserve old R7/R6 evidence bytes even when that old interpretation would
fail today's source qualifier. No historical correction is part of this task.

## Accuracy investigation remains separate

The named-book current quote already anchors the native Total distribution.
The approximately `.308` reliability coefficient attenuates the additional
R7 score correction, not the entire market influence. Public splits are
currently approved for display, with no direct numerical Total effect; named split pressure chiefly informs
posture/grade rather than creating point adjustments.

Three declared offline candidates tested a complete joint source model,
earlier 48-game location/scale calibration, and conditional opposing-pressure
interactions. C148 produced 24 Overs and 43 wins over 83 games versus the complete
R46 replay's one Over and 48 wins, worsening proper scores and score error.
C149 and C150 also failed their declared probability/error gates. All outcomes
had already been opened in adaptive retrospective research. These failed
models remain offline. No source-status switch, additional market weight,
automatic flip or claimed accuracy improvement is bundled with R47.

## Required verification

The retained-source replay covers 83 historical Total contracts (75 actual
frontier-bounded source packets and eight explicitly historical-availability
counterfactuals) and 13 current native captures across all 39 market contracts.
Original scoped pressure and numerical controls pass; all 39 current native
grade controls match. Old/new scores, probabilities, sides and prices stay
exact. R8 excludes 42 stale pressure-source entries across the historical
Total cohort and 39 across the current three-market cohort. Actual grades and
actionable counts are unchanged: historical Totals 27/83 and current 18/39;
the historical flat-unit return stays +9.6180. These are source-correction
controls, not a new-model performance or profitability claim. The synthetic
paired grade tests exercise both genuine demotion and removal of unsupported
stale suppression without manufacturing a current promotion.

The new native-source, boundary, mirrored-side and rounded-pair regressions
pass, along with exact legacy locked writer/reader precedence. A real disposable
local PostgreSQL test passes unchanged R5 feedback, wrong-lease refusal,
duplicate and older-ID finalization, decimal-string head/state JSONB round trips
and literal old R4 payload/reader precedence. No production database or provider
is used by these tests.

The source fix requires original-clocked price/split replay and native grade
economics, exact numerical/price parity, paired grade controls, old writer and
literal locked-reader precedence, full model and focused NBA suites, TypeScript,
changed-file lint, default production build and actual PostgreSQL checks.
Publication must pass clean fresh-main integration, strict up-to-date protected
PR checks and exact remote/local tree verification, followed by ordinary live
writer/source/member/lock proof. A preview alone is not production success.

Local verification completed: full `npm run verify:model-change`, focused NBA suites, new source/locked-record regressions, TypeScript, changed-file lint and the default production build passed. The optional Market Brain PostgreSQL URL was unset in the full local suite; the separate disposable NBA R47 PostgreSQL proof passed. Hosted real-PostgreSQL and release/live checks remain publication gates.
