# December13 original NBA publication and CFB postseason storage

Base: `79823dfea6afaf85390aa43513fd3945a4ba40ad`. No model fit, coefficient,
calibration head, price-selection policy, grade threshold or directional quota
changes. No added member-facing notice or qualifier.

## NBA lifecycle

`nba_forecast_lifecycle_2026_12_13_r1_original_before_model` restores existing
locked/started original DTOs before new per-game pregame scoring. The strict
pace/overtime clock correctly refused an already-started early game, but the
old ordering evaluated that game before restoring its original and thereby
blocked later games' ordinary T-60 refresh/locks. The same indexed lock read
moves earlier; no new query, writer, provider request, lease or cadence.
Missing originals do not authorize post-tip forecasts or invented locks.
Future unlocked games use the unchanged R47 model/R49 marriage/R5 Total/R2
Margin/conditional SpreadR1 inputs and native math. Newly computed audit
receipts carry the new operational lifecycle identifier. Original DTOs remain
literal and retain precedence, without a new receipt attached to old locks.

## Actual December12 tracking recovery

Eight games, 24 original three-market records and 24 already-settled grades
exist. Only MIL@MEM received its three formal locks. The seven later games
have coherent pregame originals but no lock timestamp. Merely admitting their
21:33:41.895UTC records would be wrong: the last successfully saved member page
at 21:46:11.360UTC contains later prices/probabilities and, for MIN@PHX Total,
Under215.5 / Watchlist instead of the earlier Under216.5 / Lean. Every one of
those seven games' actual T-60 boundaries is later than this publication.

`nba_retained_tracking_2026_12_13_r1_original_dec12` admits exactly the 21
reviewed original record IDs after matching every stored scalar, then restores
the literal last-published page fields for Tracking. The frozen manifest binds
the complete page SHA256, original snapshot SHA256, IDs, source clocks, release
and scalar tuples. Hashes use Node JSON.stringify of the saved source objects.
Full read-only originals, publication and actual grades are a compressed test
fixture. Public probability/price/grade/confidence are copied, not reforecast.
Confidence and gap unit translation is serialization only. Existing outcomes
remain correct at the public page's exact lines; all24 grades are unchanged.
The observed 13win/11loss across all three markets is the actual cohort,
not a hypothetical accuracy improvement or an actionable-only record.

No prediction_record or grade mutation, new forecast, fake lock timestamp,
new publication clock, suppression of an original lock, or general admission
of unlocked history. Any actual locked row always wins. Unknown/tampered
records do not qualify. The existing bounded scalar projection suffices;
no full historical JSON reads are introduced. Tracking aggregate v23 and
foundation key r14/payload v12 invalidate the prior one-game cached aggregate.
Homepage and signed-in Tracking continue consuming the same foundation.

## CFB

The provider's actual next Tue–Mon Dec15–21 scope contains13 games, including
four CFP games whose literal week is999 and nine bowls/FCS games at week1.
The DB constraint allowed only0..20; one CFP row rejected the entire append
batch, leaving Sunday's board without the upcoming week despite normal writer
attempts every five minutes. The weekly rollover itself already selects this
upcoming scope and does not need a new horizon or calendar-week remapping.

`schema-migration-cfb-postseason-week-999-20261213.sql` broadens only the
week constraint to0..20 OR999. It preserves all payloads, provider values,
locks, hashes, permissions, indexes and every other constraint. No model input
transformation or new release wave: active collectorR68/writerR159 and all
current numerical releases remain authoritative. Apply only the reviewed
migration; let the existing leased writer publish its ordinary next cycle.

The PostgreSQL regression reproduces the atomic batch failure, applies and
reapplies the exact migration in an isolated temporary table, appends all13
actual provider games with unchanged JSONB, rejects invalid weeks and proves
unchanged legacy locks/payloads/hashes/indexes/permissions. PGlite is local;
the hosted PostgreSQL16 CI exercises the same migration before production.

## Required validation and release

Frozen actual NBA/page/settlement parity, source-clock refusal, original lock
reader precedence, native writer immutability, late-slate continuation, existing
CFB production/weekly tests, full model-change gate, lint/type/build, hosted
PostgreSQL16, fresh-main clean integration check and protected expected-head/
tree PR merge. Verify production version, normal NBA writer health, all8
December12 tracking games with original public quotes, unchanged original
DBrecords/grades, shared Tracking foundation, full upcoming CFB coverage and
normal successful writer logs. Branch previews do not establish completion.
