# Soccer recent-form and draw-selection correctness

Starting production base: `990030499da6c91052ae128a5c3c322869a542c5`.

The Premier League recent-process profile selected the last eight provider rows without
ordering their match dates. The cached historical source contains 908 descending date
transitions. A newest-first response could therefore substitute older form for the intended
recent eight matches. The repair sorts the team-specific copy chronologically, breaking
same-time ties by native match ID. It does not mutate source arrays or change the scoring
coefficients, Total head, shrinkage, xG weights, market-reading rule or grading thresholds.

The existing eligible-Draw minimum-information projection can leave the Draw and leading
club probabilities equal up to floating-point summation. A strict home-first argmax lost
109 of 222 eligible numerical examples, with differences no larger than 3.34e-16. The final
result selector and scenario selector now use the same Draw tie priority within eight
machine epsilons. A genuine 1e-10 probability advantage remains a club selection. This
does not raise Draw probability, widen draw eligibility or impose a draw quota.

## Versions and authority

- EPL model: `epl_goals_coherent_2026_12_29_r25_chronological_form_draw_ties`.
- EPL professional head: `epl_professional_score_2026_12_29_r2_chronological_recent_form`.
- EPL coherent outcome: `epl_coherent_market_outcome_2026_12_29_r5_stable_draw_order`.
- EPL draw contract: `epl_draw_calibration_2026_12_29_r3_stable_joint_pmf_order`.
- EPL grade/calibration: `epl_grade_policy_2026_12_29_v30_chronological_form_draw_ties`.

The grade identifier has one runtime authority in `eplPreviewGrade.ts`; the shadow-model
compatibility export references it. The existing `epl-daily-refresh`/targeted pregame lock
and shared `prediction_pipeline:soccer` lease remain the only writing path. UCL's explicit
sport-owned selector, R24 model, R27 grading, R15 outcome and retained-ability artifact stay
unchanged. No writer, schedule, database migration, source request in production or market
threshold is added. Old locked market/projection/price/grade/provenance payloads retain
their existing exact precedence; no historical correction is authorized or included.

## Evidence and limits

Saved live boards had EPL 10/10 BTTS Yes and UCL 16/18 Yes with two No predictions, rather
than a constant 100% probability. The formula and higher-probability Yes/No selection work.
Current-release settled records, reported separately, are EPL 41/80 BTTS, 41/80 Match
Result and 42/80 Total; UCL 22/36 BTTS, 16/36 Match Result and 18/36 Total. These are actual
stored results, not the candidate record. They show room for improvement, not a reason
to flip all predictions or manufacture more No/Draw picks.

The exact native historical replay uses cached 2022–25 inputs, a conservative three-hour
historical completion buffer and the actual old/new draw selectors. Five first-season
warmup cases with undefined original zero-goal strengths are excluded equally from all
arms, explicitly by finite-input eligibility, never by outcome. There is no fitted
coefficient in this correctness repair.

| Season | Games | Match Result before → after | BTTS before → after | Total before → after |
| --- | ---: | --- | --- | --- |
| 2022 | 375 | 186 → 187 | 183 → 185 | 212 → 214 |
| 2023 | 380 | 215 → 212 | 215 → 221 | 226 → 228 |
| 2024 | 380 | 197 → 196 | 222 → 219 | 222 → 221 |
| 2025 | 380 | 181 → 191 | 211 → 209 | 212 → 212 |

2025 Match Result multiclass Brier improves .614073→.612293 and log loss
1.022515→1.019811. Total Brier improves .247948→.247853. BTTS Brier slightly
worsens .247178→.247465 and per-team score MAE slightly worsens .897037→.897256.
2024/2023 accuracy tradeoffs and these BTTS limitations are retained, not hidden.
This is a source-order/numerical correctness release, not a claim that soccer accuracy
is solved or that its retrospective record will recur. A separate common-pace variance
candidate, trained on earlier seasons only, failed the combined proper-score gates and
remains private/offline; none of its fitted parameters are released.

## Same-input board and play grades

A single bounded ten-request GET-only statistical capture reused the existing paid EPL
subscription; no new odds/AI requests, model endpoint, cron or production write was made.
The paired numerical replay uses the exact saved selected-book prices and authenticated
before/current market-opinion profiles. The original replay reproduces all saved live
market probabilities within 4.17e-16. It does not claim a newly collected odds board.

For all ten games/four markets, actionables remain 8→8, with zero actionable promotions
and zero actionable demotions under the same original bidirectional grading rules. LEE
at HUL changes Match Result to Draw, ARS at FUL changes BTTS to No, and LIV at AVL changes
Match Result and its derived Double Chance coverage to the home club. All other forecast
sides stay. BTTS becomes nine Yes/one No through the corrected score law, not a quota.
These unlocked source/price observations may change normally before a future lock.

## Verification and rollback

Focused controls cover order/reversal/shuffle invariance, source-array immutability,
future-result exclusion, reflected draw ties, genuine non-tie gaps, coherent PMF
derivation, provider identity/clock/conflict/execution exclusion and legacy locked reader
precedence. Run full model-change, affected EPL tests, UCL production regression, type,
lint and normal Next build before a fresh-main, no-overlap protected PR. Require actual
production Ready, sole-writer adoption, complete price/source coverage, old lock hashes
and reader snapshot proof before calling the repair live.

Rollback restores EPL R24/professional R1/outcome R4/draw R2/grade V29 together for future
unlocked forecasts. Preserve every already locked R25 and older field on rollback.
