# CFB team forecast-discrepancy Margin candidate

R66/R48 adds a prospective team-specific correction to the current independent
R7 + complete R10 market reader. It is not another push-price reader repair,
blanket reversal, source substitution, grade-threshold adjustment or forced play.
Starting production base: `420b8d28a6498438dda39ff800538b3c9660c4c9`; isolated
branch `codex/cfb-spread-foundation-20261221`. The candidate remains unreleased until every engineering, protected-publication
and ordinary production proof below passes.

## Finding and replacement

The incumbent updates football inputs and reads qualified market innovations, but
has no team-specific learning of systematic errors in its completed Margin
forecasts. A global location/scale calibration worsened later Spread direction;
an arbitrary broad team prior worsened earlier probability and wagering results.
Those candidates are retained privately and rejected.

This candidate estimates team-bias variance and native-noise scale by exact
Gaussian marginal likelihood on287 original automatic finals known before
November24. Team differences are antisymmetric under home/away relabelling.
The shared chronological posterior learns actual Margin minus the ORIGINAL
uncorrected R10 forecast mean, with its original native variance. It does not
learn the corrected forecast's residual a second time. Predictive uncertainty
includes posterior team-parameter covariance; variance-component estimates are
empirical-Bayes point estimates, not fully integrated hyperparameter uncertainty.

Both executing Moneyline/Spread book families are excluded throughout BOTH
Margin trails, including named split inputs. Preserve the existing reader's
source/conflict/clock rules and unchanged Total trails. The one native joint
score law is remassed within each existing Total bin to attain predictive Margin
mean and variance, then passes existing near-tie coherence, unchanged R5 Total,
exact-price grading, resistance/availability caps and publication checks. An
unsupported state, source or native support preserves the whole incumbent.

No new provider, timer, database checkpoint, independent writer, manual refresh,
live shadow, historical correction or future-game/day deployment wait is added.
The existing sport-scoped `prediction_pipeline:cfb` writer alone loads bounded
SELECT-only feedback. It accepts only matching-head original on-time T60 Spread
records with automatic finals, exact provider/team identities, original moment
binding and strict result-known clocks. Corrections, duplicates, future results
and records created after kickoff cannot train. Query continuity includes the
first matching R66 family when unrelated later composite releases advance.

Scientific artifact exact JSON-byte SHA256:
`6b0550a93329bf248778eef51a521f2383814b1868efaa8fb53683a786e8a776`.
Runtime canonical-value SHA256:
`4c24cb74ed8c19cb997df99182fbf58db5ae88751e656a921f08a7b7760e388e`.
The production JSON loader changed12,299 fitted last-bit values (maximum3.56e-15),
which the exact guard correctly refused. Runtime data now parses the original
serialized bytes in JavaScript, with BOTH original-byte and canonical-value
checks. This preserves every fitted value through production bundling; no rounded
checksum or numerical tolerance replaces identity. Field reordering alone cannot
change the canonical identity. A default production build must pass this guard.
The396-original derived bootstrap ends December20 05:33:13.54UTC. It is state,
not rewritten member forecasts. The authoritative artifact has238 team IDs;
unsupported teams retain the incumbent. The seed is scoped to season2026.

## Exact-source full product evaluation

396 old source replays reproduce their original pre-head R9 means/probabilities
within1.14e-8. Historical export applies the SAME production evidence-schema
compatibility whitelist, source quarantine and original72h/opening history clocks.
The earlier unfiltered export is explicitly invalid and retained separately.
A mathematically equivalent Python oracle and actual TypeScript reader/correction
agree across109 later cases: maximum native-cell difference6.50e-11 and maximum
preserved Total-bin mass difference2.09e-17 before normal coherence/R5.

All109 later labels were already opened during earlier research. This is repeated
retrospective model selection, NOT an unseen or prospective profitability proof.
The new hyperparameters use only287 earlier original final facts; later team
updates obey original final-known clocks. Do not blend old releases' actual
tracking and describe it as this unreleased model's performance.

| Market / sample | Incumbent | Candidate | Exact-price one-unit return before / after |
| --- | --- | --- | --- |
| Spread, all109 | 56–52–1 | 61–47–1 | +0.1949 / +9.4572 |
| Spread, actionable | 38–32–1 (71) | 39–29 (68) | +3.6166 / +7.3120 |
| Moneyline, all109 | 79–30 | 83–26 | +2.1926 / +9.8210 |
| Moneyline, actionable | 8–1 (9) | 9–2 (11) | +3.0678 / +3.0830 |
| Total, all109 | 63–46 | 63–46 | +11.0845 / +11.0845 |
| Total, actionable | 21–16 (37) | 21–16 (37) | +3.0768 / +3.0768 |

Pooled all-pick Spread Brier .257918→.255303; Moneyline .174968→.169133.
Actionable Spread Brier slightly regresses .262116→.262129; actionable ML
.138582→.147750. No claim that every confidence estimate improves.

Separate older74: Spread39–34–1→43–30–1; actionable28–17–1→26–18,
+9.2610→+6.2222 units; Spread Brier .246206→.248671 regresses. ML54–20→56–18,
but its actionable return +2.1540→+1.1357 regresses. Separate December35:
Spread17–18→18–17; actionable10–15→13–11, −5.6444→+1.0898 units;
Spread Brier .282345→.269134. ML25–10→27–8. Total sides/grades/returns stay.
The stricter diagnostic requiring EVERY market's actionable return to improve
in EACH cohort fails the older sample; it is not described as a passing gate.
The overall candidate improves all-pick Spread direction in both cohorts,
pooled ML/Spread direction and proper scores, and pooled actionable return.
The older confidence/action regressions remain material tradeoffs.

21 tested actionable promotions:16–5/+8.7841 units; removing the largest winner
leaves+7.7441. Both cohorts' promotion pools are positive: older9–5/+3.1380,
December7–0/+5.6461.22 demotions remove15–6–1/+6.9663 units. Net actionable
count117→116: Spread71→68, ML9→11, Total37 unchanged. Existing grading rules
apply in both directions; no quota/threshold rescue hides this reduction.
Twelve date clusters leave wide paired95% bootstrap intervals: Spread win gain
−2 to+13; all-action unit gain−9.6305 to+14.2937. Do not promise future wins.

## Current board and immutable history

Saved December21 15:25 snapshot/source comparison covers17 unlocked games /
51 priced markets. Spread15Lean/1Watch/1NoPlay→13Lean/2Watch/2NoPlay;
ML1Best/15Watch/1NoPlay→1Best/14Watch/2NoPlay; Total3Lean/6Watch/8NoPlay
unchanged. One Spread promotion accompanies three demotions; two Spread sides
and one ML side change. Three corresponding selected-side prices change,
without changing executing book families or inventing a quote. No Best quota.
Recheck fresh ordinary production inputs after protected deployment.

Literal R65/R5, R64/R5, R63/R4 and earlier locked DTOs, payloads, probabilities,
prices, grades and tracking identities take precedence. R65 source/fixture/
snapshot/record metadata are retained as an explicit historical family. New
semantics apply only to unlocked evaluations and future locks. A synthetic
R65 fixture was exported by the original420b8d runtime, not computed by the
candidate; old writer planning, reader, stored snapshot and records stay exact.
Stored full locked DTO continuity from R163 remains active.

## Required release proof

- New posterior/projection/source/feedback/lock tests and actual native current
  decision→publish→member→record→stored-snapshot round trip, plus wrong identity
  refusal; original R63/R64/R65 fixtures and actual snapshot writer immutability.
- `npm run verify:model-change`, focused CFB suite, TypeScript, changed-file
  lint and default build; protected hosted mocked-real-PostgreSQL/CFB gates.
- Fresh main ancestor, no overlapping dirty worktree, strict protected expected
  head and exact verified tree; actual production Ready deployment.
- Ordinary writer lease/release/source/cadence coverage; coherent native current
  reader and all original locked DTO bytes/records; observe a subsequent ordinary
  update rather than claiming a preview is live success. No manual paid proof.
