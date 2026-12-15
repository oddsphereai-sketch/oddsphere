# NBA parent-receipt feedback repair — December15 candidate

Base: `f5a3dcd3fa06c51ad7adc80e8482ba2089097c0c`. This is a minimal learning
correctness repair, not the larger experimental positive-signal/conditional
Margin model. No historical prediction, price, grade, stake or locked payload
is rewritten. No member copy or directional quota is added.

## Failure and scope

The shared Margin learner selected only Spread rows whose root calibration was
MarginR2. Conditional SpreadR1 records retain the valid original MarginR2
receipt below that root. The source query therefore skipped39 genuinely locked,
auto-scored, same-parent finalized games. The live state remained220 observations
at December11 despite successful later refreshes; active TotalR5 advanced to259.
A strict query-filter mock reproduces the failure with identical original receipt
and final: child root0 updates, parent root1. Existing older fake-query tests did
not implement the root-label predicate and consequently missed this interaction.

Model/recordR48, marriageR50 and Margin calibration/feedbackR3 now identify the
prospective behavior. Frozen R2 coefficients, coefficient covariance, team and
process variances, observation law and native mixture remain numerically exact.
R3 has a new runtime hash; its scientific candidate remains C47. The new immutable
bootstrap is exactly old bootstrap204 plus55 genuine original observations in
`max(tip+5h, official graded_at)` order. It is259 observations. The productionR2
checkpoint and every earlier artifact remain unchanged. The seed includes its
source list, previous bootstrap hash and observation checksum. Seven unsealed
reviewed December12 publications are benchmark-only and never become teaching
locks. No post-tip/correction/future source teaches the candidate.

The bounded existing finalization visitor can select exactly R2, R3 and frozen
conditionalR1 roots for this caller. Each row must additionally bind its exact
original parent release/hash, root relationship, original source/lock/final
clocks, teams, official score and no-correction receipt. Unknown/crossed heads
remain excluded. Inclusive microsecond paging,24-hour commit overlap, original-ID
ledger, pending finalization, page/time/byte caps and all-or-nothing checkpoint
handling remain. Total callers retain their exact single-root query.

The only checkpoint persistence remains the ordinary NBA pipeline under its
existing `prediction_pipeline:nba` lease. No new job, timer, provider call, AI
call, refresh, waiting quota or manual checkpoint write is authorized. Independent
R15/rosterR2/input epochR43, market-sourceR8 and public-split policy, TotalR5,
conditionalR1 shape, gradeR31, price selection, source budgets/cadence and stakes
remain. Compatible knowledge keeps both R47 and R46 and every existing predecessor.

## Actual records and whole-system comparison

The frozen benchmark contains801 literal public market records for267 completed
games through December14:780 formal locks and21 exactly reviewed original saved
December12 publication fields. CurrentR47 has26 games: ML14–12, Spread13–13,
Total10–16. Its25 favoriteML/19 underdogSpread/18 combined/25 Under pattern is
real. Earlier ML favorites were already common; recent underdog-cover and Under
concentration increased. On identical19 complete current-stage originals, raw
ML13 correct becomes published10, raw Spread12 becomes published8; raw11 Overs
become published1 without adding correct Total calls. Market reading is active;
this is not evidence to force upsets/Overs or blindly follow public money.

R3's counterfactual numerical comparison retains all116 comparison games after
November23; older-than-bootstrap cases keep the actual original result. All
opened labels are adaptive retrospective evidence, not pristine future wins or
new tracking. Current26 ML14→15, Spread13→15, Total10→10:37→40 correct calls/78.
Broader ML70→71, Spread56→56, Total52→52:178→179/346 decided calls (two pushes).
Whole-market mean Brier .255148→.252884; current .266489→.253824. Margin MAE
10.716→10.662 points overall and11.346→10.970 current. Probability and direction
regressions in the older six-gameR46 cohort remain; this is a modest correctness
improvement, not a claim that all NBA accuracy or compressed margins are solved.
Date-cluster95% uncertainty spans no improvement. User explicitly requires the
whole picture; one removed moneyline Lean is not an automatic veto.

The isolated stored-source price/grade probe reproduces124/124 original ML/Spread
grades for62 affected games. Actionables38→41 (five promotions/two demotions),
current19→22; Best count is reported in the offline ledger. Original-public
ML flat-unit net1.939 versus tested source1.019; Spread4.067 versus5.911.
Combined modestly improves. Four earlier retained source prices differ from the
later actual publication, so these are explicitly source-price diagnostics,
not qualified public execution ROI or actual bankroll results. The formal55-game
source/lock stratum is reported separately. No thresholds/stakes change.

Research evidence is retained at
`ops-local/learning-lab/nba-whole-system-audit-20261215/REPORT.json`, with frozen
inputs/runtime, per-release comparisons, every alternative, source/price limits,
strict discovery regression, independent native CDF/moment oracles, future/own
outcome poison, duplicate/pending controls and a network-disabled18-step exact
reproduction. Larger F1/F2/F4 models remain offline and are not part ofR48.

## Required engineering and publication proof

A release requires exact new-seed reproduction and unchanged numerical head;
strict four root/parent combinations and foreign/crossed/source-clock refusals;
old-ID/pending/duplicate/finalization paging and incomplete-read failure; actual
native price/grade/reference/execution and current board impact; original locked
writer immutability and literal old/new reader pair precedence; focused NBA,
`npm run verify:model-change`, type/lint/default and hosted build/realPG gates;
fresh-main clean/no-overlap integration and protected expected-head/tree PR;
then ordinary deployed release/lease/checkpoint/coverage/member/old-lock proof.
No branch preview or offline candidate is a live fix. Publication evidence is
recorded only after those checks complete. If any item remains unverified, keep
only reproducible offline evidence and do not publishR48.

## Local release candidate verification

Full model verification, the focused Margin/native/reader/lock suites, repository
TypeScript with8GB heap, changed-file lint, and the default production build
passed on the isolated candidate. Full repository lint also reports existing
unrelated React errors; changed candidate files are clean. One pre-existing
nullable-grade test index gained an explicit original-grade presence assertion.
The first build used copied external dependency links and was invalid; a clean
lockfile `npm ci` installation and the normal default build passed. No build or
install touched the shared checkout.

The new real disposable PostgreSQL test passes root-array joins, exact parent
binding/crossed-head refusal, wrong-lease zero writes, active-lease checkpoint
persistence, pending parent→child root migration with an older gradeID, duplicate
refusal and exact JSONB state/frozen decimal-string/oldR2 payload retention.
The hosted workflow now runs this exact test and tracks its source/seed inputs.
A hosted production SELECT-only run of the new loader at13:44:58UTC returned
bootstrap259,11 original grade rows, zero new updates, no pending and a20,518-byte
checkpoint. It did not persist any candidate checkpoint or prediction.

The same-source current-board native replay covers15 games: two priced today and
13 future missing-reference incumbents. It first reproduces original prices,
probabilities and grades, then exercises the existing full intelligence/price/
posture/native member path. All Total tuples remain exact. Priced actionables
3→2: DEN Moneyline Watch→Lean is the tested promotion; both original home-spread
Leans become Watch. SA's Margin changes−3.626→−5.597; DEN−1.119→−1.378. Every
execution book remains outside the named-source set and every source/reference
is named, so execution retargeting cannot change the R7/reference input frames.
No new side or grade threshold is used, and no future outcome is available here.

Signed-in GitHub settings inspection confirmed required PRs, required
`current-main-ancestor`, strict up-to-date branches and no administrator bypass.
No settings were changed. Remote main still matched the starting base. Older
open NBA research drafts were inspected; the shared workflow/docs are preserved
from latest main, and those held branches remain behind the enforced current
base. Publication and ordinary live adoption are still pending.

## Fresh production-base integration

Production advanced to `ae84b31bd11769feb2f7c3ae562240270cc3e6cf` (CFB provider
orientation and Fresno ownership, PR1202) during the original hosted checks.
Publication stopped. The NBA branch integrated that exact new base, preserving
both registry additions and the new main's equivalent non-null legacy-grade
test assertion. Every CFB runtime/fixture/test file is byte-identical to that
new production base. The earlier preview/checks are not credited to this tree;
full model, new CFB focused regressions, TypeScript, lint, default build,
fresh-base integration safety and hosted checks are rerun for the integrated
candidate before any merge. No older held research PR or working tree is reset.
