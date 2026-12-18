# C12: CBB integer residual probability check

Declared after the opened R8 point-versus-probability diagnostic, before this
candidate is fitted or evaluated. Release:
`cbb_integer_residual_2026_11_29_r1_original_mean_scale`.
The 519 completed R8 games show 269–250 Spread mean-point directions versus
253–266 original probability-selected Spread picks. This is a hypothesis about
residual shape, not proof of a sign bug or permission to replace locked picks.

Use every original R8 game captured November18–28, including unpriced No Plays.
Train November18–21; develop November22–25; replicate November26–28. These
windows are OPENED. Retain pending/void coverage separately. Admit training
finals only when their original graded timestamp precedes the earliest
November22 source as_of. Minimum150 complete unique training games; no other
window, trimming, league subset, fitted offset, feature or hyperparameter search.

Preserve original published mean Margin and Total. Estimate two residual
variances around those fixed original means, sum(error²)/n, on training games.
Keep both components frozen as one candidate. Predict integer Margin and Total
using a Normal residual with half-point continuity correction. Moneyline
conditions out a tied integer Margin; spread/total keep exact integer push mass.
Read every original target contract and original first/second/push probabilities;
never replace a quoted contract or price. This is a marginal probability check,
not a complete feasible joint score generator or approved production model.

Primary gates, both development and replication: no decline in nonpush
selection accuracy or conditional Brier in ANY of Moneyline/Spread/Total;
positive overall mean conditional-Brier gain with a positive development95%
Eastern Monday-week bootstrap lower bound (1000 draws,seed20261129); exact
original means; source/coverage hashes unchanged. Compare probabilities on
nonpush resolved outcomes using p(first)/(p(first)+p(second)) consistently.
No-play prices remain no-play; there is no actionable promotion, demotion,
stake or board-count decision in this experiment. Report raw denominators,
integer pushes, source missingness and all original official results separately.

A pass only permits complete score-support/joint-law and source/price/grade
qualification followed by genuinely new frozen forward evidence. No live or
production shadow change, paid/provider/AI requests, historical writes or
winning-component salvage. Freeze the head in git before later outcome replay.
