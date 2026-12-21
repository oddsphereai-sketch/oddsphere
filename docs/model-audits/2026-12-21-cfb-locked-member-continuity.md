# CFB published lock continuity

A scheduled member refresh rebuilt locked cards using a rolling72-hour market
history. When old observations left that window, already-published line/odds
trail points disappeared or changed their timestamp. The original locked pick,
probability, grade and execution price were not changed by that particular defect.

Starting base: d9c4386b284cb5717848fda6a720a95915b8cf76. WriterR163, fixtureR107,
member snapshotR66 and snapshot readerR49 preserve the complete previously stored
locked game DTO before publishing the next snapshot. New/unlocked games and first
locks use their normal current inputs. A conflicting game identity, invalid stored
payload or continuity-read failure prevents replacement of the existing board.
Valid stale stored locks may be reused by the writer only, at the same identity;
normal member-reader freshness rules remain unchanged. Expired games are not
reintroduced into a new slate. Immutable original DTO hashes bind the composed
snapshot provenance; no extra ledger, provider, job or snapshot table is added.

This prevents further reconstruction; it does not restore previously missing
historical chart points. Existing current locked payloads retain precedence and
are not corrected. Only one existing leased writer publishes, with one bounded
existing snapshot read and the original single upsert/size limits. Read failures
preserve the last board. This continuity component changes no numerical rules, data requests or writer
cadence. It ships alongside the separately versioned resolved-Margin-price
correction; see its audit for the exact numerical scope and paired impact.

The reader correction is not qualified by this display test alone.
No future accuracy guarantee is implied. Required validation includes literal
legacy locked JSON, actual writer/reader compressed round trips, rolling-window
and outage controls, genuine unlocked/first-lock updates, source/identity/error/
size bounds, full model/focused/type/lint/build/hosted PostgreSQL checks, fresh-main
integration and protected PR release, then ordinary production publication proof.
This note remains a candidate record until those checks and live proof are saved.
