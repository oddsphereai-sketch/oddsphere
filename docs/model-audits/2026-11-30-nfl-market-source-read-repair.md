# NFL market-input collection timeout repair

Base f4e77af9a292cd045ebf97456f544be618521a37; dedicated branch
codex/nfl-market-source-read-repair-20261130. The owner asks whether current
live picks use market opposition, separately from the new AI reader work.
This repairs a concrete source-input read failure. It does not claim better
future picks or release a failed numerical candidate (C1–C13 remain inactive).

## Saved evidence, not inferred opposition

The10 original November29 NFL Total receipts all report
no_qualified_economic_episode, no selected named price sources and
market_story_unavailable. Six were actionable, with1 win/5 losses. Both
supporting and opposing context IDs exist; some are alternative forecasts,
not market signals. Do not count them as independent sharp votes.

Public-splits/price collector jobs12:00Nov29–02:00Nov30 show56 invocations:
12 shared-lease skips,41 read timeouts and3 successful captures (12:01,12:31
and21:45UTC). The12:31–21:45 gap spans all afternoon T60 locks. The remaining
attempts abort before fresh Owls price collection. Native1392384 price tape has exact Circa/Pinnacle
pairs last fetched12:31, over two hours before its T60 prediction. Native game
IDs are correctly aligned. A current retail price can still exist while the
separate qualified sharp-price input is unavailable.

NBA differs: all10 original receipts were inspected. Six show an actual Total
score effect; seven record opposing named sources, five of those with a score
effect. It is not globally market-blind, and opposition does not necessarily
flip a pick. Those observations alone do not establish that following each
opponent would be a stable profitable replacement. CBB's44 frozen Total
resistance-grade assessments report no qualified current-contract demotion;
36 are already Watchlist,7 No Play and1 Lean. Their full factual score-law
inputs remain separate from the specific resistance-grade gate.

## Exact-semantics performance correction

The old reader selects game/schema fields from every historical window row
and the two newest rows per event. PostgreSQL must decompress each large JSONB
payload even for a narrow JSON projection. It repeatedly exhausts its existing
10-second budget and aborts the entire source collection before HTTP requests.

The new reader selects only scalar metadata for window discovery and exact
latest-state selection. It still examines the newest row without a start-date
filter, preserving cancellation/reschedule precedence. Only then does it select
JSON from at most64 exact newest primary keys. Complete unique membership and
unchanged scalar identities are required before the unchanged payload/schema/
clock/team/cancel/move/namespace validation. No fallback to older valid data.
The same source set yields the same collection games and therefore zero
same-input numerical/grade/board changes. Historical payloads are never edited.

The existing telemetry stamps
nfl_forward_collection_slate_2026_11_30_r2_metadata_first and reports hydrated
row count. No new endpoint, provider request, writer, timer, lease, database
schema, source-age threshold, new reviewer activation or independent model.

## Read-only production-data benchmark

One bounded SELECT-only comparison, no provider/model call or writes:

| Stored cutoff | Candidate | Original |
| --- | --- | --- |
| Nov29 17:00UTC, Nov29–Dec5 window |11 remaining exact native events;2.590s;635,748 response bytes;11 hydrated payloads|Times out10.007s after2,422,683 response bytes|
| Nov30 13:16:57UTC, Nov30–Dec6 window |Tonight's one event;.622s;120,046 bytes;2 hydrated latest payloads|Not rerun|

The historical cutoff is opened forensic data, not a candidate betting backtest
or newly manufactured historical freshness. Unchanged quote confirmation versus
provider-last-update semantics are not altered. Freshness/same-book/canonical
proof still governs all ordinary future market episodes.

## Verification and live gate

Focused tests exercise1001 historical metadata rows with exactly one latest
payload read; page completeness, duplicates/missing/drifting hydration, foreign
schema, payload/source clocks, cancellations, moved-week latest state, empty
slates and source immutability. Existing full collector tests retain one odds
and one splits request per league and preserve optional-provider failure logic.
Full model safety/type/lint/build and strict fresh-main/protected release checks
are required. Live recovery must be demonstrated by the existing ordinary
collector succeeding and fresh stored prices being available to the existing
NFL reader. A preview, a passed mock or this SELECT benchmark is insufficient.
Rollback restores the previous source reader; no historical receipt is deleted.

Private originals and read-only benchmark are archived under
ops-local/learning-lab/nfl-market-source-read-repair-20261130. No credentials,
original member/provider bodies or private projections are published in git.

Completed local verification: focused collector/source-read tests, full model-
change suite, full TypeScript, scoped ESLint and webpack production build pass.
The first sandbox build failed only on existing Google Font downloads; the
network-enabled rerun passes. Optional local PostgreSQL proof is skipped, not
claimed passed. No paid/provider/model replay was used.
