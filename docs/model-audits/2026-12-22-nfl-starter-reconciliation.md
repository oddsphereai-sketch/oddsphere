# Starter reconciliation: same-input staging proof

Owner-directed source correctness repair, not an accuracy experiment. No design/CSS, projection law, coefficients, grade thresholds, stake, scheduler, paid-review policy or independent writer changes. Runtime family and scope are declared in the [predeclaration](2026-12-22-nfl-starter-reconciliation-predeclaration.md) and current-model-releases registry. Production remains unchanged.

## Source semantics

The previous starter kernel treated any dated non-"Status unavailable" row as a game designation. DNP normalized to empty severity, so a newer practice record overrode roster Doubtful. The report merger could likewise replace earlier game eligibility with practice workload; Full practice also generated a clearance receipt. The repair explicitly separates these dimensions. DNP/Limited/Full alone neither excludes a healthy player nor clears Out/Doubtful. Explicit newer Questionable/Available/Active and exact-player clearances preserve the existing genuine-return path. A later practice observation retains the prior game designation's original clock and stores practice context separately.

NFL props shares the same resolver for fresh unlocked direct/forward contexts, stamped input-contractr9. Stored T60 and any stored locked decision retain literal starter pointers. There is no player-name override. All release IDs now come from one lightweight authoritative bundle; the model-free review page cannot import the writer/provider graph into a page request. Current R77/R84/R68/R70 snapshots and all earlier supported lock contracts retain explicit predecessor read authority.

## Canonical writer rehearsal

Both runs used the existing `runNflForwardEvidenceWriter` with `apply:false`, the same exact as-of instant `2026-12-22T17:35:23.597Z`,59 identical recorded GET responses, and a transport guard rejecting every non-GET/HEAD operation. The audit-only force flag bypasses only the scheduling wait for replay; it is rejected on any authoritative apply:true call. The original baseline had only this audit scheduling hook; the old personnel logic was unchanged, and that audit worktree was restored clean after replay. No requests were repeated to obtain favorable inputs. Neither run published a snapshot, inserted evidence, tracked a record, executed a paid review, or wrote production data.

| Measure | Original | Candidate |
| --- | ---: | ---: |
| Games / core predictions |16 /48|16 /48|
| Best Angle |4|5|
| Lean |21|20|
| Watchlist |9|9|
| No Play |14|14|
| Held games |0|0|
| Actionable predictions |25|25|
| Database mutations |0|0|

Actionable promotions0, demotions0, net0. One within-actionable tier promotion Lean→Best Angle and one spread-side change occur on HOU–PHI. All45 other market predictions retain their picks, probabilities and grades. The unchanged genuine-clearance path is separately tested as the paired eligibility promotion rule; no new numerical demotion policy is introduced.

HOU–PHI changes from Milton Projected to **Tanner McKee · Projected**, through exact roster ID279805 and the normal depth resolver. The existing outcome-base authority selects `player_aware_availability_regime`; its provider receipt is `2026-12-22T16:15:00.650Z`. Final canonical projected score changes **HOU21.8–PHI17.3 → HOU24.1–PHI14.1**. Moneyline stays HOU/No Play; Over36.5 stays Lean; spread changes PHI+7/Lean → HOU−7/Best Angle. These are replay results at the captured prices, not claims about future prices, model accuracy or a manually chosen score. Existing source-coverage diagnostics remain explicit: partial named-price history and source-qualified split coverage; neither is silently erased.

The exact canonical candidate fixture is compressed in `lib/services/football/fixtures/nfl-starter-reconciliation-review.json`, SHA256 `c359c7c4253fbeceb3a98f8147f2418434a5dbb412adcd4c64439407ed5b94e9`. The review helper validates its hash, release IDs, source clock, shadow/no-write receipt and all-open/no-locked scope. `/lab/reader-review?sport=nfl` uses the existing member shell, cards, dated groups, reader, stats and native charts. Its single review notice labels it a captured canonical rehearsal. It does not impersonate a continuously refreshed production board. Production access is denied even with the review flag; the ordinary current board keeps its authoritative published snapshot.

## Other sports/models audit

- CFB: source designation parser recognizes game Out/Doubtful/Questionable/Available; DNP/Limited/Full are not converted into clearance. Existing official conference, public injury-news, and FCS injury-continuity tests pass. No rule/model change.
- NBA/CBB: official NBA eligibility enums and roster availability do not reuse the NFL practice-to-designation arbitration. Official exact-date/exact-match injury tests pass; optional CBB injury panels remain absent without verified reports. Existing NBA Doubtful→Questionable model bucket is an intentional separate sport policy, not changed here.
- NHL: published expected/confirmed goalie identity stays separate from injury reports and roster/season metrics; no practice report is used as goalie confirmation. Exact-match NHL availability and reader/source tests pass. No shared NFL-clearance logic found.
- Soccer EPL/UCL: competition/player-scoped availability and source context do not use NFL practice arbitration. Existing immutable member snapshot/source/render tests remain applicable; no model/reader behavior changed.
- MLB/WNBA: registry checked first against MLB r92/market-inputv5 and WNBA v1.8/distributionv8 exports. Probable pitcher/source selection and injury enums do not use the NFL practice arbitration. Stored archive views retain original locks and21 category renders pass with zero network calls; paused paid feeds stay disabled. This is not a claim of live offseason provider coverage.

The earlier same-day stats coverage audit remains213 successful game receipts over seven active profiles, with2026 season scopes and817 source-to-render views. The cross-sport work checks this specific precedence defect, not every possible player fact or every provider update.

## Verification and release boundary

Focused tests cover unavailable starter/backup, healthy DNP, original status clocks plus separate workload facts, actual newer/older designation, exact-player and foreign-team clearance, full-practice refusal, props shared-before-lock versus literal locked context, source immutability, canonical forecast updates, and production denial of the captured review. Existing writer/tracking/compact-reader locked-precedence tests pass, including explicit byte-exact latest production predecessor reads. The mandatory model-change suite passes (optional Market Brain PostgreSQL proof is skipped because its separate test URL is not configured; this feature remains off and is not part of this repair). The staged reader's previous dated-slate behavior required one stale source-text assertion update; no behavior was changed for that test.

No production merge/opt-in, cron trigger or paid source replay is authorized by these proofs. Before future production release, resolve main and open-PR overlaps again, rerun affected gates, require protected up-to-date PR checks, then verify live model/collector/writer IDs, canonical starter/forecast coherence, lease/cron health and unchanged locks after scheduled refresh/lock. The UI rollout flag does not gate NFL computation: this combined staging candidate must receive explicit model-release approval too.
