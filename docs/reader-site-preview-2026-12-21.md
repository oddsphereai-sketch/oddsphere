# Private reader preview within the existing member site

Status: local review only; no reader cutover, publication, model change or locked-record correction.

Starting base: `420b8d28a6498438dda39ff800538b3c9660c4c9`.
Worktree: `/private/tmp/oddsphere-reader-site-preview-20261221`.
Branch: `codex/reader-site-preview-20261221`.
Local route: `/dev/reader-design-review/site` (port 8791).
The earlier review root redirects here in development. Both routes remain 404 in production.

The prior preview recreated the slate and cards and failed to register its member shell, displaying the public homepage header alongside the member header. That preview did not meet the owner’s reader-only scope. The corrected page reuses `ActualDailyEdgePreview`, the renderer used by the candidate member page, and `LabAppNav`, the same header used by `app/lab/layout.tsx`. No header markup, card markup, score display, collapsed-reader placement, market strip or mobile-sheet controls were redesigned.

A development-only optional reader-body renderer replaces only the evidence body on desktop and within the existing mobile portal. Production ignores the override. The default rendering path remains unchanged. Private captured sport activity prevents misleading active labels; background live availability/activity fetches are skipped for this local body review. Sport and competition destinations stay inside the private route.

Full local board captures supply 263 original games, including 35 locked DTOs. The adapter gives the original board DTO precedence over older review examples; chart, injury and stats supplements cannot replace its projections, prices, picks or grades. Empty current MLB and WNBA boards remain empty. An archived MLB score discrepancy is not a diagnosed model defect and is separate from this layout work. No original payload or writer was changed.

The existing preview-scoped tablet wrapper lets native member navigation wrap without overflowing. Native sport controls retain their natural width within their existing horizontal scroller at tablet/panel widths; no production selector stylesheet was changed.

Validation: site adapter/immutability checks across all 263 games; 188 production functions compared unchanged against the recorded base; previous 42 sport/category render checks; 234 existing Daily Edge experience checks; college reader-loading checks; ESLint and TypeScript. Browser inspection verifies one member header, no Log In/Start Free Trial links, reader before the board, real NFL stats/injuries, separate two-outcome odds and one spread-line tracker, mobile close/focus/scroll restoration, and no page overflow at 320, 390 and 768px. This does not approve populated MLB/WNBA offseason readers or fill missing per-sport recent-game history. Further owner review and data coverage work remain before rollout.

Integration gate after local commit: current remote main remains the recorded base, but `verify-integration-safety.mjs` correctly refused publication because `codex/reader-paired-price-shadow-20261221-r1` has uncommitted changes to the shared `ActualDailyEdgePreview.tsx`. This task has not inspected, overwritten, staged or published that task’s work. The private preview can be reviewed independently; any future PR must reconcile the overlap on fresh main and rerun affected checks. A clean local preview is not rollout approval.

## Market-flow refinement after owner review

The owner clarified that reader opening/closing behavior must stay as it currently works on the site. No opening defaults, game-click behavior, market-selection behavior, mobile portal controls, header markup or slate cards changed in this pass.

The reader body now uses a compact decision summary, one bounded odds-movement group with both outcomes, a separate centered three-stage game-line sequence, balanced side-by-side split cards, and one comparison history below. Current values and verified price movement have restrained color. Different point lines are labeled rather than interpreted as a same-line price change. Full price history still exposes both sides and all recorded timestamps.

Missing graphs were partly a preview wiring error: full slates had been connected to only a few example chart captures. `capture-reader-chart-sources.mjs` now captures the existing stored display/pre-lock feeds for the seven populated sport profiles using a GET/HEAD-only client. The private adapter uses existing contract/identity and frozen-receipt selectors; it cannot refresh a provider or write any production record. Original board DTOs, model probabilities, grades, prices and projections retain precedence. Locked games without an eligible pre-lock receipt cannot borrow current exchange history. All plotted points respect the captured/locked cutoff. The SF–LAC spread example now shows its actual recorded Kalshi LAC +10 contract alongside its sportsbook LAC +9.5 selection, explicitly labeled as different thresholds; the single matching sportsbook quote remains a point.

Full-history and last-24h controls use actual recorded observations. The last-24h range ends at the final recorded observation, avoiding an empty range days after a historic series ended. Hover/tap/keyboard inspection exposes source timestamps and quotes. Kalshi volume is explicitly discarded from price tuples. Missing history has a compact truthful state, without an empty oversized graph or inert range controls.

The original NFL example's small team subset had also been applied to full-slate readers. The private page now attaches the complete already-stored NFL current-season context (208 games and 416 team box scores, updated December 15 through Week 14), with the existing team identity helper for LA/LAR and WAS/WSH joins. It does not alter stored source values, original locks or model inputs. SF–LAC now displays five completed team games per side, actual QB appearance denominators, and the original offense/defense metrics. Stats presentation remains the approved layout.

Validation: the existing 42 sport/category render checks and 263-game/35-lock adapter checks pass; 188 production functions remain byte-identical to the starting base. New market-flow checks cover the actual SF–LAC receipt, nearby-contract labeling, absence of live-feed fallback for locks, full NFL stats/aliases, source immutability, timestamp ceilings, sparse/empty states, historical ranges and Kalshi volume isolation. ESLint and TypeScript pass. Browser checks cover desktop 1280px, phone 390px and narrow phone 320px; the 320px spread steps are equal 90px widths with no page or dialog overflow. The real paired price-history table contains 27 observations; chart range and keyboard inspection work. The mobile decision summary is approximately 196px high, reduced from roughly 275px. The owner's active browser selection was left intact; QA used a separate temporary tab.

Publication remains out of scope. The previously recorded overlapping reader task still requires reconciliation before any future integration or PR.
