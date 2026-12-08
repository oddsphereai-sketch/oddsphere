# Prediction CPU efficiency: exact native work reuse R14

Starting production base: `76ea913dd3d92ac952c38c301dcdf4bf731ee9fb`.
Owner scope: lower prediction CPU cost without sacrificing prediction quality,
freshness, coverage or other behavior. Dedicated branch/worktree; primary
checkout and other tasks remain untouched.

## Scope and immutable authorities

Only CBB synchronous prediction evaluation changes. R14 model
`cbb_contextual_outcome_2026_12_08_r14_exact_native_work_reuse`, pipeline
`cbb_member_pipeline_2026_12_08_r68_exact_native_work_reuse`, and work release
`cbb_native_work_reuse_2026_12_08_r1_admission_deferral_exact_prefix` replace
R13/R67 prospectively. R13 quote coherence/source merge, R12 exact integral
reuse, R10 calibration/native heads, decision R18 and grade R17 stay authoritative.
The sole existing writer retains `prediction_pipeline:cbb`; no cron, provider
budget, slate scope, source clock, input cache, numerical budget, grade/stake
policy, fitted artifact, API, UI copy or tracking mutation is introduced.

R13 and earlier model identities/hashes remain literal reader contracts.
Original locked payloads take precedence and are never re-evaluated by a reader.
The change preserves the Kentucky source-orientation repair from PR1187.

## CPU removed

1. The full R14 family defers only valid predecessor Spread/Total decisions
   which the native Margin and Total heads completely replace. All factual
   target validation, forecast inference, execution selection, nominal laws and
   Moneyline remain. Missing/invalid targets keep their original Held result.
   An internal pending marker must be replaced by the native head; the runtime
   refuses publication if any marker survives.
2. Native reference pricers previously ran Gaussian cross-line inversion only
   to admit the source, then discarded its numbers and ran the full native
   transport. R14 retains every source/target identity, clock, contract, hold,
   book-family and fair-price check, plus the entire same-contract branch, and
   defers only the discarded cross-line calculation for that native market.
   Foreign-market fallback remains the incumbent calculation. Native root
   enumeration, uncertainties, numerical bounds and failure handling remain.
3. Margin reference CDF formerly scanned every bin at each root evaluation.
   R14 builds one prefix using the exact same left-to-right additions and
   searches completed bins. The final partial-bin addition, outer clamps and
   original normalization remain identical. Only strictly sorted integer bins
   use this path; other inputs retain the incumbent scan. The scope and memory
   end with the synchronous game calculation; there is no cross-game cache.

No probability approximation, rounded cache key, reduced risk scenario set,
changed tolerance, skipped source, recency bucket or less frequent refresh.
Lower-level tail caching, quadrature/mixture refactors and rectangle caching
were rejected after equal-input benchmarks were slower or inconclusive.

## Exactness and board impact

Paired R13/R14 replay uses one frozen capture of every priced CBB board row,
identical input/independent forecast/targets/execution candidates, one pinned
private artifact and alternating evaluation order. Compare full returned
boards and decoded decisions, including all native uncertainty/risk fields,
prices, expected values, grades, stakes, numerical error bounds, source
admissions and failures. Original captured payload JSON must remain byte exact.
Only new release metadata, compressed envelope metadata and the two explicitly
identified discarded-reference work-counter blocks are excluded from equality.
Those work counters truthfully report less work; no error bound is normalized.

Initial admission/deferral-only replay: 72 games /216 markets;
101,964.062ms CPU to87,953.682ms (13.7405% less). Counts before/after:
Best Angle2, Lean39, Watchlist124, No Play51. Promotions0; demotions0;
net actionable change0. A smaller cross-line-heavy pilot saved34%; that pilot
is not a representative whole-board or infrastructure-bill claim.

Final prefix-inclusive replay: 72 games /216 markets;
101,143.550ms CPU to87,809.155ms (**13.1836% less**), identical counts and
complete final semantic equality. Frozen input capture SHA256:
`3b2494aaf9a8b399d4ea5fcbfe377da0e43ba0db3987e24b4af4987ad52acbde`.
Both full-board runs used alternating paired ordering. The small difference
between13.74% and13.18% is not evidence for an additional whole-board saving
from the prefix alone; report approximately13% for the combined change. Private model/source snapshots stay outside the repository.
CPU savings apply to evaluated CBB work; monthly Vercel dollars also depend on
traffic, other jobs, memory and observability. No guaranteed bill is inferred.

## Required proofs

- `node --import tsx scripts/test-cbb-native-work-reuse.ts`: exact CDF edges,
  gaps, clamps, NaN/infinities, ordinary fallback; 192 complete native reference
  comparisons for both sides, same/cross-line/integer contracts, foreign-market
  fallback, invalid receipts/holds/identity/clocks and exception/nested cleanup.
- `scripts/test-cbb-conditional-total-locks.ts --r14`: real deferred predecessor
  through both native heads, complete final decision equality, invalid/missing
  target parity, writer immutability and reader/tracking precedence.
- Repeat complete-family lock proof for literal R13/R12/R11/R10; existing R9
  and legacy lifecycle proofs, native law/risk/reference and source-coherence
  checks. The protected conditional-margin workflow includes the new proofs.
- `npm run verify:model-change`, 8GB TypeScript, affected ESLint, production
  webpack build; clean fresh-main integration check, strict required checks,
  exact local/remote tree and protected expected-head PR merge.
- Production commit/release, ordinary leased refresh and next lock sweep,
  whole-board/source/freshness coverage, literal legacy lock/record preservation
  and reader checks. No manual expensive refresh for a cost experiment.
