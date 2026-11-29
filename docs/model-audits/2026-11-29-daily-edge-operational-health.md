# Daily Edge operational health audit — November 29, 2026

Starting production base: `813df7eeb301514a2d5d1131100b0c204f3e1ee2`.
Task branch: `codex/daily-edge-health-20261129`.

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
| NFL | All 16 weekly games/48 markets in the saved source; lifecycle-filtered reader has 11 games/33 markets. Immutable completed/locked observations retain their original timestamps. |
| CFB | Seventeen upcoming games/51 markets. Montana–Tarleton has no current paired price and is held. Held price/data gaps do not manufacture action. |
| CBB | Rolling board 320 games/960 markets. Two future incomplete evaluations remain internal. Two historical finals are blocked by terminal-fixture continuity; repair below. A separate chat owns the original-risk-receipt reader repair. |
| EPL | Ten weekly games/40 markets; member snapshot and source-specific market trails pass the deep audit. |
| UCL | Eighteen saved games/72 markets; current competition reader passes the deep audit. |

NBA ratings were refreshed at 11:30 UTC; NHL team and goalie statistics at
11:47 UTC. Fresh source comparisons checked exact canonical identities and
current-season rows. NBA's 16 binary floating-point differences are approximately
1e-17–1e-16, not different reported statistics. This audit does not claim future
prediction accuracy or independently revalidate every historical source fact.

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
   member-lock identities while filling absent final facts after a postponed
   game or a provider tip revision across ET midnight. Keep exact season/event/
   teams, verified locked member names, the existing 18-hour bound, and refusal
   of cancellations/conflicting existing finals. Catch-up includes the following
   ET date within the existing three-date ceiling. Fixture seed release:
   `cbb_fixture_seed_2026_11_29_r9_terminal_tip_continuity`.
3. **Schedule regression checks:** reconcile obsolete seven-sport and NBA r22
   assertions with the already-released eight-sport collector and NBA r26 route.

The current BALLDONTLIE replay supplies Creighton 99–Michigan 73 for event
10883720 and Colorado 70–Stanford 65 for event 10883763. Exact locked names,
provider/team IDs and seasons match. The former stored canonical status is
postponed; the latter original tip is 04:59 UTC and revised tip is 06:00 UTC,
crossing midnight ET. Only final canonical result facts may be filled. Ordinary
grading continues from the original frozen picks/lines/prices. No locked
prediction, projection, probability, grade policy, price, stake or evidence is
rewritten; no actionable promotions/demotions or board-count changes.

## Verification and publication

Focused tests cover WNBA empty/ineligible slates, DB errors and the eligible
model path; CBB exact/reversed identities, postponed and midnight finals,
unsafe/canceled results, unchanged fixture/member locks, bounded catch-up and
the existing locked reader/record precedence. The first complete
`npm run verify:model-change` passed; the final combined candidate is rerun before
publication. Focused ESLint passes. Whole-repository TypeScript exceeded Node's
default heap and is rerun with an 8 GiB heap; no source diagnostic was emitted
before that resource failure.

Main protection was verified directly: strict up-to-date branches, enforced
administrators and required `current-main-ancestor`. Publish only after fresh-main
integration, overlap reconciliation and protected PR checks. Production success
requires the deployed commit, ordinary WNBA cron, CBB seed/final grading, unchanged
locked payloads and a repeat live reader audit. A branch preview alone is not
production proof.
