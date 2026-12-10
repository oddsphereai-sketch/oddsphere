# NBA lineup, minutes, pace and overtime — December10

Owner scope: improve actual prediction accuracy; publish only a qualified change.
No forced Overs, grade quotas, extra source calls or old-lock corrections.
Starting remote main: `d86334ccf1eaea5d4a758769fa9e397b9585902b`.

## Sources and chronological tests

Private reproducible evidence is retained in
`ops-local/learning-lab/nba-lineup-pace-overtime-20261210`.
Primary injury PDFs/gamebooks, verified identity bridges, actual archived source
publication/first-measurement clocks and retained immutable observation versions
qualify individual player inputs. Team-aggregate synthetic player IDs never count
as individual players. Unknown identities, missing reports and unavailable old
versions remain explicit fallback cases. No provider refresh or production write
is part of research. The comparison data was already opened in earlier adaptive
research; these are retrospective results, not a pristine forward test.

C127 selects a participation/conditional-minutes model on early/late2023 dates,
refits2023 and evaluates2024. It allocates exactly240 expected regulation team
minutes with48×participation caps and verified Out=0. Future participants omitted
by the pregame roster remain zero forecasts and count in error. On1188games /
2365team cases, minute MAE improves6.0031→4.3700, RMSE9.3082→6.9580 and
participation Brier.155172→.091116. Twenty-three baseline fallbacks and95
predeclared team warmups are counted. An opponent-adjusted player-impact model
improves2024 team PPP error slightly. Final weights use only pre2026 seasons.
However the lineup-only final Total continuation worsens RMSE/CRPS slightly;
the combined lineup/pace candidate has no tested actionable promotion. Neither
lineup candidate is activated. Better minutes alone do not establish better bets.

C128 keeps the75 selected ridge features, alpha1000 and exact tournament
preprocessing, retraining all Total coefficients/scalers after pace normalization.
Raw refit reproduces the incumbent R15 artifact to numerical precision. Observed
possessions are normalized by mean home/away aggregate team minutes to48minutes.
Full-game score labels remain actual scores including overtime; there is no
invented regulation score or fixed upward adjustment. Overtime labels require
legal elapsed-minute evidence, cross-checked against provider periods where
available; ambiguous labels are excluded and counted. Overtime probability uses
pregame Elo closeness, ridge logistic alpha.001. Each core-training season's OT
predictor is fitted only on earlier seasons;2021 is explicitly unavailable and
uses the ordinary imputer/indicator.2025 predictions use2021–24 fits; final2026
heads use2021–25 only. No2026 outcome fits the source models.

| 2025 chronological core comparison | Games | MAE | RMSE |
| --- | ---: | ---: | ---: |
| Raw incumbent feature/core control |1230|15.22353|19.13395|
| Regulation pace |1230|15.10681|18.98039|
| Regulation pace + causal OT |1230|15.10647|18.98019|

The OT model's1229 legal-duration comparison labels include54OTs; its Brier
improves.04207893→.04203548 versus the training-rate constant. Its incremental
gain is very small. Report all variants, not only the selected result.

## Final native-law comparison

C129, an extra freely fitted source coefficient, shrinks effectively to zero
and fails. C130 instead declares the retrained core's difference as a new Total
source coordinate through the existing independent-reliability coefficient.
The new feature is `literalBaseReaderTotal + sourceDelta`; original fields are
never overwritten or claimed to have originally contained it. The immutable
151-original qualified prior remains literal. Later genuine original finals
evolve a new, explicitly counterfactual bootstrap, consuming234 originals once.
Zero delta reproduces R45 means/state; no adaptive2026 parameter grid is fitted.

| Final83 mixed-era comparisons | R45 control | Pace+OT |
| --- | ---: | ---: |
| Record |48–34–1|48–34–1|
| MAE |13.33344|13.28408|
| RMSE |16.69057|16.63580|
| Brier |.2425490|.2417656|
| Log loss |.6781585|.6765641|
| CRPS |9.54647|9.51641|
| Actionable picks |29|27|
| Actionable record |20–9|19–8|
| Actual-price units |+9.54525|+9.61802|

The83 comprise45 historical source replays, eight actual December1 originals,
eleven December2, three December3, and16 actual R45 originals. Separate era/date
results remain in the private evaluation. Diagnostic pooled absolute calibration gap worsens slightly2.1148%→2.1692%
(ten fixed uniform-bin ECE3.2976%→3.3510%); recent16 gap improves
17.3318%→17.0691%. These noisy summaries are not hidden by the improved proper
scores and do not establish fully calibrated probabilities.

The actual R45 cohort stays6–10;
actionables6→5,3–3→3–2, units−.22018→+.77982. It is too small for a reliable
profitability claim. Final-score errors/proper scores improve; direction counts
do not establish skill. The aggregate incremental+.07277units is fragile.

The unchanged native same-contract execution and R31 grading rule promotes
original695624 (Win,+.94340units) and demotes648037 (Win,+.96154),688680
(Win,+.90909),719500 (Loss,−1). Net actionables−2, all Total Lean. This tests
both promotion and demotion from actual qualified original prices without
lowering thresholds or manufacturing replacement plays. The combined lineup
candidate, though better on some errors, has zero promotions and remains offline.

Today's16:33UTC13-game original-source replay retains13Under, four Lean/nine
Watch, with one natural promotion/one demotion. The fresh17:33UTC price wave
reproduces all13 original R45 tuples, then moves three Lean/ten Watch to four
Lean/nine Watch: two promotions (736547,736577), one demotion (736568), net+1,
still13Under. No outcomes, units or ROI exist for
today's prospective games. Original13 means/variances/prices/grades reproduce
R45 before comparison. Native source/candidate tests reproduce234 source Total
forecasts and all83 comparison plus13 current Total laws. The unchanged R7 and
Margin parents are literal original injected stages in the downstream native
comparison; this is not a provider refresh. All96 native Moneyline/Spread score
and probability differences are exactly zero. Actual same-contract source
qualification/target exclusion and fixed-point continuation remain authoritative.

## Runtime and release boundary

R46 / marriageR48 / TotalR5 / source-coreR16 / supplemental-featureR1 are one
prospective release. Pristine R15/rosterR2, factual R7 and its R43 knowledge epoch
remain unchanged. Legacy75 fields are preserved; new regulation-pace fields are
computed in the same traversal. No extra provider/database call, refresh writer,
lease, cadence, source budget, stake, grade threshold or member copy is added.
Only the existing `prediction_pipeline:nba` job persists the new R5 feedback key.
Original R4 checkpoint and every older locked payload retain literal precedence.
New receipts bind source/core hash, exact game/tip, raw/source/composite inputs,
reference fair price/clocks and native mean/variance/probability. Future feedback
requires original auto-score finals, current head, original pregame locks and
consumed-ID deduplication through existing graded-at/ID discovery.

Required qualification: source/own-future-minute/target-label controls, raw/core
parity, independent Python/native law and JSONB precision, duplicate/future/
older-ID/lease tests, actual writer and literal reader lock precedence, focused
and full model checks, types/lint/build, real PostgreSQL, clean fresh-main
integration safety, protected PR with exact head/tree, and ordinary deployed
release/source/coverage/member/lock verification. A preview is not live proof.
Hold production if these fail. No live shadow, historical rewrite or manual
provider/model refresh is authorized by this change.
