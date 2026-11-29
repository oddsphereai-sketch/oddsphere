# CBB original confidence-receipt reader repair

Base813df7eeb301514a2d5d1131100b0c204f3e1ee2; dedicated production branch
codex/cbb-original-risk-reader-20261129. This is a stored-evidence validation
repair found during the four-sport accuracy work, not a forecast-accuracy claim.

Two intact R8 originals fail the old exact floating-point comparison: Baylor–
Alabama Nov24 (10883760) and Bethune-Cookman–San Francisco Nov28 (10883917).
Their original source identity/hash, final score, probabilities, quote and grade
pass. Only recomputed transcendental expected downside differs:1.12757e−17
and2.79050e−104; the first propagates1.38778e−17 into assessed net probability.
Both price proofs and all qualification/support booleans remain identical.

After original codec hashes, identity and release/manifest binding, the reader
can compare the three derived downside/net scalars within64 machine epsilons
relative to their magnitude. No absolute floor, so zero cannot become nonzero.
Every other field/key/boolean/price/probability remains exact. Default future
writers retain strict equality. The mapper returns the original stored values,
never the newly computed value; no envelope or locked record is re-encoded.
Material differences and corrupted identities/hashes still fail.

The original520 readable source payloads remain exactly identical. Both refused
originals now read, for522/522 total. This includes440 full member-hash checks
and82 compact original-envelope checks, reported distinctly; a compact capture
does not establish a full member-body checksum. Forecast, probability, grade,
price, stake and recommendation changes are zero. No compensating promotion,
forced play, source request, model refit, writer, schedule or lease change.

The new explicit validation identifier is
cbb_stored_receipt_validation_2026_11_29_r2_transcendental_roundtrip.
Authenticated readiness R3 exposes only this recognized ID, the original pinned
model/asset and deployment commit; it still performs no game evaluation. Unknown
IDs fail closed. Model/calibration R8, decisionR16/gradeR15, publisherR60 and
trackingR43 remain exact. This is not a legacy numerical migration.

Pass: both real discrepancy controls, strict-writer rejection under simulated
cross-runtime Math.exp rounding, original source/output immutability and corrupt
field/key/boolean/price/source controls; full contextual lock integration;
authenticated readiness authorization/redaction/allowlist/no-prediction tests;
full TypeScript, focused lint and complete npm run verify:model-change.
Optional local PostgreSQL proof remains skipped because its URL is unset.
The local default Turbopack build rejects the external node_modules symlink;
the documented Next16 webpack production build passes without a config change.
Hosted default build/checks remain required, followed by protected fresh-main
merge, actual Ready/R3/R2 identity, unchanged asset/DB binding and ordinary
writer/source coherence. This document does not claim deployment before proof.

Before release, authenticated production readiness reports HTTP200/ready true,
commit813df7ee, original asset75a40f30…, readinessR2 and no validation ID. The
post-release proof must show the new commit, readinessR3 and validationR2 with
the same R8 model/calibration, asset and database-origin hash. All raw evidence
and source/parity logs remain private under the November29 accuracy archive.
