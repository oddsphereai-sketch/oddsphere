# CBB fixture identity failure isolation — predeclared scope

Starting base: `87bbffd475ddd568935ded9c29c22e63ed25d7e4`.
Owner request: a conflicting team/fixture identity must hold the affected
matchup, not prevent all other validated CBB games from refreshing.

This changes operational admission/publication only. The current contextual
model R16, fitted artifacts, training history, calibration, grade rules,
probabilities, price selection and stakes remain exact. The authoritative
pipeline advances R70→R71; fixture seed R9→R10 and daily runtime R9→R10.
The only writer remains the CBB daily refresh under the shared sport-scoped
`prediction_pipeline` lease. No new scheduler, source request or writer.

Known per-fixture identity conflicts are recorded internally and cannot seed
canonical games or enter unlocked evaluation/publication. Healthy exact-ID
fixtures continue through the original model and writer. Every original
locked member payload retains precedence; a new conflicting provider/result
identity cannot replace it. Database/transport failures and corrupt stored
locked records retain their existing global failure behavior.

Validation must include mixed healthy/conflicting fixtures, all-conflicting
input, shared-team propagation, later automatic recovery, post-seed race
conflicts, immutable writer and reader locks, same-input healthy grade/side/
probability equality, explicit restored/withheld board counts, all focused
CBB tests and `npm run verify:model-change`. There is no grade demotion rule
or new promotion rule: unchanged existing promotion/demotion policy applies
only after the same evidence/identity gates. An identity hold is an operational
exception, never a fabricated model evaluation or regraded historical record.

Keep candidate offline until the required checks pass. Release through a fresh
protected PR; verify exact production release, ordinary leased refresh, board
coverage, cron status, lock sweep and actual member reader after deployment.

## Current-source replay and focused proof

At 16:55 UTC December23, read-only provider/canonical captures contain 128
eligible forward fixtures and the current 75-game member board (published
16:47 UTC). All actual stored identities pass the new seeder: 128 admitted,
zero holds, all 75 current cards remain eligible. No real DB write or model
evaluation was performed in this audit.

A wrong canonical name was injected only into an in-memory copy of team232.
Two future fixtures involve that team (10885147 and10885204): those two are
held, while the other126 fixtures can seed and73 of75 member cards remain
eligible. There is no whole-slate failure. The affected cards are operational
identity holds; healthy original grades/scores are not demoted or recomputed
in this source-admission replay. No source/grade policy is loosened.
The two held original cards contain one Moneyline Lean. Remaining original
Moneyline Leans are4of5, Spread Leans stay3of3, Total Leans stay0of0; there
are no Best Angles in this captured board. This is an explicit operational
availability reduction for the affected identity, not a changed prediction
or a model grade demotion. All healthy original grades remain exact.

The actual publisher's captured43-game integration case separately proves
43→42available+1hold→43after a normal repaired retry, with exact healthy
scores, probabilities, sides, prices and grades; no model promotions/demotions.
It also verifies all-held preservation and an original locked record's
byte-identical writer/reader publication. Seeder tests cover the actual WVU
Tech metadata incident, shared-team holds, post-read identity changes, source
duplicates, D1 identity refusals before official enrichment, and DB outages.
All simulated mutations remain offline. Raw receipts and hashes are retained
privately, with no credentials in the report.

The full release suite also reproduced a pre-existing timezone test failure
on the unchanged production tree: it required exactly four localized game-time
surfaces although the existing compact reader now has five. The test allows
additional localized surfaces and adds real SSR checks of canonical NBA/CBB/
UCL timestamps and zero network requests. No time-display product code changes.
