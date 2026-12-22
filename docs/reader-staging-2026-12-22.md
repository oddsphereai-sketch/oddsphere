# Reader staging candidate — December 22

Starting production base: `3862309f85c5574bd955d7b59c39a40292dd5302`.
Dedicated worktree: `/private/tmp/oddsphere-reader-staging-20261222`.
Branch: `codex/reader-staging-20261222`. No production merge or deployment is authorized.

## Integration

The actual `/lab/daily-edge` page composes the reviewed reader/card presentation within the existing member shell, sport selector, filters, date grouping and published data loaders. The shared sport selector retains its visual treatment; tablet widths scroll rather than shrinking eight buttons until labels overflow. Existing default rendering remains unchanged when the reader rollout is off.

`READER_EXPERIENCE_ENABLED=true` explicitly opts in; `false` explicitly disables. The single named staging branch also opts in only when `VERCEL_ENV=preview`. No production build activates from the branch name alone. On this preview, existing display-only NFL/CFB/EPL/UCL gates allow their published member artifacts to be read. No publication, model, cron or writer gate is enabled by the reader flag.

Market and Model use the exact original published game directly. The first automatically opened game retains its full source before board compaction; later deferred games use the existing authenticated detail APIs. Detail caches include the board and lock identity, and an independently advanced lock returns 409 and refreshes the board. Market never waits for optional provider stats. Stats are authenticated supplements with an explicit field allowlist: they cannot replace the game, market, original records, grade, price, projection or model evidence. Source facts use the shared Next Data Cache (60–900 seconds by source), plus coalesced client reads. NHL roster Maps are serialized as entries in the cache and restored for exact goalie matching.

Kalshi/sportsbook charts use the existing authenticated endpoint and native renderers, with an explicit reader layout height. Original observations, source eligibility, line segmentation and locked cutoff are unchanged. Default charts retain their prior dimensions. Questionable/Doubtful injury badges display Q/D with full accessible labels and wrapping constraints.

The public homepage's inline demo and Dashboard Preview modal share the same reader presentation with explicit illustrative-data disclosure. They do not call member or paid stats APIs. Homepage/header/pricing composition remains the existing product.

`/lab/reader-review?sport=mlb` and `sport=wnba` are staging-only authenticated historical reviews. They use original locked records and real pre-game results; current boards remain offseason-empty. Older WNBA archive assembly is restricted to database SELECT requests; all provider and write requests fail closed. MLB selected-market stored scores take precedence over any newer assembler semantics. Paid MLB/WNBA stats are blocked. This is historical layout/data validation, not certification of a renewed season subscription.

## Evidence and remaining release gates

- Full TypeScript and focused lint passed before final staging validation; rerun after any further edits.
- 817 source/provider views, 817 stats views, 42 sport/category contracts, 21 offseason views, eight default/compact card profiles, native chart layout/default parity and the member wiring/auth/immutable-supplement tests passed.
- SELECT-only live archive checks loaded October 28 MLB and October 31 WNBA original locked games; no paid feed or write was permitted.
- Optimized local build passed. Native beta login and signed-out API 401 were exercised. Initial NFL empty state was a missing local production-mode display flag; enabling the same weekly path restored all 16 Week 16 games, grouped by date. This was not a missing production slate.
- Hosted staging and final optimized responsive/performance matrix are pending at this checkpoint. Do not claim hosted performance from local/dev timings.
- College injuries remain omitted without verified reports; never represent missing feeds as all-clear. Current MLB/WNBA paid coverage must be checked on subscription resumption.
- A real stored World Cup knockout example remains a distinct historical qualification gate. Its current empty board must not inherit club fixtures or club stats.
- Open PR 716 changes the homepage sample fixtures in `DailyEdgeShell.tsx`; this candidate only exports its existing authoritative fixture object. The changed hunks do not overlap; no fixture changes were discarded or copied from the older PR. Recheck latest main and rerun related checks before either merges.
- GitHub connector cannot read branch-protection administration (403). Required current-main/up-to-date protections must be confirmed before a production merge. This branch is for owner click-through, not go-live.

Vercel saved CLI credentials are invalid. Account security setup deferral and new CLI team access were blocked by automatic approval review; neither was changed. Prefer the repository's normal PR Preview integration. Do not broaden access or alter production settings to bypass these gates.
