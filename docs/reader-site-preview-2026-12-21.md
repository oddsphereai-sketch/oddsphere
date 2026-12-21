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
