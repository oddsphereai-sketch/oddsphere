# NBA tracking: historical settlement without model execution

Base20cb7a3c2b993e4baadca0953bd3015c7be31c20; dedicated
`codex/tracking-health-followup-20261224` worktree. This follows live PR1244.

The live recovery correctly restored all15 December23 games and45 predictions.
Both existing public tracking snapshots published successfully; the actual
all-sport integrity audit checked1543 recent records with zero findings. However,
the owner-triggered NBA tracking refresh still reported a partial run because
its creation phase unnecessarily entered the full old slate’s model pipeline.
The deliberately preserved mixed-source UTAH–NY record rejected that model read.
No record, score or grade changed; settlement was already complete.

R6 tracking publication now selects only games with actual tip strictly ahead
of its captured clock before calling the same atomic R3 writer. An entirely
completed slate makes one small prospective-ID SELECT and skips forecast math.
Final-score ingestion, grading, pending repair and both snapshot publications
continue through the existing path. A future rescheduled fixture on an older
date is still selected. Read errors, duplicate/invalid IDs and more than32 IDs
fail closed rather than truncate coverage or silently skip a failed lookup.

No numerical law, prediction/calibration/model/grade/selection identifier,
provider cadence, sport scope, original evidence or locked field changes.
The existing `prediction_pipeline:nba` lease and sole writer remain. Operational
identifiers: `tracking_refresh_publication_2026_12_24_r6_nba_pregame_scope` and
`nba_tracking_creation_scope_2026_12_24_r1_pregame_only`.

The regression executes the actual NBA service branch: the45-record historical
incident invokes no forecast writer while score ingestion still runs; exact
future IDs reach the writer. Helper tests cover old-date future games, source
clock, read failure, duplicate/invalid and overflow refusal. Existing tracking
helper checks, full model-change suite, TypeScript, build and focused lint are
required before protected publication. After deployment run the same existing
NBA tracking refresh for December23 and require success, zero creation/errors,
unchanged45 original record scalars and the same live15-game results.

Separately verified the already-published CBB metadata repair: all12 exact
incident targets now match their live provider team/fixture records and return
already_repaired, zero writes. The affected Marshall/WVU Tech matchup and105–60
final are independently confirmed by both official schools:
https://herdzone.com/news/2026/12/23/mens-basketball-herd-mens-hoops-spreads-holiday-cheer-with-wire-to-wire-victory
https://goldenbearathletics.com/sports/2026/12/21/mens-basketball-vs-marshall-dec-23-2026.aspx
No retrospective forecast is generated for a fixture without a saved prediction.
