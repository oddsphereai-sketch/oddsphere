# December23 NBA tracking recovery and prospective lock integrity

Base: d3f4450057e1e93428db5ceffcaa9975f4305d1a. Isolated branch/worktree:
`codex/tracking-dec23-integrity-20261224`, `/private/tmp/oddsphere-tracking-dec23-integrity-20261224`.
Owner December24 instruction: fix missing yesterday tracking and prevent recurrence;
use the predictions members actually saw even when the lock job failed. No new
forecast, backdated lock, forced upset or candidate promotion is authorized.

## Confirmed incident

All15 December23 ET NBA games have45 stored predictions and45 auto-ingested
settlements, but zero non-null lock timestamps. Public eligibility requires a
lock, except for the narrow already-reviewed December12 publication. That is why
this NBA slate disappeared from public tracking despite visible predictions.

NBA sweep logs show12 runs ending before lifecycle close. The writer accepted
`externalIdsFilter` but applied it only AFTER executing the entire slate model.
Once games began, a partial UTAH–NY capture (ML/Spread at00:18:33.948UTC, Total at
22:35:04.012UTC) threw the retained-pregame consistency guard and blocked later
unrelated targets. Per-market sequential persistence allowed partial captures.

The all-sport audit covers December23 05:00UTC to December24 05:00UTC, plus date
keys: CFB4games/12records and CBB9coveredgames/27records are locked/settled. A
Marshall–West Virginia Tech fixture has no model records and no saved member-game
publication (`cbb::member-game::10885154`). It matches the fixture-identity quarantine documented in
`cbb-slate-display-name-repair-20261223.json` (provider team916 / WVU Tech).
There is no saved covered forecast to restore; do not fabricate retrospective predictions. No other sport has games
in this stored ET window. No claim of external-provider schedule completeness.

## Exact historical recovery

The immutable fixture contains the actual last successful member publication,
key `nba::2026-12-23::current-only::live-copy`, generated00:02:04.095UTC December24,
payload as_of00:02:02.346UTC. Its53 rolling cards include all15 target games.
Per-game updatedAt is22:35:04.012UTC for the first three,00:01:57.544UTC for the
remaining12; every prediction source predates its tip. The first three are
retained originals, not new post-tip predictions. A page generated after T60
cannot prove a successful T60 capture. These are exact last published pretip
predictions, not fabricated on-time lock records. Null locked_at stays null.

The exact reviewed45-row scalar manifest is admitted only when every original
field matches. Reader projection takes original member side, line, price,
probability, confidence and grade. One unsealed GS–LAC Spread stored result was
Win on LAC+4.5; the member page actually showed GS−4.5, a Loss. Render that exact
contract's independently verified settlement only after matching original
record fields, original result and final scores. No original record or grade is
updated. Any real lock takes precedence; unrelated/tampered rows fail closed.

Recovered page directions: ML9–6, Spread9–6, Total7–8;13 recommendations9–4.
These are DIFFERENT source-time predictions from the morning frozen comparison
(ML9–6/Spread5–10/Total7–8). Offline candidates are not released by this repair.
Unit test proves all45 contracts, grades, original final scores, tamper refusal,
exact public hash, unrelated/legacy-lock precedence and original byte immutability.
No new product copy, labels, qualifiers or layout changes.

## Prospective repair

Pass target IDs through the sole pipeline to the games query BEFORE feature,
injury, market-evidence and native-law evaluation. No independent model or
calibration equation changes. Keep all ordinary board and provider collection
coverage; only targeted lock work is bounded. Two-game minute batches rotate so
one persistently bad game cannot starve healthy games. Tests drain the thirteen
healthy games of a15-game same-tip slate while two remain permanently failing.

Migration73 installs a service-role-only, security-invoker transactional RPC.
The same existing leased writer plans a complete game before any write. A Held
or failed market preserves the complete original tuple. All markets insert or
update in one PostgreSQL transaction, with per-game serialization, row locks,
exact source-clock/DTO/member equality, immutable identity guards, existing-lock
precedence and tip-time checks both before and after work. A third-market
failure rolls back the earlier two. The sweep still refreshes data, executes the
same model, verifies coherent contracts, locks and publishes exact saved cards.
No new writer, lease, schedule or raw money/ticket history is added.

Required verification: new historical/rotation/boundary tests; real disposable
PostgreSQL rollback/identity/lock/clock proof; existing R52/native/record and
tracking suites; full verify:model-change; TypeScript; build; fresh-main overlap
safety; protected PR and matching remote tree; schema installed before R3 writer;
production deployment, shared lease, publication/record coherence, member tracking
and next genuine lock sweep. Do not claim future lock proof from offline tests.
