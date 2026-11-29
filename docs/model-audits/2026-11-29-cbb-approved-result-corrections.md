# Owner-approved CBB result corrections — November 29, 2026

Base: `346f67fdeb35b333063c7f47f70c43fbf910bbbd` (live health PR 1156).
Branch: `codex/cbb-approved-final-corrections-20261129`.

The owner explicitly approved these exact historical corrections while directing
that today's Daily Edge health remain the priority:

| Original record | Original locked pick | Original result | Approved result |
| --- | --- | --- | --- |
| 652346 | Michigan moneyline | Void | Loss |
| 652347 | Creighton +5.5 | Void | Win |
| 652348 | Over 161.5 | Void | Win |

BALLDONTLIE exact event 10883720, season 2026, Michigan team 118 / Creighton
team 84 reports Final, Creighton 99–Michigan 73. The retained November 29
14:21:47 UTC receipt supplies the 59–38 and 40–35 half scores, revised provider
start 22:55 UTC November 24, and final status. Original canonical start remains
22:30 UTC; original public locks remain 21:32:34.848 UTC November 24. The original
Void grades were written at 22:37 UTC from `STATUS_POSTPONED`. No source status
is inferred from a prediction or a newly fitted model.

The existing leased CBB daily cron appends checksum-bound original-pick copies,
then the existing shared grader settles only the copies against the approved
exact-event final facts. It does not change the postponed canonical fixture, any
original prediction, original Void grade, or locked member payload. The copies
include complete original record and grade rows, their approved SHA-256, source
observation and explicit correction provenance. Reader precedence uses the same
released append-only correction mechanism already used for NFL/CFB, avoiding
double counting while retaining originals as evidence. No new writer or timer.

The original CBB tracking serializer recognizes only fully validated correction
copies as additional result evidence; these cannot create a duplicate original
market or alter its original writer check. The read-only settlement audit hydrates
only the at-most-three correction copies instead of expanding every historical
snapshot. Missing, duplicate, changed or unapproved sources fail closed.

Model/calibration R8, decision R16, grade R15, publisher R60 and original tracking
serializer R43 are confirmed against exported constants and the R8 manifest.
The new correction record version identifies result provenance, not a new
forecast. Original model/calibration/grade releases, scores, probabilities,
confidence, prices, lines, picks, stake evidence, publication/lock clocks and
member snapshots remain exact. Today's board and actionable counts change by
zero; zero promotions or demotions. Current-model accuracy must not be claimed
from a mixture of correction IDs and model releases.

Validation includes real original fixtures, all three computed outcomes, original
writer immutability, both reader orderings and winner-scorecard precedence, exact
source/grade retention, changed pick/price/line/clock/probability/identity refusal,
conflicting canonical-final refusal, bounded audit hydration, writer idempotency
and failed-read controls. The complete model suite, TypeScript, lint, production
build, integration safety and protected fresh-main publication remain required.
Live completion requires three materialized/settled copies, original hashes and
grades unchanged, actual tracking-reader precedence, and a fresh Daily Edge audit.
No model/provider call or paid AI test is used to check this correction.

The final local complete model suite, new correction tests, existing tracking
integrity/original CBB writer tests, whole-repository TypeScript, focused ESLint
and webpack production build pass. The local optional PostgreSQL proof is skipped
because its connection is unset; no database schema/wallet/AI process changes.
Nineteen open PRs were inspected with complete file pagination. Five share only
the release registry, and two older branches share package.json test commands;
the new test is prepended without removing any current production command.
No open PR overlaps these runtime files. Those older proposals retain strict
fresh-main protection and must integrate this addition before any later merge.
