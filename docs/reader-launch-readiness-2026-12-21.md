# Reader and homepage launch readiness

December 22 update: production composition and authenticated stats wiring are now on a separate staging candidate. See [current staging status](reader-staging-2026-12-22.md). The notes below describe the prior private preview checkpoint.

Prior status: private, live-connected preview; not a production release candidate yet. Preview worktree base: `3862309f85c5574bd955d7b59c39a40292dd5302`. No deployment, production flag, database record, model, grade, probability, stake, collector or prediction writer was changed.

## Verified data and category coverage

| Sport / competition | Categories checked | Data used | Remaining qualification |
| --- | --- | --- | --- |
| NFL | Moneyline, total, spread | Exact published weekly/member game; original locks; current-season QB, offense/defense, completed results and available injuries | Optimized production loading and authenticated integration still required |
| CFB | Moneyline, total, spread | Exact school identity, published forecast, available advanced game data and current season/passing facts | College injuries omitted when no verified report exists; never an all-clear |
| NBA | Moneyline, total, spread | Original published/locked forecast; completed results; native adjusted metrics; observed season efficiency/pace and availability | Production integration and loading gate |
| CBB | Moneyline, total, spread | Exact school IDs; native completed histories; available season metrics; original locked-record overlay | College injuries omitted; production detail/source-version integration gate |
| NHL | Moneyline, total, puck line | Original forecast; completed results; published expected/confirmed goalies; observed goalie/team/special-team facts and injuries | Production integration and loading gate |
| Premier League | Regulation Match Result, total, BTTS, Double Chance | Competition-owned game/metrics, actual pre-matchup results, original decisions and recorded book outcomes | Production competition routing and source/lock integration gate |
| Champions League | Regulation Match Result, total, BTTS, Double Chance | UCL-owned published game, competition-specific results/metrics and recorded sportsbook histories | Sampled future match has no shared Kalshi feed; preserve explicit sportsbook-only state |
| MLB | Moneyline, total, NRFI/YRFI | Real completed stored games; literal selected-market original locks and available historical team/pitcher/first-inning data | Integrate the original-record archive adapter into production; current paid feeds are inactive and were not requested |
| WNBA | Moneyline, total, spread | Real completed native historical game; literal original locked tuples and available pre-matchup results | Historical validation only; advanced current provider coverage must be checked when subscription resumes |
| World Cup | Empty current offseason state | Competition guard excludes club records | A dedicated stored tournament/knockout locked example remains an explicit coverage gate before claiming complete historical World Cup certification |

The earlier 817 source/provider render checks, 817 stats-coverage views, 42 selected-category contract views, 21 offseason views and original-record/default-card checks remain evidence for data mapping. Browser viewport checks cover the populated current sports; they are not physical-device certification. Not every live game was manually opened. Missing optional stats reserve no empty row; original raw model inputs remain accessible.

## Slow Market view: diagnosed and corrected in preview

Before correction, full context blocked Market on optional provider stats. Read-only local samples measured NFL context8.750s, CFB6.660s and NHL5.417s, while their core detail reads were substantially faster. There was also a cache race: the page and reader could resolve different stale-while-revalidate board versions, producing409 responses and repeated page reloads.

The preview now:

1. Loads authoritative Market/Model context first. Optional stats enrich independently; chart loading starts with Market rather than after provider stats.
2. Shares exact-version pending requests between desktop and phone renderers. Failed reads are retryable, and responses must match game ID, board timestamp, lock timestamp and source hash.
3. Captures the canonical full page source before board payload compaction. A bounded development-only memory registry assigns an immutable page-source token. Reader and deferred-detail requests carry that token; a newer lock under an unchanged board timestamp gets its own source rather than replacing an earlier page's payload. Expired/mismatched tokens trigger a fresh page read, never substitution of another record.
4. Separates source-token cache identities so an earlier current-source lookup cannot override a later exact page capture. No source or record is persisted by the preview registry.
5. Preserves Last5/Last10/Season UI selection across enrichment and refresh. Stats failures leave Market usable, and refresh retains already loaded same-source stats.

The final GET-only audit exercises actual page -> source-bound Market -> parallel Stats plus Market -> deferred detail for all seven active sport/competition profiles. Each successful receipt verifies the same original game hash and lock. Local timing output is retained in ignored `reader-load-times.json`; reproduce with `node scripts/operator/audit-reader-load-times.mjs` while8792 is running. These local results are not a production latency guarantee. Initial page rendering and native chart reads remain separately measured: earlier chart samples took NFL1.680s, NBA3.101s and NHL0.036s; initial development pages can take several seconds.

Additional review restored access to each soccer game's existing Double Chance record under Match Result, with separate Market/Stats/Model views. The three overlapping outcome labels remain complete. No 1X2 exchange chart or complementary-probability interpretation is substituted. This is existing source data, not a new prediction or grade.

## Work still required before launch

1. **Production integration.** Move the reviewed reader/card/demo composition out of development-only hooks into the actual member/homepage paths behind the intended rollout controls. Use existing authenticated member readers and cached/persisted supplemental stats. Do not expose development routes, copy local fixture files into production data paths or introduce per-click paid-provider fanout. The local source registry is not a cross-instance production storage strategy. The production build currently ignores the private rendering hooks; deploying this branch alone would not activate the new design.
2. **Complete the release matrix on the integrated build.** Include original MLB selected-market lock precedence, WNBA history, a real stored World Cup/knockout example, all four soccer categories, correct draw/BTTS/FI semantics, both-side prices, single game-line tracking, actual source eligibility and unavailable-source states. Keep inactive subscriptions inactive.
3. **Optimized staging checks.** Measure first load, game/category switching, stats and chart loading on a production-mode build; verify signed-in access, signed-out illustrative demo, native date grouping/forward slates, URL/deep links, fresh locks during a session, refresh/sample persistence, keyboard/focus behavior and desktop/tablet/phone layouts. Real-device checks remain outstanding. Set an explicit latency budget from those measurements; current development timings do not certify production speed.
4. **Owner click-through and protected release.** Re-resolve latest main; reconcile concurrent file/PR overlaps; run integration safety and affected checks from a clean committed branch; verify required current-main/up-to-date protection and exact PR tree; obtain the requested final review, then publish through the protected PR path. After deployment, verify the production commit, member/homepage behavior, data coverage and unchanged original locked records. No go-live action is included in this audit.

## Focused regression proof

`test-reader-progressive-loading.tsx` holds Stats unresolved while proving Market renders; verifies desktop/phone request coalescing, failed-read retry, exact identity/version/hash checks, original source immutability and both soccer extra categories. `test-reader-snapshot-binding.ts` proves owned immutable captures, independently changed locks under one board timestamp, source-specific cache identity, zero network/provider reads for a captured Market, expiry/lock rejection and production disabling. These are reader correctness tests, not model-performance claims.
