# C25: fitted Total state features, not transferred corrections

C24 is inactive and fails: latest R39 direction improves18→22/39 but R36
falls60→51/117; the all-event direction and actionable return worsen. Do not
promote the latest subset or relax that experiment's criteria.

C25 tests the omitted interaction: the historical feature ridge contains
matchup/schedule information; the pace/efficiency state contains physical pace
and scoring-rate information; the scalar residual state tracks league drift.
Treat their output as three numerical features in one fitted Total model,
not three alternative forecasts selected after a game, a vote or a manual mix.

All components have parameters fitted no later than2023. Use the frozen C23
matched ridge, raw physical expected Total (without its2024 calibration), and
raw C16 scalar league residual (without its2024 calibration). Fit one affine
Total head by least squares on2024 games whose exact native final was published
before2025-01-01T00:00Z. Calibrate its additive residual mean and Normal sigma on
the disjoint remaining2024 games with prediction cutoffs on/after that date.
No2025 or current outcome participates in fitting. Report rank/conditioning
and refuse nonfinite/rank-deficient/unsupported forecasts. No parameter search,
outcome-conditioned side choice, roster-delta transfer or old market-delta copy.

Freeze before scoring2025/current. Compare2025 against the same frozen matched
ridge, and all189 current original events at their own contracts, grouped by
release/lock clock, using the native market/execution replay. Require improved
current Total direction and proper scores, historical error stability, explicit
earlier-release results, actual actionable returns and paired promotions/
demotions under unchanged grade policy. Preserve Margin and all existing locked
history. Report uncertainty and opened-cohort status; no invented forward wait.
No activation follows from point error alone or a favorable subset.
