# Daily Edge operational health audit — November 29, 2026

## Production verification receipt

Health PR 1156 merged as `346f67fdeb35b333063c7f47f70c43fbf910bbbd`,
tree `67a96b0564e5ded17a981df4b6c4546c98288978`. All hosted checks passed,
including real PostgreSQL proof. Production readiness confirms that exact commit.

The first ordinary WNBA cycle (529502, 15:23:38–15:23:40 UTC) succeeds without
historical BDL429. The ordinary CBB cycle (529468) recovers the Colorado–Stanford
final and settles its original pending ML/Spread/Total as Loss/Win/Loss. Original
locked prediction/member hashes remain unchanged. Its partial status preserves
the two historical postponed provider conflicts (Creighton–Michigan November 24
and Texas A&M–Xavier November 25); these are not missing today's forecasts.

The first ordinary NFL cycle (529493, 15:21:11–15:30:40 UTC) actually closes.
Vercel shows both writers finished and runtime `writers_settled` at 569,791 ms,
beyond the former 540-second cutoff. It truthfully remains **partial** for separate
props AI preparation: NYG–IND (1392386) offered-player identity is incomplete,
and existing deadline/lock preparation holds remain. No extra paid test, closed
review replay, source omission or relaxed numerical check was used. A completed
lifecycle is not proof that every props review is complete.

At 15:31 UTC the actual nine-reader audit has zero critical coherence findings,
423 saved rolling/weekly games and 1,297 markets. Today's boards remain NBA10,
NHL2, NFL10, CBB45 and EPL6; all today's NBA/NHL/NFL/EPL primary markets are
priced, and CBB retains the one qualified-reference hold described below.
The 87 price warnings remain future NBA games. NBA/NHL/EPL/CFB source snapshots
continue advancing. NFL's 14:38 snapshot remains within its released hourly
cadence/90-minute health allowance. This receipt predates the next due source
capture. All 21 sampled original prediction rows and both original CBB member
payloads compare unchanged after deployment and ordinary cycles.

Starting production base: `813df7eeb301514a2d5d1131100b0c204f3e1ee2`.
Task branch: `codex/daily-edge-health-20261129`.
Integrated production base: `2fc3523ce7aa59cae46803edd0eea2932061e7ec` (PR 1155).
Both tasks' release-registry sections are preserved; the original-risk receipt
repair is part of the base, not reconstructed by this change.

## Today's member predictions

The 14:38 UTC live response, filtered to November 29 Eastern game dates, contains:

| Model | Today's games | Observation |
| --- | ---: | --- |
| NBA | 10 | All 30 markets priced, no held markets; 12 Leans and 18 Watchlists. |
| NHL | 2 | All six markets priced, no held markets; six Watchlists. |
| NFL | 10 | All 30 markets priced and no held markets; three Best Angles, ten Leans, two Watchlists, fifteen No Plays. The source snapshot remains 13:23 UTC while the writer times out. |
| CBB | 45 | Thirty Leans, 75 Watchlists, thirty No Plays. West Florida–Florida State retains its score projection and observed quotes but has three held wager evaluations (no qualified wager); it is not fabricated into an actionable pick. |
| EPL | 6 | No missing current prices or held markets in the three primary card slots. |
| MLB / WNBA / CFB / UCL | 0 | Empty current-day slates; saved weekly/future cards are not counted as today's games. |

These observed labels are source-state evidence, not imposed action quotas. The
release changes no forecast, probability, price-value or play-grade equation.

## Live baseline

At 14:20 UTC, the production read-only internal deep audit returned HTTP 200,
421 games, 1,291 markets and **zero critical coherence findings** across all nine
Daily Edge models. These are saved rolling/weekly boards, not 421 games today.
The 87 missing-display-price warnings were exclusively future NBA scopes on
December 1–4. None was actionable. The initial SELECT-only readiness audit found
all 30 current NBA markets and six NHL markets priced, with no missing market,
odds or required line. MLB and WNBA had no November 29 games.

| Model | Observed baseline |
| --- | --- |
| MLB | Authoritative November 29 empty snapshot; no current games. Offseason reconciler still reports an empty-slate partial, not missing predictions. |
| WNBA | Reader correctly returns an empty slate. Scheduled writer unnecessarily loads historical seasons first and encounters BALLDONTLIE 429. Repair below. |
| NBA | Ten current games/all 30 markets; rolling board 43 games. All 30 current-season team ratings agree with a fresh Basketball Reference parse within floating-point representation. No substantive stat mismatch. |
| NHL | Two current games/all six markets; all 32 current-season team summaries and 79 goalie summaries exactly match fresh MoneyPuck source fields. |
| NFL | All 16 weekly games/48 markets in the saved source; lifecycle-filtered reader has 11 games/33 markets. Subsequent runtime investigation confirms repeated 540-second cron timeouts, despite coherent saved cards. Repair below; not a green writer baseline. |
| CFB | Seventeen upcoming games/51 markets. Montana–Tarleton has no current paired price and is held. Advanced statistics have the within-cadence lag detailed below. Held price/data gaps do not manufacture action. |
| CBB | Rolling board 320 games/960 markets. Two future incomplete evaluations remain internal. Colorado–Stanford has three overdue pending results; repair below. Creighton–Michigan already has three Void results and requires explicit owner review before any correction. A separate chat owns the original-risk-receipt reader repair. |
| EPL | Ten weekly games/40 markets; member snapshot and source-specific market trails pass the deep audit. |
| UCL | Eighteen saved games/72 markets; current competition reader passes the deep audit. |

NBA ratings were refreshed at 11:30 UTC; NHL team and goalie statistics at
11:47 UTC. Fresh source comparisons checked exact canonical identities and
current-season rows. NBA's 16 binary floating-point differences are approximately
1e-17–1e-16, not different reported statistics. This audit does not claim future
prediction accuracy or independently revalidate every historical source fact.

At 14:29 UTC, a fresh six-file CFB source parse has 899 completed games through
November 29 04:00 UTC. The live advanced-state cache, updated at 07:05 UTC, has
884 through November 28 21:15 UTC: 15 later games are now available upstream.
All 884 common games agree after ignoring JSON object order and negligible
floating-point representation. This is a real content-freshness lag within the
released 12-hour cache cadence; the next eligibility is 19:05 UTC. Every current
CFB board game is December 4 or later. No forced state write, competing writer,
cadence change or historical model-input rewrite was made. This remains a dated
limitation of the audit, not proof that every completed game is already ingested.

The beta login returns `error=unavailable`, not `error=invalid`; production does
not currently expose the beta-password configuration. Existing cron authorization
successfully accesses the internal read-only audit. No credential was rotated.

## Repairs

1. **WNBA empty-slate history guard:** read the scheduled DB slate before
   `getModel()`. If no game is outside T-60, return the unchanged zero-result
   contract without historical provider calls or writes. A database failure
   throws instead of reporting a healthy empty slate. Eligible games still reach
   the same model loader and downstream forecast pipeline. Operational release:
   `wnba_daily_refresh_schedule_2026_11_29_r3_empty_slate_history_guard`.
2. **CBB exact-event final continuity:** retain original event, team, start and
   member-lock identities while filling absent final facts after a provider tip
   revision across ET midnight on a pending game. Keep exact season/event/
   teams, verified locked member names, the existing 18-hour bound, and refusal
   of postponed/canceled games and conflicting existing finals. Catch-up includes the following
   ET date within the existing three-date ceiling. Fixture seed release:
   `cbb_fixture_seed_2026_11_29_r9_terminal_tip_continuity`.
3. **Schedule regression checks:** reconcile obsolete seven-sport and NBA r22
   assertions with the already-released eight-sport collector and NBA r26 route.
4. **NFL bounded source completion runtime:** Vercel logs at 09:15 and 09:30 ET
   show exact 540-second timeouts, with ordinary source callbacks still running
   at 527–535 seconds. Extend only the route ceiling to 800 seconds and its same
   sport lease to 900 seconds. The 15-minute schedule, original request-start
   480-second paid-review deadline, scopes, model/generation releases, request/
   spending limits, grades, stakes and locks are unchanged. A virtual 650-second
   callback test verifies whole-work completion and lease ownership without paid
   or provider I/O. Operational release is
   `nfl_forward_refresh_runtime_2026_11_29_r1_bounded_source_completion`.
   This is a candidate repair; actual next-cycle completion remains mandatory.

The current BALLDONTLIE replay supplies Colorado 70–Stanford 65 for event
10883763. Exact locked names, provider/team IDs and seasons match. Its original
tip is 04:59 UTC and revised tip is 06:00 UTC, crossing midnight ET. Only absent
final canonical result facts may be filled. Ordinary
grading continues from the original frozen picks/lines/prices. No locked
prediction, projection, probability, grade policy, price, stake or evidence is
rewritten; no actionable promotions/demotions or board-count changes.

Creighton–Michigan (10883720) is deliberately excluded. Its original three
results are already **Void**, graded at 22:37 UTC November 24 from
`STATUS_POSTPONED`. The provider now reports Creighton 99–Michigan 73. Updating
the canonical final would let the ordinary grader replace those settled results,
so this repair preserves the postponed row and Void grades unchanged. Any such
historical correction requires explicit owner approval, with the original locks
and source evidence retained. The pending-game test and real ledger inspection
must not be replaced with an assumption that both games have absent results.
The owner subsequently approved the three exact corrections (Michigan ML Loss,
Creighton +5.5 Win, Over 161.5 Win) while explicitly prioritizing today's Daily
Edge health. They remain separate follow-up work; this release preserves all
three originals and does not execute that historical correction.

## Verification and publication

Focused tests cover WNBA empty/ineligible slates, DB errors and the eligible
model path; CBB exact/reversed identities, postponed and midnight finals,
unsafe/canceled results, unchanged fixture/member locks, bounded catch-up and
the existing locked reader/record precedence. Both complete
`npm run verify:model-change` passes succeeded, including the final combined
candidate before the final NFL runtime addition. Focused ESLint, whole-repository TypeScript with an 8 GiB heap and
`npm run build -- --webpack` all pass. TypeScript's first attempt exceeded Node's
default heap; its larger-heap rerun had no source errors. The optional Market
Brain PostgreSQL proof is skipped by the suite because its connection is unset;
these repairs change neither Market Brain nor database schema.

After integrating production base `2fc3523ce` and tightening the pending-only
settlement guard, the final full model suite, focused tests, full TypeScript,
ESLint, webpack production build and clean integration-safety check all pass.
The 18 existing open PRs have no overlapping runtime files; five older branches
share only the release registry and must retain fresh-main protection before
any future merge. No unrelated worktree change was discarded.

Main protection was verified directly: strict up-to-date branches, enforced
administrators and required `current-main-ancestor`. Publish only after fresh-main
integration, overlap reconciliation and protected PR checks. Production success
requires the deployed commit, ordinary WNBA cron, CBB seed/final grading, unchanged
locked payloads and a repeat live reader audit. A branch preview alone is not
production proof.
