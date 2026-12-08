# Exact settlement persistence efficiency

Starting production base: `d7b43a407b42e772c52de0c8a65c4de893b90d08`.
The owner requested further database/history cost reductions with unchanged
prediction quality, freshness, coverage and working behavior.

Scope is the existing shared `gradePredictionsForSlate` persistence phase for
all supported sports. No forecast model, input, probability, pick, play grade,
calibration, stake, price, fixture, provider poll, cadence, writer lease, locked
snapshot, grading equation or historical correction rule changes. CBB remains
contextual model R12 / calibration R10 / decision R18 / play grade R17 / pipeline
R66. Operational settlement persistence gets a separate R1 identifier and the
existing CBB daily route advances runtime R8 to R9 for diagnostic accounting.

Every original record and current official result is still read and graded
on every scheduled run. Only a fully identical already-settled outgoing payload
can avoid its redundant database upsert. Compare every outgoing column, not
just win/loss. Pending results keep their existing write and anti-regression
rules; changed scores, flags, source, notes or other grade fields still write.
No stored result is reconstructed or relabeled. An existing-grade lookup error
fails closed before writes rather than treating settled rows as absent.

Actual changed/new payloads retain original order and bounded batches of 100.
Different JSON column sets never share a batch: in particular an omitted
`graded_at` cannot become null or overwrite the original settlement timestamp.
First settlements retain the existing explicit current timestamp. A failed
batch falls back to individual writes with per-record errors; a later bad row
cannot discard earlier valid queued grades. The writer touches only
`prediction_grades`; existing MLB closing-line audit behavior remains in its
original phase. No schema, RPC, background timer or independent writer is added.

The frozen SELECT-only CBB baseline covers 796 locked records across December
2–7. The incumbent performs 19 reads and 796 separate grade upserts, with zero
first settlements. Every attempted mutation was intercepted locally; no live
record was changed to construct this evidence. The candidate must reproduce
all 796 computed outcomes and the same final full grade rows while avoiding
identical writes. Preserve hashes of every original locked record and every
existing settlement timestamp. This is engineering/transport validation, not
an accuracy improvement or a guaranteed hosting-bill reduction.

Required proof: exact original-versus-candidate replay; all-sport scalar grade
parity; pending/final and first-settlement timestamp tests; strict column-shape
batching, full-row comparisons, failure fallback and queued-work cleanup;
actual PostgreSQL-compatible upsert/omitted-column proof; focused tracking and
immutable-lock tests; full model gate, TypeScript, lint and build; clean
fresh-main protected PR and hosted checks. After merge verify production,
natural CBB and shared tracking cycles, complete boards/prices, unchanged locked
records/results/timestamps, truthful checked/unchanged/written counters and
the reduced actual request load. Hold on any same-input outcome, source,
timestamp, lock, coverage, reader or failure-isolation regression.

Completed local transport proofs: the frozen replay retains all 19 reads and
all 796 freshly computed outcomes, skips exactly 796 identical settled writes,
and leaves every full stored grade row and settlement timestamp identical.
All nine sport paths, 100/100/37 batching, source/score/notes changes, pending
protection, first settlements, batch transport/row rejection recovery, dry run
and failure cleanup pass. The actual Supabase SDK fake-fetch proof confirms
omitted/undefined timestamps stay absent from bulk columns and JSON bodies.
PGlite 0.5.15 executes real conflict updates, defaults, foreign keys, atomic
batch rollback and individual recovery; original locked evidence and IDs remain
unchanged. The NFL owner-approved recovery test now accepts either Supabase
single-row or bulk transport and retains its exact target/outcome assertions.
