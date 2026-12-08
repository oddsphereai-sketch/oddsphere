# November29 Daily Edge accuracy repair — original records and failed candidates

The numerical accuracy problem remains unresolved. One concrete CBB original-
receipt reader defect was repaired through protected PR1155 and verified live
at `2fc3523ce7aa59cae46803edd0eea2932061e7ec`. It restores exact original
receipt readability, not better picks. No numerical candidate below is live,
and no grades, stakes, locked results or board-count thresholds were changed.

## Original-record census

Source:5,707 original locked records, November1–28, SELECT-only capture at
13:58:12UTC on November29. Group by exact model/calibration and lock authority;
never blend older generations and label the mixture current performance.
The following are **all original picks**, including Watchlist/No Play. They
are not the Best Angle/Lean betting record. W–L–P; void/pending excluded.

| Original release / slate window | Moneyline | Spread | Total |
| --- | ---: | ---: | ---: |
| NBA unified R39, Nov23–28 |16–14|11–19|15–14–1|
| CBB contextual model/calibration R8, Nov18–28 |371–148|253–266|278–241|
| CFB decision R62/calibration R34, Nov6–28 |277–127|194–205–4|191–212|
| NFL decision R67/calibration R57, Nov16–27 pregame locks |10–9|9–9–1|9–9–1|

Original actionable-only W–L–P, filtered by stored Best Angle/Lean and no_bet:
NBA ML5–7, SP5–4, Total4–2; CBB ML141–87, SP97–100, Total4–8;
CFB ML16–9, SP137–115–1, Total107–113; NFL ML2–3, SP4–4–1,
Total4–8–1. CBB also has two original Voids and one pending game. CFB has
404 ML records versus403 SP/Total; no missing contract is invented. Counts
and windows differ by release; these small windows do not establish a stable
universal reversal or future profit. Flat-unit audit returns are hypothetical,
not actual stakes. Original result fields are never recomputed to favor a model.
The first release-only census also includes one separately identified NFL owner
recovery: three No Play records locked after the Nov15 game, with older R57
model_used under the R67 decision label. Its2 wins/1 loss remain in history but
are excluded from current pregame performance. All other current cohorts have
locks strictly before tip. The original-cohort clock proof is authoritative;
the initial20-game NFL summaries are retained as inclusive diagnostics only.

## Which layer is weak?

**NBA:** all30 R39 finals match canonical finals and the retained paid-input
finals using exact tip/team orientation (ESPN/BDL IDs have different namespaces).
Raw Total MAE15.280, roster-adjusted15.577, published15.245; published bias
+9.709 points. The saved Pinnacle reference shares recent upward bias, so more
book weight does not automatically fix it. Independent Spread point directions
were15–15 versus published11–19; independent winners18–12 versus16–14.
Market adjustments hurt4 Spread and2 winner directions, helping none in this
30-game window. That warrants a Margin-specific replacement, not a blanket flip
or a claim the market reader is absent. Old C1–C8 failures remain unchanged.

**CBB:**522 original current-release source boards decode after the reader fix;
440 full outer member hashes plus82 compact checksum/identity/manifest bindings.
Two independently rechecked formerly refused payloads retain exact outer hashes
and all six record fields after release. Complete R8 point forecasts have
Margin MAE9.691, Total13.234. Original probability-selected SP253–266 versus
mean-point269–250 is a residual-shape hypothesis, not proof of corrupt picks.
The saved joint/discrete probability law can legitimately differ from its mean.
Do not replace official results with a point-direction counterfactual.

**CFB:** independent Total MAE13.795 versus published13.756. Most error already
exists before market consequences. Original-source both-FCS Totals are61–80,
actionable35–46 despite mean stored probability.696; both-FBS Totals128–126,
actionable70–64. FCS Spread actionables are58–35, so an across-market FCS
demotion is contradicted by the same evidence. Conditional/push probability/EV
semantics were checked and are not a proven arithmetic bug. The source domain
projection is hash-addressed but not a reverified entire parent payload. Current
advanced-stat cache omits15 newly completed late-Saturday games, with no changed
values among884 previously retained games; that operational lag is separate
from the original locked-forecast experiment and is coordinated with health work.

**NFL:**20 captured sources verify against stored hashes, including the one
older owner-recovered game;19 are current pregame locks. Across the inclusive
20,18 use exact-provider base authority;2 use player-aware availability authority. Do not
label the unselected raw exact-provider alternative as the base for those2.
Published current-pregame Margin MAE8.369, Total12.690; inclusive
20-game diagnostics8.477/12.139 are not the current model sample. Conditional nonpush p and push-aware EV
are internally consistent. Separately, the writer exceeds its540s route limit:
coherent cards can coexist with stale sources. The health chat owns the bounded
runtime repair; it is not an empirical accuracy improvement or a new AI budget.
An old NFL operator audit recomputes historical directions and must not be used
as the source of original-record results in this investigation.

## Frozen numerical replacements tested

All windows below are already **opened**. Separate predeclarations and git
commits precede fitting; heads are committed before later outcome replay.
No new AI/provider request, production shadow, manual refresh or historical
correction was used. Source hashes before/after are identical. Confidence
intervals have only two independent development week clusters; they are weak
exploratory evidence and cannot replace genuinely new forward validation.

| Candidate | Development | Later comparison | Decision |
| --- | --- | --- | --- |
| C9 NBA source-relative Total,119 train/30 dev/30 later |MAE19.642→18.691|15.245→15.283|Held: later MAE worsens|
| C10R2 CFB domain Total,211/116/76 |MAE13.797→13.038; point56–60→61–55|12.928→13.061;33–43→32–44|Held: CI crosses zero and later worsens|
| C11 NBA source-relative Margin,119/30/30 |MAE8.196→7.837; SP17–13→20–10|10.376→10.301; SP11–19→10–20|Held: worse later Spread direction|
| C12 CBB integer Normal residual probabilities,190/196/133 |SP99–97→109–87; Brier.248953→.247723|SP58–75→65–68; Brier.255770→.253671|Held: joint candidate worsens ML Brier in both cohorts and Total Brier in development|

C9/C11 use original target-excluded Pinnacle contracts and the released residual
law, not a fabricated current quote or fitted execution-book target. C11 copies
published Total exactly; C9 copies Margin exactly. C10R2 includes every original
forecast, including unpriced No Plays; its initial R1 erroneously required a
wager tuple and omitted42 forecasts. Preserve that invalid R1 and the declared
source correction; R2 uses the same formula/windows/gates on all403 originals.
No later-source amendment overwrites an old export or refits a selected subset.

C12 keeps the original means; only a training-derived marginal residual scale
changes probabilities. Its17 additional Spread wins across329 later games are
a useful shape signal, but a winning component cannot rescue the declared
failed three-market head. It is not a feasible joint score generator, a priced
wager/grade replay, an untouched forward sample or production eligibility.
No arbitrary promotions, demotions, favorite quotas, caps or price changes.
Same-input live actionable/grade/market-mix changes from this research: zero.

## Artifacts and follow-through

Private source records, all unsuccessful attempts and scripts are retained in
`ops-local/learning-lab/daily-edge-accuracy-repair-20261129` with checksums;
raw member/provider payloads are excluded from git. Public evidence summaries
and frozen head hashes accompany this report. CBB production details and actual
readiness/source proofs are in the separate receipt-roundtrip result document.
Its ordinary14:47UTC refresh completed14:52UTC, marked partial for a preserved
historical provider conflict and two internal incomplete evaluations. Do not
claim every pipeline is healthy from readiness alone.

The next numerical work must address these specific layers: NBA independent
Total regime/roster errors and Margin market consequences; CBB joint residual
shape with proper ML/SP/Total calibration and score support; CFB domain-specific
Total uncertainty/features; NFL freshness first, then selected-authority residual
validation. Each needs a full original-contract priced/probability/grade replay,
reported actionable promotion/demotion and market counts, disjoint calibration
and genuinely new frozen forward evidence before a protected production release.
Changing thresholds to manufacture a fuller board or deploying these failed
heads would not complete the user's accuracy request.

Private initial archive:102 files,112,182,328 bytes, manifest SHA256
`b0982c9a2862ddcddc40865c3a39d30e7d024c70810e870a22e0f35ded0e4977`.
Logs, including failed sandbox/parser/source attempts, are retained separately
with an append-only final log manifest; no prior evidence is removed.

Validation of this inactive research branch on base2fc3523: both NBA focused
suites and both Python suites pass; focused ESLint, full TypeScript and
`npm run verify:model-change` pass. The first full-suite sandbox attempt failed
on tsx's local IPC socket before tests began; the isolated escalated rerun
passes. Optional local PostgreSQL proof is skipped with its URL unset and is
not claimed as a pass. Clean committed integration safety passes. Numerical
candidates remain held regardless of software-test success. No Next runtime,
UI, cron, provider budget, shared registry or prediction writer differs from main.
