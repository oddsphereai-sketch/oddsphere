# Full-UTC pregame lock coverage

Starting production base: `42b4a32fdc233d5a5e29fe083f2b6a24181d7cfc`.
Operational release: `pregame_sweep_coverage_2026_12_16_r1_all_utc`.

## Confirmed failure

The two scheduled minute windows were14–23UTC and00–02UTC. The last
December16 sweep in the bounded02:45–03:40UTC lifecycle read started at
02:59:41UTC; no03:00 sweep existed. Denver at Portland, game411225, tipped
at04:00UTC, with its ordinary T60 deadline03:00UTC. Its stored records locked
at03:33:24.645UTC during tracking refresh. Both stored fixture clocks agree;
this was not a schedule correction. The source and locked records are preserved
literally in the private dated learning-lab archive. No lock was repaired.

## Prospective repair

Use exactly one `* * * * *` lock-only cron. Existing scheduled hours retain
their current dispatch. Added03–13UTC hours authenticate and respect kill
switches before one nearby-fixture query, restricted to existing sweep owners,
current/next Eastern slate, and game times within one hour either side of now.
The query selects only slate_date, caps at200 rows and has a five-second abort.
No fixtures means zero provider calls, model calls, writer leases and log writes.
This adds660 cheap probes/day at most (about19,800 per30days); actual due
windows use the existing lock handler. It is not a second numerical refresh.

Errors, null/unknown dates and capped/incomplete results fail open to the
existing sweep, with explicit coverage metadata. They cannot authorize a skip.
Manual dates, non-lock-only calls, dry runs and inactive gates retain their old
path. Date-scoped dispatch supports games entering T60 before Eastern midnight
whose tip belongs to the next slate. Each date uses the same sport lease and
unchanged authoritative writer, with a shared55-second soft deadline. The
internal second date bypasses only the minimum completed-run interval so the
first date cannot starve it; independent calls retain0.75-minute suppression.
Deferred dates return503 and retry on the next scheduled minute.

## Model and public-record boundaries

No numerical forecast, probability, selection, price, grade, stake or
calibration formula changes. NBA R50 and every other numerical identifier stay
exact. Zero formula-driven actionable promotions/demotions. Restored T60 timing
can change future source capture, as the existing lock policy intends. No
assertion that a hypothetical earlier lock would have won. No existing locked
projection, DTO, evidence, price or record is modified or reconstructed.

The runtime writer, immutable lock authority and reader precedence are unchanged.
The operational identifier is returned in coverage and lock-only result details.
No UI notice, new prediction writer, provider budget increase or DB shadow.

## Validation and release gates

`test-pregame-sweep-coverage.ts` exercises all1440minutes of winter and summer
UTC days, exactly one cron entry, the actual DEN T60 boundary, both midnight
offsets, safety bypasses, empty windows and fail-open uncertainty.
`test-pregame-sweep-coverage-route.ts` invokes the real route with all network
forbidden: auth and kill switches precede reads; empty added hours perform
one bounded read/zero writes; two real slate handlers retain leases without
cadence starvation; probe failure recovers; exhausted budget returns503.
Both tests are included in `verify:model-change`.

Release additionally requires existing NBA prediction-record writer/boundary,
locked member reader and MLB/NHL focused suites, full model/type/lint/build,
clean fresh-base integration, protected expected-head/tree checks, then actual
production schedule/release and ordinary sweep verification. Branch tests alone
are not production proof. Private release evidence records the final check,
PR, deployment and live verification results; this document does not claim
those gates complete before they execute.
