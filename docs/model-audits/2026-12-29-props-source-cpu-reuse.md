# Exact props source-work reuse

Base42f24af29afba6c0c21abe88d0d94151345cbfc9; isolated
`codex/nba-refresh-cpu-reuse-20261229`. Two old combined NBA refreshes hit the
540-second runtime ceiling; one measured530seconds active CPU and41.55seconds
throttling. A subsequent ordinary run completed in498.420seconds. The current
Daily Edge board and tracking already publish correctly after PR1252/1253; this
follow-up reduces demonstrated repeated work without changing the operating cap.

A saved8,823,260-byte NBA source capsule contains14actors,10,957 historical
quotes and7,640 execution quotes. The untouched and candidate implementations
produce the identical complete1,232,069-byte request, including schema, over
three alternating runs. No source field changes, no AI/token-count/provider call,
no model refit and no production mutation. Private input stays outside Git.
Median local validation269.79ms→38.11ms; full request2498.10ms→1403.21ms.
These are local component timings, NOT a44% claim about the complete production
job, cloud CPU bill or future accuracy. Whole-job runtime must be checked live.

The validator indexes original quote IDs but retains the exact stable equality
predicate, original trace order and duplicate multiplicity. It does not insert
execution rows into that index; duplicate execution-only IDs still fail. All
chronology, identity, source qualification and finite-price checks remain.

Claim compilation lazily obtains the exact same execution selection once per
synchronous call. Subsequent invocations recompute it, including after a source
mutation or cutoff change. No global cache, retained history, source omission,
new timer, storage row or numerical approximation is introduced.

Five full wire hashes frozen from production42f cover ordinary sources, explicit
empty execution, stale quotes at a later cutoff, equal-clock price conflicts and
reversed actor/quote order. Focused controls retain same-ID altered-row refusal,
execution-only duplicates, canonical field-order equality, future-clock refusal
and immutable inputs. Existing cross-sport full-source/claims/admission/locked
reader and writer proofs remain mandatory. All model/calibration/writer releases
and all original locked values remain authoritative; promotion/demotion0/0.

Use two fresh three-reviewer whole-product clear rounds plus full local model,
type, lint, build and hosted mocked-AI realPG checks. Publish only on fresh main
through protected PR; verify actual Ready code, source/writer coverage, normal
completion and the original lock fingerprint. Failed or inconclusive performance
results remain offline; do not raise budgets, weaken guards or remove plays.

## Computation identifiers and documentation scope

`props_packet_validation_2026_12_29_r1_indexed_quote_identity` and
`props_reader_claim_computation_2026_12_29_r1_request_scoped_quotes` identify
these pure computation paths. No model, calibration, writer or input-wire
release changes. Complete request bytes and numerical behavior are identical.
The shared model registry therefore requires no model-release update for this
performance-only refactor; these computation identifiers are recorded here,
without overlapping another chat's active registry work. Its files are untouched.
