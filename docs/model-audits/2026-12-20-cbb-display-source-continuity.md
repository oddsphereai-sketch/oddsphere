# CBB display source continuity

The observed display archive can combine fallback-feed observations with primary-feed
history under the same sportsbook. A matching book name alone cannot prove the
handoff represents betting-market movement. A matching overlap also cannot validate
an earlier, otherwise unattributed excursion.

This repair validates unusually large observed-tape excursions against retained,
paired native OWLS receipts for the exact event, sportsbook, market and outcomes.
It verifies original observation/fetch/insert clocks, source hashes, ingestion IDs,
selection identity, two-sided prices and point-line symmetry. Conflicting native
instants are excluded. Validated history contains the original attributed points;
it does not interpolate or manufacture earlier prices. Actual large changes within
that same-book source remain present.

The current published tuple must match a nearby terminal receipt before joining
that path. If verification fails or pagination is incomplete, retain the actual
current observation, with no asserted older movement or opener. The original archive
is unchanged. Both outcome readers and both comparison endpoints use this tape;
old generic cached observations cannot reintroduce an excluded prefix. Missing feed
coverage cannot revive a large unsupported stored prefix. Collector metadata retains
the mixed-observation flag after backfill so a later download cannot bypass validation.

Verification triggers at a ten percentage-point implied-probability excursion,
four spread points or ten total points. These are display-verification triggers,
not model weights, direction rules or assertions that a large move is false. Reads
are scoped to seven days and exact event/book/market, capped at four pages per group,
32 groups, concurrency four, individual request timeouts and a five-second aggregate
deadline. No new provider request, writer, cron, persistent cache or prediction path
is introduced. Older unavailable history is not advertised as complete coverage.

All stored picks, evaluated/current prices, projections, probabilities, grades,
stakes, model inputs and leases remain authoritative. Existing locked DTOs bypass
the overlay unchanged. Future locks freeze the published display metadata and tape.
The existing single comparison graph and original numeric-threshold movement remain.

Validation: synthetic paired-source fixtures cover an excluded fallback prefix,
both outcome trails, a preserved genuine large move, wrong identity/book/side,
missing/future receipts, native-clock conflicts, symmetric point lines, current
price preservation, source failure and exact locked reader precedence. Existing
member-store tests cover writer immutability and future-lock persistence. Private
read-only board/provider audits remain outside Git; no raw paid evidence or model
formula is included here.

R2 bounded continuation reuses the existing 128-point book compactor on verified
canonical receipts before persisting a member tape. A dense 1,900-pair regression
retains the true first and terminal observations and a late real excursion,
verifies every retained point is original, and limits stored history to 128.
This bounds the enriched tape as well as its input archive and query pages.
A separately stored explicit provider opener remains an opener only when it
exactly matches the first validated native tuple and is not ambiguous. A later
source receipt cannot validate an earlier unsupported opening.
