# Pending-cohort preparation priority — December18,2026

## Problem and intended behavior

R57's first ordinary scheduled cycle19:51–19:58 adopted scheduleR6 but made no
new paid claim. Six earlier EARLY jobs were already complete; six later EARLY
jobs and twelve FINAL jobs remained pending. Saved console diagnostics report
preparation/count/completion-window deferrals. No rate, credit, output or vendor
cause is established. Exact actual per-game first-pass latency is unavailable;
the source map retains the last callback, not a complete timing trace.

The existing runtime finishes every earlier source-only cohort before starting
later counts. R7 groups a source-only prefix with the next cohort whose original
pending slot is due, or can become due during the bounded invocation. Its due
source prepares first, counts start only after its own awaited source ACK, and
all prefix/same-cohort source handoffs finish before any paid claim. Earlier
pending near-future slots retain their cohort priority. If an unexpected clock
advance makes a deferred earlier slot due, the later paid wave refuses and its
queued/active counts drain. Count deadlines use eligible pending-slot locks,
not irrelevant closed source-only locks. Original chronological source order
within each non-prioritized group survives.

## Controls and limits

The actual-runtime urgent cohort test runs twelve synthetic NFL games and24
logical paired slots with virtual clocks, synthetic SQL, actual admission/reader/
request/law code and all HTTP mocked. Invocation1 genuinely completes six early
reviews. Invocation2 adds32-second earlier source handoffs and40-second counts.
Restoring only the old pure cohort grouping yields0 new completions. R7 yields6,
with all earlier/same healthy ACKs before every claim, exact counted generation
bodies, unchanged completed jobs/first lock and pending finals, no extra reviews,
and no orphaned counts. An unexpected earlier final boundary yields0 later claims
and retains pending slots. Existing urgent final/closed-source fault/withdrawal,
13-game mass/boundary, same-lock delay/rescue, owned-source mutation, overflow
and orphan controls continue to exercise the shared runtime.

No prompt, input facts, player/market inventory, numerical acceptance, bins,
model/output cap, deadline, pool capacity, slot, budget or lease changes. No
prediction demotion/promotion rule: same accepted inputs have identical outcomes;
prospective coverage can increase because untouched due jobs get preparation
sooner. Every historical failure/expiry/accepted review and first lock is exact.
There is no ordinary NFL/MLB day-of generation proof today; synthetic NFL is not
live success. High abstention and genuinely changed medical authority remain
separate. Actual normal completion/member/source/refresh/lock/tracking evidence
is mandatory after protected production, without buying a proof.
