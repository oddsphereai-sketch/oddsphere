# NBA R52 joint winner, Total and source-leading integration

Status: provisionally live through protected PR#1234; production and ordinary
publication/record checks completed on December22,2026. On December22,2026 the owner
answered **“Approve provisional R52 release”** after reviewing the current36,
latest10 and older18-game tradeoffs in the candidate-specific question. The
scoped exception is recorded in `docs/model-change-safety.md`; the prior R51
exception is not reused. R51 remains the protected rollback predecessor.

The owner requested integration of the retained 25–11 version, including its
confidence and leading-pick improvements, without forced picks or a thinner
board. This integrates the previously selected research; it does not select a
new candidate from tonight's outcomes. Starting remote-main SHA:
`3862309f85c5574bd955d7b59c39a40292dd5302`. Dedicated branch/worktree:
`codex/nba-r52-combined-confidence-20261222`,
`/private/tmp/oddsphere-nba-r52-combined-integration-20261222`.

Fresh integration includes protected main
`02b516f970a1214e496dfef184536046d64084bd` (reader/homepage PR1233). The sole
overlap was the registry prepend: both complete entries and the common prior
registry remain exact. NBA forecast artifacts and runtime behavior are unchanged.
The new reader's score/probability helpers are tested against R52 member captures
and exact original R51 locked projections. The reader and classic actionable
leading helpers both honor the same saved strongest-grade tie; actual saved
comparisons reproduce16 winning leaders in30 current games (older7 in9).
Explicit user-selected reader markets and legacy/other-sport choices stay exact.
This is followed by fresh model/type/build and
integration checks on the combined tree. Earlier-base previews are not release
proof for this integration.

## Candidate and evidence boundaries

The forecast is `spread_conditioned_winner_pool`; the leading policy is
`source_market_strongest_grade_tie`. The immutable private research archive
manifest is `3b29ef8cab427503ce63b5b92826c7cc7c030abde4c4264cfcf6f07a2906ca7e`.
Its original PREDECLARATION, failures, all117 source controls and per-source
chronological states remain preserved. Fifty-four native sources support the
new calculation: 36 actual R51 games and a separate18-game R50 cohort. Earlier
63 sources remain literal controls, not additional R52 evaluations.

All historical outcomes were already opened during candidate selection.
Chronological replay used only earlier available other-game teachers for each
forecast, but this is still an opened comparison. **25–11 is the candidate's
counterfactual result against actual saved inputs and genuine finals; it is not
our achieved tracking record, untouched validation, or an accuracy promise.**
The production head is the final frozen state available before tonight's games;
historical tests use their separately frozen source-time heads, not that final
state retroactively. Scoring inputs do not include target outcomes.

[Complete separate-cohort records, prices, units/ROI, Brier/log loss, confidence
gaps, board transitions and leading comparisons](../../scripts/fixtures/nba/jointEvidenceR52Evidence.json)
are committed as test evidence. Units assume1u per original captured executable
quote; they are descriptive counterfactual units, not customer returns. No
locked payload or result was corrected, recomputed, or republished.

| Current R51, 36 games | Actual saved | Retained R52 comparison |
|---|---:|---:|
| ML directions |22–14|25–11|
| Spread directions |22–14|22–14|
| Total directions |15–21|20–16|
| ML recommendations |5–7 in12|5–7 in12|
| Spread recommendations |5–4 in9|7–5 in12|
| Total recommendations |7–8 in15|8–6 in14|
| All recommendations |17–19 in36|20–18 in38|
| Full leading picks |20–16|19–17|
| Actionable leading picks |14–14 in28|16–14 in30|

The confidence refinement adds no raw winner beyond the previous combined
25–11 arm. Relative to that arm, ML Brier improves .2293271→.2209590 and log
loss .6490137→.6244603; actual saved values are .2199684/.6210255. Signed ML
confidence gap is10.708pp actual,2.740pp previous combined and1.615pp retained.
Margin MAE is9.39102 actual→9.19853 retained; Total MAE14.76271→14.33054;
team-score MAE8.93380→8.71987. Team MAE is slightly worse than the previous
combined8.71873. The leading tie adds exactly one correct actionable choice
versus the previous combined policy, not many independent wins.

There are material limitations: full leading19–17 remains below actual20–16.
The latest10 Spread comparison gives back one winner (actual8–2, candidate7–3);
ML stays6–4 and Totals improve2–8→7–3. The separate R50 cohort is actual
12–6/9–9/10–8 versus candidate14–4/8–10/10–8 (ML/Spread/Total). Its confidence
refinement loses one winning ML recommendation relative to the previous combined
arm (9–2 in11→8–2 in10) and worsens its ML Brier .169873→.176479. It remains
above actual7–2 in9 all-market recommendations. These regressions must not be
blended away or described as all-market improvement on every cohort.

Current36 promotions/demotions versus actual saved: ML3/3 (12→12), Spread6/3
(9→12), Total1/2 (15→14), aggregate10/8 (36→38). Exact changed rows and outcomes
are in the evidence JSON. No threshold was lowered to meet a quota. The retained
confidence/tie step preserves all38 current combined recommendations, directions,
contracts, grades and prices. No play is suppressed to manufacture the record.

## Runtime and source authority

Authoritative model/record identifiers remain in `nbaChampionRuntime.ts`:

- model/record `nba_professional_unified_2026_12_22_r52_joint_winner_total`;
- marriage `nba_market_marriage_2026_12_22_r54_joint_winner_total`;
- correction `nba_joint_evidence_2026_12_22_r1_winner_total`;
- leading `nba_leading_2026_12_22_r1_source_strongest_grade_tie`;
- head SHA `e3eb1e71f80311ee6debb3217345ff30e901e38d19949b1d19849a525f97fe59`;
- quadrature SHA `accc6c1a18249c5e0b0b50bae8733b3af634458d3bb2c8b9f3ba89ba07d6b323`;
- writer `nba_prediction_record_writer_2026_12_22_r2_joint_contract`;
- lock `nba_lock_coherence_2026_12_22_r8_joint_source_preserving`;
- retained-reader `nba_retained_pregame_member_2026_12_22_r2_original_writer_compatibility`.

The existing pipeline first authors its complete R51 source unchanged, then adds
one separately hashed joint receipt. It combines source-frozen independent,
market-reader and reference coordinates with named source-time ML context. A
single full Margin CDF supplies winner and spread probabilities, moments and
scores. Conditional winner pooling preserves the combined consensus spread
mass; full Total mixing supplies exact Total-contract probabilities and scores.
Mean/winner and score coherence guards retain complete parent axes when needed.
R31 grades, execution/price/lineup/freshness guards and provider ingestion stay.
Only an actionable source market tied at the strongest new grade can retain the
leading position; Watchlist cannot displace Lean or Best Angle.

The compact new audit stores original source projection/slots, new final
projection/slots, fixed-head identity, source coordinate values and parent
hashes. Existing `forecast_correction` and native/reliability receipts remain
original source-stage evidence; `joint_evidence.finalProjection` and final slots
are authoritative for R52. The original large source receipts are not copied
into another grid/history store. No independent model inputs or recipe labels
are added to member copy. The optional member headline field stores only the
chosen market so a future locked card can retain that choice exactly.

Missing complete context or exact executable pairs retains the whole parent
source and its actual R51/R50 model stamp, with an internal health reason. It
cannot masquerade as an applied R52 forecast or enter R52 performance. The
same existing targeted lock sweep can lock only a complete, freshly authored,
coherent fallback tuple whose three captures explicitly agree on that older
release and fallback state. It does not lock arbitrary stale older rows. A
corrupt or incomplete tuple fails closed; it never generates a missing lock
from a postgame calculation. No member notice or qualifier is introduced.

## Parent learning, locks and stored arithmetic

Fixed R52 meta-heads are not recursively retrained from their own corrected
predictions. New automatic actual-score grades teach the original native Margin,
native Total and R51 reliability inputs in the existing shared streams. The
public R52 side, probability, price, grade and actual result remain untouched,
even when its final side is opposite its source parent's side.

New checkpoints clone the exact previous states, consumed IDs, pending work and
frontiers on first use, into distinct namespaces. Old namespaces are read-only:
Margin feedbackR6 (oldR5), native Total reliability-parent feedbackR8 (oldR7),
Total reliability feedbackR2 (oldR1). There is one ordinary shared Total history
query for both parent heads and one existing Margin stream, with unchanged
250-row pages,20-page/4MiB budgets and15s timeout. The exact root-membership
bound grows5→6 to include R52, with7-root refusal tested. Three ordinary tiny
checkpoint reads remain; only first-use migration adds the previous-key reads.
The sole existing `prediction_pipeline:nba` leased refresh persists these states.

The real current-board rehearsal found cross-runtime last-bit differences in a
stored R2 source's derived shift and recomputed gate probabilities. The stored
shift/probabilities/checksum stay authoritative and unchanged. The original
checksum is still validated exactly. Arithmetic identity permits only four
floating-point units, with exact event/clock/head/contract binding; deliberately
wrong1e−7 shifts/probabilities, wrong checksums and events are refused. This is
validation of original values, not receipt reconstruction. Existing locks and
member snapshots still take literal precedence before any new evaluator.

Writer updates retain the atomic `locked_at IS NULL` guard. New lock checks bind
all three record prices/probabilities, original parents, new law and captured
member DTO. A legacy R1 retained capture remains supported exactly after the
writer-version bump. Old locked payloads, including opaque superseded heads,
are returned before R52 interpretation. Tests cover both writer and reader.

## Resource and current-board qualification

The fixed head uses bounded deterministic Gaussian/Legendre quadrature and a
16-entry process cache. No dense research grids, raw ticket-history expansion,
paid calls, new cron, per-card/user requests or second prediction writer exist.
A local15-cold-receipt resource rehearsal over the three real source scenarios
used37.225s wall/~30.83s user CPU.75 cached validations used22ms. RSS started
137.8MB and ended138.5MB; peak RSS was about165MB. This measures added local
work, not Vercel billing or a production latency guarantee. Ordinary daily
refresh has540s duration; targeted lock sweep90s. Large-slate ordinary and
next-lock timing still need live monitoring before claiming operational proof.

At18:39:33UTC on December22, two bounded SELECT queries (382,849bytes) rehearsed
all three current saved NBA games from18:33:46 sources. Original full-builder
controls and all new member contracts passed, with zero writes/provider calls.
The board keeps four actionables (twoML, oneSpread, oneTotal), no promotions or
demotions. ML sides remain unchanged; DET–OKC's Watchlist Spread changes sides.
TOR–WSH and DET–OKC Totals move Over→Under; DAL–GS remains Under. All three new
Totals being Under is the calculation's output, not a desired pick quota. This
snapshot is not a lock-time reconstruction or additional outcome evidence.

## Validation and publication handoff

Committed tests cover54 source-time numerical/grade/leading replays,27 prior
identity and101 monotonic/mirror checks, three sealed pre-tip full-builder
comparisons, three later same-game stored-source round trips, source feedback
and exactly-once discovery, all three state migrations, old/new lock precedence,
wrong price/probability/source/clock/head refusal and source-version fallback.
Local resource results and current-source receipts are retained separately in
`/private/tmp/oddsphere-nba-r52-integration-evidence-20261222`.

Original prospective seal
`61b15b059c6d99ef6787a7bf4c17048723c962397eb4a5d7c66b8cd0a11c4645`,
confidence addendum
`fd144277536a7a4a13ae5fa6781850e540c601163bbc8113345475ceb1c1927d`,
and leading addendum
`63ebd4d8cee6909eab27068fd9e9d3ca2e7fa7bd294706cb745491ced2704b17`
are the SAME three games. Do not refit/reselect them after results. They have no
changed ML directions across arms and no new leading choices, so cannot prove
an additional ML winner or leading-selection gain.

Required before live promotion: focused/full model checks, type/lint/build,
clean intentional commit, fresh-main overlap check, protected up-to-date PR,
matching local/remote tree, and untouched evidence or an explicit R52-scoped
owner exception acknowledging the limitations above. After merge verify actual
Ready production commit, runtime identifier, ordinary leased refresh, complete
coverage/reader/records and the next targeted lock. Rollback is R51 via another
protected fresh-main PR; keep every R52 lock exact and preserve older checkpoint
namespaces. Mixed release stamps counted as R52, timeout/coverage growth,
price/probability/reader disagreement or actionable collapse blocks promotion.


## Verified production adoption — December22

Protected PR#1234 merged as `578d2908765764b366851732f09806af0c1d2d4f`.
Candidate `ad56ba89ce7d5c26ea16bb901169b1f2321d40d0` and the merged commit
have exact tree `38866bdf454ed009cafbeb721a400f269b2ad03a`, including mobile
main `f6bb788122099f69cba8f781bd6a04e1f50abf41`. Strict required ancestry,
fresh-main/no-overlap, all hosted full-model/type/real-PostgreSQL checks and
complete local model/build/type/reader checks passed. All other chats' mobile
files remained exact. Both public domains were assigned to the Ready R52
production deployment `dpl_5MFzJjzkxdBfz6r3QukMyKravroq` at20:24UTC.

The existing intraday refresh acquired `prediction_pipeline:nba` as run
`2fe08110-c15a-4fb2-96bb-87c1475ddd37`, published47 cards at20:28UTC with
`today_published`, readiness true and zero current-slate blockers. The existing
NBA-only current-date tracking pass acquired the same lease namespace as
`b92ddb50-ceec-4f44-afa0-f0d2716e03d2`: nine current markets, zero NBA
prediction/settlement errors, nine genuinely pending pregame results. The
next automatic20:42:35 cycle completed at20:46:47 and published another fresh
board. Both refreshes retain the pre-existing partial status solely for45
unpriced scopes across15 future games; this was present in the19:12/19:42
pre-release baseline. No quote was invented or future card suppressed.

Bounded SELECT-only verification at20:43UTC found all9 current market records
stampedR52, all3 native law/price/probability/lock tuples coherent, all47 member
identities preserved, and all30 captured prior locked records byte-identical.
The current source/final actionable counts are2→2 with no promotion/demotion.
Each stored tuple and member capture passes its original law; unlocked record
and board snapshots have separate genuine source clocks (20:33 and20:27),
so they are not asserted to be one simultaneous capture. Locked readers still
use the exact retained capture. The actual signed-in public reader showed
R52 scores, all9 current picks and the expected leading categories, with
existing sportsbook history, splits and Kalshi evidence rendered normally.

These operational checks do not turn25–11 into achieved tracking or untouched
accuracy proof. The original three future seals remain frozen. The first new
T60 opportunity is23:00UTC and had not occurred at this verification; writer,
reader and lock-sensitive refusal/precedence tests passed, but no future lock
is represented as already observed. Continue release/time-separated evaluation.
