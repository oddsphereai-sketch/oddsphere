# CFB FCS weekly refresh continuity

Starting production base: `41931e416ca704420e611cf0a3a1fd7b9ecd90f7`.

On December12 the owner explicitly requested repairing the refresh cap after
the live source audit showed missing FCS movement and stale quotes. The
existing gate reports `ordinary_weekly_credit_limit`:14distinct request
attempts,60actual credits spent,12credits conservative next-request estimate,
and13,390remaining shared-account credits. The published board still has all
six games and18market forecasts, but several source quotes are from December11
and Stephen F. Austin has only one December10quote per selected market. A fresh
member-snapshot timestamp does not make those source observations fresh.

## Scope declared before implementation

Raise only the paid FCS adapter's ordinary/T-60 weekly credit ceilings from
60/90 to300/360. The ordinary ceiling covers a full seven-day four-hour
near-game schedule(42league-level pulls,252credits), plus initial gap seeds
and conservative next-request headroom. The60-credit difference remains
reserved for due T-60 waves. These are ceilings rather than spend targets:
normal gap, cadence, time, identity and remaining-balance gates still apply.
At the360-credit ceiling, five whole CFB weeks can use at most1,800credits,
subject to the shared-account live250-credit floor and existing pull caps.
No new job, per-game request, source product, plan upgrade or payment occurs.

The authoritative existing writer remains the only owner and keeps the
`prediction_pipeline:cfb` lease. Bump the adapter to
`cfb_the_odds_api_fcs_fallback_2026_12_12_r7_weekly_refresh_continuity` and
writer to `cfb_forward_evidence_writer_2026_12_12_r158_fcs_market_integrity`.
The model, calibration, source hierarchy, four/twelve-hour cadence, exact-price
grade policy, source timestamps, locks and tracking rules are unchanged.
Identical source tuples have zero changed predictions, probabilities, grades,
promotions, demotions or actionable counts. Fresh future-unlocked quotes can
change ordinary model evaluations through the existing pipeline; those are
not retroactive changes to any stored lock.

The separate Navy–Army upstream home/away price reversal is not repaired by
this allowance. Missing provider FCS public/sharp splits cannot be fabricated.
Do not represent either issue as resolved by a successful price refresh.

## Verification and release gates

Focused tests must prove the60-spent/13,390-remaining Saturday regression,
42due ordinary pulls across a near-game week, reserved T-60 availability,
ordinary and absolute weekly caps, account-floor precedence, unchanged cadence,
actual-receipt deduplication and no historical/current spend double counting.
Existing FCS provider identity, hierarchy and immutable writer/reader suites,
full `npm run verify:model-change`, TypeScript and affected lint remain required.

Publish only from a clean committed latest-main worktree through a protected
PR with required up-to-date checks. Verify the deployed adapter/writer release,
the ordinary due gate, sole leased writer completion, all supported future
FCS quotes and movement timestamps, and exact prior locked records. A preview
or green unit test alone is not production recovery. Record final test and live
results here before declaring success.

Rollback the adapter and writer identifiers together if requests exceed the
existing cadence, the shared reserve is violated, a game disappears, a locked
tuple changes, or source/reader release coherence fails. Preserve every
captured original quote and locked record.

## Exact FCS source identity repair

Raw provider receipts also prove a matching defect: `SC State`, `S Dakota St`
and `SF Austin` do not resolve to their scheduled canonical teams. Add those
three abbreviation-scoped aliases as exact-only matches. Their shorter prefixes
remain rejected, including `S Dakota` for South Dakota State and `SF Aus`.
South Dakota, San Diego State, South Carolina and Austin Peay cannot inherit
those identities. Quote pairs retain exact teams/orientation, kickoff within
five minutes and their original named-book source timestamps.

Different named books may publish a strictly matched fixture under different
upstream event IDs. Keep each unambiguous book's original event ID rather than
erasing all books or overwriting an earlier sharp book. Multiple provider IDs
for one physical book remain rejected; no two sources are spliced into a pair.

Adapter/collector advance to
`cfb_owls_provider_2026_12_12_r3_fcs_exact_team_identity` /
`cfb_forward_evidence_collector_2026_12_12_r67_fcs_market_identity`. A new
collector triggers the existing bounded future-unlocked refresh; original R66
locks keep exact writer and reader precedence. No new price/split source gets
model authority beyond its already approved role, and no grade threshold or
score equation changes. Source-qualified corrected future inputs may change
ordinary evaluations through the established single writer.

The zero-call frozen six-game source replay moves Pinnacle capture from one
game to four, recovers six grading books each for Prairie View–South Carolina
State, Youngstown State–South Dakota State and Austin Peay–Stephen F. Austin,
and restores the genuine Youngstown State Circa split record. The raw response
publishes no other current FCS split event. Recovered source records do not
guarantee a qualifying recommendation: exact-price and freshness gates remain.
The separate Navy primary-provider orientation defect is still unresolved by
this change and must not be described as repaired.

## Production verification

PR #1196 merged as `6613dc6af923e4f7be2d80fa7f312788bbb434cd`; Vercel
reported successful production deployment. The ordinary 15:30 UTC scheduled
writer published five new R67 captures. All four future FCS games have new
15:30 source quotes and all six stored games/eighteen markets remain present.
Stephen F. Austin's selected DraftKings spread history now contains the original
-9.5 and current -11.5 observations. Its reader was verified after reload.
The actual current league-level attempt spent six credits; its two requests
include the quota-free live probe. No historical request ran in that wave.

The normal 16:00 UTC T-60 wave captured and locked Prairie View and Youngstown
State with actual 16:00 source quotes under R67, using six current credits.
The latest remaining-account receipt is 12,968 credits, above the existing
250-credit floor. Mercer retains the exact predeployment market DTOs,
predictions, projected score and football projection. Recovered Youngstown
State Circa evidence is present in the stored source and visible reader.

Focused tests, full CFB production suite, complete model-change gate, TypeScript,
full production webpack build and fresh-main integration safety passed. CI's
real PostgreSQL proof and CFB T-60 proof also passed. No other chat's work was
discarded. The optional CollegeFootballData request failed in both productive
waves, so those runs truthfully remain partial despite successful paid fallback
capture/publication; do not call every upstream provider healthy. Live checking
also exposed first-response stale Next reader caching, addressed separately by
the member cache freshness repair. Navy orientation remains a separate open
incident. These limitations are not reasons to alter the original locked record.
