# December 29 Daily Edge warning recovery

Starting production base: `990030499da6c91052ae128a5c3c322869a542c5`.
Isolated branch: `codex/daily-edge-warning-repair-20261229`.

This is an operational correctness repair. NBA R52 and every numerical model,
calibration, prediction side, probability, offered price, recommendation rule
and stake remain unchanged. No historical record is corrected or reconstructed.

## Confirmed causes and repair

### NBA partial tracking refresh

The current scheduled tracking refresh repeatedly returned `partial` without an
error message. Its handler persisted integrity failures but omitted errors from
the main refresh summary. R7 now persists bounded, date-scoped underlying errors
and preserves the integrity-failure diagnostics.

A complete, mutation-guarded local replay against current production reads
identified the actual blocker on December 30: `NBA native Total authoring status
differs`. An entirely unpriced future game legitimately lacks the applied native
priced Total receipt. Its independently displayed winner nevertheless reached
new-record assertions, throwing before the batch could commit other games.

Record writer R4 waits when all three execution prices are null. This check runs
**after original locked-record precedence and the pregame clock gate**. Other
priced games continue through all unchanged native receipt/coherence assertions
and the same atomic game commit. Existing records remain unchanged, and the
existing scheduled writer retries when prices arrive. R3/R2/R1 evidence remains
supported. No member prediction or actionable recommendation is removed.

Actual read-only replay of December 28/29/30: errors **1 to 0**, with all three
dates clean. Both complete runs used 208 requests and 37,771,901 response bytes.
`apply:false` and a global database-mutation guard prevented record, grade and
lock writes. The three allowlisted RPCs were independently verified STABLE
SELECT transports. An earlier diagnostic with an overly narrow RPC guard is
excluded: its blocked reads are not production evidence. Live dry-run calls
completed in the job log, but their HTTP response transport failed; the local
guarded replay supplied the full underlying error.

### Missing Maryland Eastern Shore–Morgan State fixture

Both ESPN fixture `401925845` and BDL fixture `10885396` identify January 2 at
Morgan State's Hill Field House. ESPN explicitly returns `timeValid:false` and
BDL reports `TBD`. Morgan State's official men's schedule also leaves the time
blank; the women's 2 pm fixture must not be substituted for the men's game.
Source: <https://morganstatebears.com/sports/mens-basketball/schedule/2026-27?grid=true>.

The model correctly refuses an unverified venue/tip context, but the coverage
filter dropped this fixture entirely. Publisher R72 admits a new unpublished
D1/D1 scheduled fixture to the existing schedule layer only after exact oriented
institution matching, a unique official fixture, the identical placeholder date,
an explicit false time-validity flag and a real receipt clock. Prior stored,
locked and quarantined IDs cannot enter this new path. The schedule displays
`TBD`, never midnight as an actual tip. No forecast, price, grade, tracking row or
lock is fabricated. Once evidence becomes complete, the same existing leased
writer handles ordinary prediction publication.

The existing day-level official read is reused, bounded by the seven-date slate.
A scheduled TBD fixture also retains its schedule presence after the placeholder
clock without being treated as a failed model evaluation. The model-eligible
list continues to contain actual published forecasts only.

### CBB provider nickname mismatch

The separate fixture 10885511 quarantine is a stale canonical team label, not a
new school: canonical team 431664 / BDL 832 still says `PANHANDLE ST`; the current
exact BDL team/fixture say `Oklahoma Panhandle PANHANDLE ST`. The existing verified
identity catalog already binds provider 832 to ESPN 2824. Official fixture
401929403 independently confirms that school at Oral Roberts, January 2 at 8 pm
ET, Mabee Center, with confirmed time and the same orientation.

Use the existing tested exact-fixture metadata repair helper for a one-time
compare-and-set of **only** that team's `display_name`. Revalidate the exact team,
BDL game and official paired fixture immediately before the operation. Preserve
all other team fields and every stored member/tracking payload. The existing
leased CBB seeder can then reconcile the canonical fixture normally. This does
not expand the owner-established cross-division prediction scope or hide other
identity conflicts. Raw verification receipts and before/after metadata stay in
the private operator archive, never in a public model or locked record.

### UCL exchange receipt

The existing provider returned HTTP 200 with `success:true`, `source:kalshi-v2`,
`cached:false`, `status:no-data`, a fresh timestamp and an empty data object.
Its legitimate uncached empty response omits `ageSeconds`. The parser rejected
that format, throwing before sportsbook-history capture could continue.

Receipt validator R2 recognizes only that explicit successful fresh empty shape.
It creates no quotes, does not accept timestamp-only nonempty/cached data, and
still rejects stale/future/error receipts. Prior quote values, observation clocks,
histories and frozen chart receipts remain exact. Existing display storage keys
and schema release remain compatible; no historical chart migration is needed.

## Impact and safety

- Promotions zero; demotions zero; current model/actionable boards unchanged.
- One verified CBB schedule fixture restored; no empty prediction card.
- No new writer, cron, sport lease, paid provider request or credit increase.
- Historical book-backfill deferral remains an intentional bounded cost guard.
  It is not authority to raise the provider allowance or fabricate a history.
- MLB's empty offseason board remains correct. This change does not weaken the
  slate-reconciliation fail-closed rule merely to make an offseason warning green.
- No claim that these operational repairs improve prediction accuracy.

## Validation and release

Focused tests cover the real empty-source shape and its negative controls,
retained quote immutability, persisted error bounds, exact D1 schedule admission,
writer behavior before/after the placeholder time, a mixed priced/unpriced NBA
slate, future-price deferral, pregame boundaries, legacy locked precedence,
atomic calibration refresh and all-sport frozen chart continuity. All run without
provider or production writes.

Required release gates: full `npm run verify:model-change`, final TypeScript,
focused ESLint, production webpack build, fresh-main integration safety and a
protected PR. The first sandboxed suite was blocked by the test runner's IPC
pipe permission and was rerun with dummy credentials outside that restriction.
The first build's font fetch was network-blocked; the network-enabled build
passed. Optional local PostgreSQL validation is not claimed when unset.

After merge, verify the deployed commit, R7 tracking log reasons, R4 NBA writer,
successful existing tracking cycle, R72 CBB publication and the visible TBD
fixture, successful UCL source capture, unchanged sampled locks, current priced
coverage and ordinary lock-sweep health. Do not declare a branch preview live.

Rollback: revert the operational release through a new protected PR, preserving
all stored locks and quote archives. Do not reset history, regrade records, raise
budgets or relax complete-receipt checks.
