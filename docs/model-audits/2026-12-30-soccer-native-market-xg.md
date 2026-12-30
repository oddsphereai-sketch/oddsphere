# December 30 soccer source paths and paid chance-quality likelihood

Starting main: `76cc4ecd50bf17e0bdb59f60bea8d48322ee3c83`.
Task: `codex/soccer-predictive-improvement-20261230`.
This candidate repairs EPL market-input correctness and makes a limited UCL
probability-quality improvement. It does **not** establish that the broad
BTTS/draw accuracy problem is solved. No selection quotas or grade-floor changes.

## Runtime scope

| Authority | Candidate | Previous |
|---|---|---|
| EPL model | `epl_goals_coherent_2026_12_30_r26_native_total_market_paths` | R25 chronological form/draw ties |
| EPL grade | `epl_grade_policy_2026_12_30_v31_native_total_market_paths` | V30 |
| EPL outcome | `epl_coherent_market_outcome_2026_12_30_r6_native_total_market_paths` | R5 |
| Shared source provider | `soccer_current_market_provider_2026_12_30_r6_club_receipt_identity_clock` | R5 UCL intact receipts |
| UCL model | `ucl_goals_coherent_2026_12_30_r25_paid_xg_likelihood` | R24 retained ability |
| UCL grade | `ucl_grade_policy_2026_12_30_r28_paid_xg_likelihood` | R27 retained ability |

EPL professional R2, Draw R3 and lifecycle R9 stay unchanged. UCL outcome R15,
projected-score R13, lifecycle R27 and retained-ability R2 stay unchanged.
Retired UCL R22/R21/R7 likelihood callers explicitly retain 35% xG. The active
UCL likelihood uses 65% paid xG /35% regulation goals, the original365-day
relevance and four-match regularization. Missing xG uses genuine goals; the
dated retained club prior continues to update against newly ingested stats.
The pure numerical likelihood extraction has a zero-error original-control
comparison. No new independent writer or model runner is introduced.

## EPL confirmed source defects and correction

EPL's preview and all-book history collected only Total2.5. UCL already used
paired native quarter/whole/half contracts to infer a goal-rate opinion under
actual stake settlement. EPL now opts into that existing authority. Other-line
prices are **evidence for their own contract**, never substituted for the
member's Over/Under2.5 execution price or price trail.

One bounded existing-subscription OWLS packet at2026-12-30T13:07:32.616Z had
seven upcoming EPL games. Liverpool–Aston Villa had no complete2.5 OWLS pair,
but four native paired contracts at3.25/3.5. Three other fixtures lost Pinnacle
2.75/3.0 evidence. Different lines with complementary prices translated to
consistent underlying means; they were not rejected merely for different lines.

EPL also now retains original explicit market clocks, validates completed-request
time, requires intact provider/book/market/line/clock families, attests native
fixture-event ownership, and verifies paid recovery response identity. UCL
already had these protections; its numerical reader behavior is unchanged.
The existing endpoint/request caps, fallback priority, shared sport lease,
slate refresh and lock schedules remain. Bad/partial input may use the existing
bounded recovery; no extra request budget or per-member provider calls.

The existing history store receives exact native contract families atomically.
An unchanged opposite side survives a genuine source capture, so future
same-book movement can be reconstructed without borrowing across clocks.
Exact duplicate captures remain idempotent. Earlier partial rows remain partial
and untouched. Only canonical2.5 history hydrates the execution-price trail;
full native history reaches the model. No synthetic opener or timestamp.

A replay of the exact raw packet,3842 original pre-capture history rows and one
paid stats packet used the actual old source normalizer/control and repaired
builder. Seven fixtures/28 markets retained7 actionables,0 promotions,
0 demotions and0 side changes. Maximum probability difference .011820;
Total journal rows40→68. This feature replay deliberately omits lineup inputs,
is not a reproduction of achieved results, and is not historical qualification
of a fitted EPL replacement. Synthetic full-builder tests prove same-book
native movement in both directions can promote or demote under the existing
policy; current levels alone make no side/grade change, and canonical-only
inputs remain numerically identical.

## UCL chronological statistical evaluation

Six fixed relevance/xG alternatives were declared before selection. Historical
2025 selects65%-xG/365days;2026 is a separate chronological retrospective
confirmation. Earlier outcomes had been opened in prior research: these are
not pristine holdouts, newly achieved release records or guaranteed future rates.
All fixture features use strictly earlier completed stats and actual dated prior
availability. Four ambiguous2024 extra-time matches are excluded by the native
regulation-goal join; the old scratch378-match/AET implementation is rejected.
Authenticated native history is185 games2024 and189 games2025.

| 2025 statistical comparison,189 games | 35% xG | 65% xG |
|---|---:|---:|
| Match Result correct |113|115|
| Match Result Brier |.551099|.551014|
| Match Result log loss |.935830|.935940|
| BTTS correct |106|106|
| BTTS Brier /log loss |.244746 /.682803|.242939 /.678657|
| Total correct |119|121|
| Total Brier /log loss |.220708 /.631935|.218060 /.626137|
| Team-goal MAE |1.116508|1.112625|

The tiny Match Result log-loss regression and margin-MAE regression
1.608122→1.609976 stay explicit.2024 has no xG and is unchanged. The separate
108-game2026 statistical replay improves MR68→70 and BTTS67→70, leaves
Total74 unchanged, and improves all three proper scores. It spans actual
prior availability eras and is diagnostic, never blended current-release
performance. Retained prior was never injected before its real source date.

### Exact current-release frozen evidence and actionable balance

On36 frozen R24/R27 UCL games, the control reproduces published probabilities
within5.14e-12, original rates within1.48e-11, and every published grade exactly.
Original numerical market profiles and selected-book execution prices are fixed.
The source reader remains fully active; no weakened source-authority fit passed.

| Frozen36 market | Correct before→after | Brier before→after | Log loss before→after | Actionable units before→after |
|---|---|---|---|---|
| Match Result |16→16|.666004→.650692|1.123011→1.093424|−3.318→−1.318|
| BTTS |22→22|.241345→.234493|.675461→.661104|+.093→+2.093|
| Total |18→18|.252899→.245716|.705212→.684747|−1.520→+.840|

Actionables30→24; actionable wins17→17. One Total promotion won; seven
existing-policy demotions include six losses and one win. This is a small
retrospective promotion pool and counterfactual price/grade replay, not a
claim of stronger achieved hit rate. All-pick units do not improve uniformly:
BTTS−1.201→−2.032 and Double Chance−1.585→−1.809, despite unchanged win counts.

The same-input current18-game replay reproduces original probabilities within
6.67e-16 with zero grade mismatches. Actionables10→8: one Total Watchlist→Lean
promotion and three existing-policy Total/BTTS demotions. No side changes;
BTTS remains16Yes/2No, with no Draw picks. Price floors and thresholds are
untouched. The promotion comes from changed probability under the same exact
price, not a fabricated compensating pick. Board contraction is disclosed.

## Draw losses, limits and rejected research

Separate original locked eras: EPL R24/V29 had41/80 Match Result winners;
24 of its39 losses ended in draws. It selected four Draws, one correct.
Mean Draw probability28.14% versus actual31.25% shows weak discrimination,
not simply an aggregate missing31% probability mass. EPL R25/V30 has only
three finals and cannot establish the new release's performance. UCL R24/R27
had16/36 winners,11 actual draws and zero Draw picks; those draws account
for11 of20 losses, with mean Draw probability21.06% versus actual30.56%.
Double Chance covers those draws mechanically; its higher hit rate is not
independent proof of a stronger draw predictor.

The latest UCL draw spike is not a universal league-phase rule: paid2026
first72 fixtures had7 draws and final36 had11. Prior seasons' late league
rounds did not show a similar uplift. A regularized Draw-logit fit on the
first18 frozen games gained only .0363 regularized likelihood units, below
the predeclared1-unit requirement, and was rejected before confirmation.
No Draw quota, blanket boost or weaker Draw price/grade gate is released.

Rejected offline families include unconditional shape, independent Gamma/count
law, clean-sheet regression, goal GLM, pace adaptation, retained-prior removal,
source-authority attenuation and EPL independent Total replacement. The latter
improved aggregate Total scores but its seven-promotion pool lost units and
worsened calibration; it remains private and absent from runtime/DB/DTOs.
The authenticated provider final-score crosscheck matched all357 saved graded
market records exactly; no result or locked-history correction is included.

## Verification, live proof and rollback

Required: full model-change suite; focused EPL/UCL/source/atomic-history tests;
writer immutability and legacy reader precedence; typecheck, affected lint and
normal production build; clean committed integration guard from latestmain;
no overlap; strict up-to-date required checks; exact-tree protected PR merge.
Public source publication includes no raw paid data, private evidence or rejected
candidate. No customer announcement, qualifier, extra timer or manual refresh.

Before release capture exact old locked payload hashes, including EPL R25 and
UCL R24. After actual production Ready, verify the exact commit, ordinary
scheduled publisher/lock sweeps and shared soccer lease, coherent normalized
probabilities, native source coverage, selected prices, new release stamps,
member snapshot consistency and unchanged sampled old-lock hashes. Branch
preview alone is not live proof. Record live findings in the private completion
artifact; do not claim a release live before ordinary adoption is observed.

Rollback future unlocked publication through a protected fresh-main PR if source
identity/clock pairing fails, execution prices cross contracts, actionables
contract beyond the disclosed paired replay, inputs vanish, snapshot/publisher
latency grows materially, releases mix incorrectly, or any old lock changes.
Restore the prior EPL R25/V30/R5 and UCL R24/R27 configuration as a newly
identified rollback release; preserve all previously frozen payloads exactly.

### Frozen price ROI and calibration gap supplement

One unit risked per quoted wager; no fees. ROI is counterfactual units divided
by wager count. Calibration gap is mean selected-side forecast probability
minus its observed win fraction, in percentage points; it is not binned ECE.

| Market | All-pick ROI before→after | Actionable ROI before→after | Selected-side gap pp before→after |
|---|---:|---:|---:|
| match_result | -24.13%→-24.13% | -55.30%→-32.95% | 14.42→13.08 |
| btts | -3.34%→-5.64% | 0.67%→17.44% | 1.63→0.76 |
| total | -30.72%→-30.72% | -15.20%→10.50% | 17.68→16.01 |
| double_chance | -4.40%→-5.02% | n/a | 4.92→4.26 |
