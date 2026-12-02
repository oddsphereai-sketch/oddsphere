# NFL verified injury fallback, December 2

Starting main: `a1fff622071ae71f23e5c91524ba5c7c7c8d3d8e`.
Isolated branch: `codex/nfl-cbb-total-inputs-20261202`.

The game-designation collector normalized successful empty pages into an empty
availability object, counted each matchup resolved, and skipped its existing
legacy injury fallback. The writer's existing first-capture merge correctly
refused that unverified object. Eight of the current14games consequently had
`injury_report_unavailable`: their24decision-price fields were empty despite
actual source quotes. Their incomplete evaluation also prevented the stable
market-reader stage. This is an ingestion/eligibility defect, not evidence that
the market supported a side that the model deliberately ignored.

The new opt-in full-game source policy accepts a designation result only when
the existing first-capture merge accepts it. Remaining teams use the same
bounded sequential `player_injuries` fallback. Complete primary reports and
exact-player clearances retain priority. Empty or failed fallback remains
unknown. Prior player injuries, exact-player clearance rules, original source
clocks and request budgets are unchanged. Actual requests increase only when
using the already-budgeted fallback. Default and NFL props callers do not adopt
the new policy. The authoritative full-game family and explicit old snapshot
contracts are recorded in the release registry; there is no alternate writer.

The predeclared regression failed before the fix: empty primary produced only
a designation request, with no legacy request and no accepted report. It passes
after the fix, including real-shaped Questionable data, empty/403 fallback,
explicit active clearance, unchanged legacy caller and partial-batch bounds.

A bounded read-only provider inspection completed16:20:21.680UTC: fiveHTTP200
pages,495rows,all32teams. Page5had95rows and terminal metadata with no next
cursor. The initial inspection conservatively labeled cursor exhaustion unknown
because it required an explicit `next_cursor` key. The production BDL parser
already treats omitted/null `next_cursor` as terminal; the exact saved last page
and short-page count prove terminal pagination under that parser. No invented
cursor, extra page or new source receipt is claimed. Raw bodies, request/response
clocks and hashes are preserved privately.

Fourteen exact latest immutable source IDs were selected using scalar metadata,
then hydrated one at a time and checked against their stored payload SHA256.
All share16:22:10.627UTC, after the actual injury inspection. Total source JSON
was1,648,802bytes; the existing season-state cache was5,544,104bytes. Existing
named-book history used18SELECTqueries/16,968rows, zero rejected pairs,14games;
its normal reader enforces native identity, source clocks and availability.
The offline replay copies and hashes the exact current writer semantic and
fixed-point block. It first verifies every original native score and all18
stored priced pick/quote/grade/P/EV tuples (maximum numeric difference6.4e-16).
It then substitutes only genuine recovered fallback reports for null reports,
retaining every original market input and timestamp. All14quarterback/base
regimes remain unchanged; the previously blocked markets can now apply the
existing market-reading consequence and qualification. No production model job,
AI request, refresh or database write was run.

| Market | Before | After |
| --- | --- | --- |
| Moneyline | 1Lean,5NoPlay,8held | 2Lean,12NoPlay |
| Spread | 5Lean,1Watchlist,8held | 7Lean,6Watchlist,1NoPlay |
| Total | 1Best,4Lean,1NoPlay,8held | 1Best,10Lean,3NoPlay |

Thus actionables11→20: six Total/two Spread/one ML promotions; no existing
priced actionable demotions and no new Best Angle. This is a same-source
counterfactual board comparison, not a historical win/loss result or a fitted
accuracy claim. Price, probability, market-resistance and stake thresholds are
unchanged. There is no automatic flip, forced promotion or added future-day
validation quota. Failed NFL and CBB Total candidates remain inactive.

The [compact comparison](2026-12-02-nfl-verified-injury-fallback.json) retains
source hashes, actual quotes, grades, probabilities, original/new scores and
quarterback regimes. Private reproducibility packet:
`ops-local/learning-lab/nfl-cbb-total-inputs-20261202`, with all failures and raw
source bodies preserved in compressed content-addressed storage.

Engineering and production verification are recorded below as they finish.
Rollback must use a new protected forward commit restoring the prior opt-in
policy and explicit release family. It must preserve every already-published
locked source/card; never rewrite new locks into old semantics.

Local validation: focused NFL suite passed, original R74 predecessor/mixed-contract
controls and publication-clock/locked-card proof passed, TypeScript passed,
affected-file lint passed (four pre-existing unused-variable warnings), default
Next production build passed with the local font fixture. Repository-wide lint
also ran and reports1,380existing errors/334warnings outside this scoped change;
no changed-file lint error was introduced. The full `verify:model-change` suite
including its post-checks passed. Actual PostgreSQL proof is not claimed locally
(the local URL is unset); the hosted proof and hosted build must finish before
merge. Clean integration safety passed against maina1fff622, with no uncommitted
file overlap. Read-only branch protection confirms strict up-to-date branches,
required current-main-ancestor(app15368), and enforced administrators. The stale
held PR1150 roster hunk was reviewed: the corrected R125 preparation/cutoff
implementation already on main stays intact; this branch changes only its
writer release and availability option. PR1150 is not being merged or used to
restore its superseded R122 behavior. The separately declared CBB Total C56 failed
its177-case screen93–84→91–86, with worse proper scores; it remains closed and
is not part of this runtime release.
