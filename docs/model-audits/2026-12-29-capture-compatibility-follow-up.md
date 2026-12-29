# Daily Edge production compatibility follow-up

Base: `4debbe28cb01ebd0c4b474d4dff2025ab8f7ded4`, isolated branch
`codex/daily-edge-capture-compatibility-20261229`.

Post-deploy checks caught NBA captures rejected by the installed atomic RPC's
R3-only writer guard. The prior database test hard-coded R3, masking the runtime
R4 compatibility gap. V74 changes only that explicit allow-list, retaining R3
for in-flight compatibility and admitting the already released R4. It updates
no records. Unknown/missing releases still fail closed. The proof now reads the
actual runtime constant and tests both releases, idempotence, exact function
difference, third-market rollback, incomplete captures and immutable locks.

CBB warnings10885198 and10885235 are canonical Ohio–Bryant & Stratton (Ohio)
and Central Michigan–Michigan-Dearborn fixtures. These have no published member
decision and are outside the existing public D1-only scope. The lock sweep now
uses the same exact 2026 school-identity census for never-published fixtures.
It retains visible failure for missing supported games or conflicting identities,
and never excludes an existing stored decision. This does not broaden coverage,
reconstruct missed predictions or suppress a customer's historical record.

No numerical forecast, market evidence, grade, stake, price selection, source
budget, cron cadence or shared sport lease changes. Promotion/demotion0/0.
Existing locked payloads retain exact writer and reader precedence.

Require full model checks, focused CBB/real PostgreSQL atomic proofs, type/lint,
production build, clean committed integration guard, protected PR and actual
production adoption. Apply only the versioned migration after protected merge;
verify normal NBA captures, CBB lock scope, board coverage and old lock hashes.
