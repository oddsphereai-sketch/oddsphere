# Current-reader API reconciliation — December 23, 2026

Base: `e2ba49d87f3bc88fd36c74b93b55c7327cfdb1ac`.
Scope: descriptive member-reader statistics for active published NFL, CFB,
NBA, CBB, EPL and UCL boards. No model, grade, probability, writer, locked
record, credential or product-design change. NHL had no published games;
no paid MLB/WNBA requests were made.

## Actual production data and fresh provider receipts

The normal signed-in production `/api/lab/reader-stats` route was captured
for two current games in each active sport (12 responses), alongside the
actual published board identities. Fresh provider reads used the existing
paid credentials and GET only. Raw private receipts and offline replay
scripts are retained locally; no credentials are included in this report.

| Check | Coverage | Result |
| --- | --- | --- |
| NBA season advanced stats | All 53 upcoming games; 1,378 displayed cells | Both exact teams populated throughout |
| CBB full-season stats | All 75 games; 1,800 displayed cells | Both exact institutions populated throughout |
| CFB season team stats | All 13 upcoming unlocked games; 208 cells | Both exact institutions populated throughout |
| CFB season quarterbacks | 26 teams; 80 passers; 715 populated metrics | Both teams populated for all 13 upcoming games |
| CBB recent scoring and sample | 1,350 checks across three categories | Scores/means and actual game counts match attached histories |
| NFL fresh team-box reconciliation | Two live matchup contexts; 1,430 fields | Exact game/team values match fresh raw team boxes |
| NFL selected-quarterback reconciliation | 16 current games; 31 quarterbacks with regular-season passing history; 3,635 field checks across Last 5, Last 10 and Season | Attempts, completions, yards, TD and INT match fresh exact game/player/team receipts after the existing missing-outcome supplement |
| EPL current reader evidence | All 10 games; 220 checks | Recent scoring, xG, big chances and sample counts match fresh receipts |
| UCL current reader evidence | All 18 games; 396 checks | Same checks match using regulation scores, including extra-time fixtures |

The first two NBA, CBB and CFB live season-stat responses also match every
freshly formatted row (13, 12 and 8 rows per game respectively). Both live
CFB passing panels match their exact fresh source player totals. NFL's
one projected quarterback without regular-season passing history, Will
Howard, was looked up by exact provider identity: the feed returned only
three August preseason passing appearances. Those must not be presented
as current regular-season history.

These counts establish the checks performed, not a claim that an external
provider can never revise a source. Full-season college/NBA aggregates
remain distinct from selected recent-game histories. CBB's recent-D1
scoring sample is a maximum of ten complete final D1 games per exact team;
its separate full-season source includes the provider's full-season games.

## Concrete reader wiring corrections

The optional NFL loader for completed games newer than the durable season
state duplicated a looser mapping in production and private preview:

- It required finite rushing yards to retain an otherwise complete passing
  line. Actual McKee game 1392414 has eight passing attempts but null
  rushing fields. Preserve that passing appearance; keep unknown rushing
  yards null, inferring zero only from explicit zero rushing attempts. An
  unlocked QB rushing average is shown only for a complete selected sample;
  partial rushing coverage cannot silently use a smaller denominator.
- It read `sacks_allowed`, while the provider supplies offensive team
  `sacks`. Use the correct field, as the existing durable normalizer does.
- It did not parse the provider's `possession_time` clock when numeric
  seconds were absent. Support the clock and retain numeric-second precedence.

A single pure, reader-only normalizer now serves both loaders. Its source
cache key advances to `nfl-recent-boxes:r2` so the previous mapping cannot
remain cached after deployment. Stored model state and member DTOs are
never written or repaired by this loader. No extra source calls are added.

## Verification

A saved real team box and McKee passing receipt exercise the new mapping.
The production loader is tested with GET-only mocked responses and proves
source/model/forecast immutability. Existing passing-outcome tests retain
literal locked-reader precedence and complete same-sample totals.
Focused quarterback, CBB-sample, comparison, compact-mobile, full-reader,
live-reader and customer-attribution checks and production TypeScript are
part of the validation. Deployment and live confirmation must be recorded
separately from these source checks.
