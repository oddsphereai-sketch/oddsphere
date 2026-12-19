# Exact counted request ownership — December18,2026

R13 corrects the independent round22 cache-binding finding in unshipped R12.
Replacing a packet or recursively reordering keys in the SAME packet can retain
its canonical digest while changing actual cold model-request bytes. Exact count
reuse requires stronger evidence than canonical source equality.

The module-private weak registry retains the original part key, exact original
packet identity, and SHA256(JSON.stringify(packet)) computed at successful count
and final part registration. Both identity and byte hash are checked before claim;
preparation lookups use that same byte hash. Every successful counted wire was
already privately frozen. No caller can register a cached wire, borrow another
part/model count, replace its source, or reorder it in place without refusal.
No original accepted digest/law/wire/actor parser is changed or reinterpreted.
Weak keys and the existing bounded partition algorithm preserve lifecycle bounds.

Three new mutation modes (byte-identical replacement, reordered replacement,
in-place reorder) retain original canonical hashes, then verify rejection before
any store.claim and unchanged pending state. In-place reorder also retains exact
packet object identity and demonstrably changes cold request bytes. Original
four-part old2paid+2unsent failure versus new pending-only ordinary4part recovery,
models/tiers/phase bodies, actor/market coverage and numerical guards remain.
The integrated future-source priority awaits every source in the same sport lease,
keeps near-lock/due/same-game fences and original preclaim earlier-slot priority.
All original timing thresholds and budgets remain; the extra10s claim buffer was
rejected by healthy-coverage controls. Historical failures are not replayed.

Require two NEW consecutive fresh triple whole-product CLEAR rounds on unchanged
candidate plus mandatory focused/model/type/affected-lint/webpack and hosted real
PostgreSQL proofs with allAIHTTPmocked, fresh latest-main/no-overlap/strict-up-to-date/
no-bypass/exactremoteTREE/expected-head protected merge and actual productionReady.
Ordinary live writer/review/source/member/public/retention/firstlock/internaltracking
proof follows deployment. Controlled virtual timing/local CPU is not exact Vercel
latency, full collector completeness, predictive accuracy or future success proof.
