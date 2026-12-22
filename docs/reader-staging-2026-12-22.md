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

The initial saved Vercel CLI credential was invalid. The owner subsequently authorized the normal CLI device login; access is now working. The account security setup prompt was not dismissed. The repository’s normal PR Preview integration handles deployment; no production security setting was changed.

## Follow-up checks

The optimized current-slate HTTP audit returned all seven populated sport/competition profiles with Market already in the first HTML response: NFL16, CFB16, NBA47, CBB95, NHL11, EPL10, UCL18 (December22 sample). MLB/WNBA and World Cup correctly had empty current boards. Initial local page responses were 0.38–2.03s; optional stats were 0.61–4.36s independently. These are local optimized-build measurements, not hosted/mobile-network promises.

That audit exposed an oversized NFL shared-cache attempt (7.8MB full player-props state). The reader now projects only game/team/passing facts before caching: 490,136 bytes on the captured season, retaining all491 passing samples. Stored Stats can render while enrichment refreshes; provider loading/failure no longer replaces existing stats with an empty loading view. The new category strip also shows the original grade labels in production, as reviewed locally.

The inherited member header overflowed at tablet widths because its desktop one-line arrangement began at640px. Its existing brand, navigation and status controls now use their existing wrapped arrangement until1280px; no new header or navigation behavior was introduced. Injury text was confirmed within its cards at669px, including multiword statuses.

The World Cup final archive is now included at `/lab/reader-review?sport=soccer`. SELECT-only inspection found the July19 ARG–ESP original four-market lock. The older native assembler displayed Total as No Play and BTTS as Watchlist while the original records say Watchlist and Market-Aligned. No stored row was corrected or rewritten. This staging-only adapter renders the original per-market records literally, with original probabilities/prices, all four categories (including Double Chance), seven pre-lock tournament results per side, original raw evidence, and explicit regulation/advancement distinction. Twelve panel checks prove exact legacy grade precedence and immutability. The current World Cup board remains empty and cannot inherit club stats.

Draft PR1233 triggered the normal Vercel Git preview successfully. The existing Ball Don't Lie key was added, with explicit owner approval, as a Secret for only `codex/reader-staging-20261222` Preview deployments. Production and all other branch environments remain unchanged. Hosted member checks currently require access through the existing preview login; neither cached local nor cached production beta passwords matched the older Preview setting. A staging-only login alignment request is pending; no beta credential was changed without approval.


## Final optimized local UI checkpoint

216 browser panel checks passed at1280px desktop,669px tablet,390px phone and320px narrow phone, including all seven populated profiles, three original archives and all soccer Double Chance sections. No page or injury-card horizontal overflow was observed. The homepage demo passed all three categories across Market/Stats/Model at1280px and390px; its modal opens/closes normally. The saved local evidence is `reader-final-responsive-checks.json`, `reader-final-homepage-checks.json`, `reader-final-desktop.jpg` and `reader-final-injuries-phone.jpg` in this chat's visualization directory. These are browser viewport checks, not physical-device or throttled-network certification.

The final local HTTP rerun returned all seven populated slates with Market already in HTML, optional stats200 and signed-out401. Optional first Stats reads took0.49–2.90s; repeat reads8ms–1.07s depending on the source. No oversized-cache warning recurred. The desktop header's selected grade uses the same original published DTO as the prediction strip/body, preserving locked precedence throughout the whole reader.

Both hosted required checks (Integration safety and Prediction market display proof) and Vercel Preview succeeded for fcb3d43e48a837e2cd50dc407e3a12c90d5280f0. Main remained3862309f85c5574bd955d7b59c39a40292dd5302. The branch remains a draft and unmerged. Final hosted member navigation/stat/chart latency checks still require the preview login; no production release is approved.


## Focused market polish and team split branding

The odds tracker now separates each outcome’s identity, three aligned price cells, quoted threshold and timestamps. Both outcomes remain visible; the single game spread/total sequence remains separate. Missing source observations no longer create an empty three-number line tracker or dead Full price history control. Original quotes, their source boundaries and movement calculations are unchanged.

Both public and sportsbook split cards share one presentation-only team-color resolver. Supplied valid team branding wins, followed by sport-scoped registries; college basketball and EPL use a checked-in public ESPN identity/color catalog (363 college teams with published colors,20 EPL clubs). No new runtime/provider requests are added. College abbreviations alone never establish identity; exact verified crest IDs or unique full names are required. Football can reuse the same institution’s verified branding when its existing football registry lacks an entry. Existing pro, UCL and World Cup tables remain sport-scoped. Over/Under, first-inning runs, BTTS and Draw use distinct outcome colors, not team colors. Names/percentages stay high contrast, with matching legend swatches and visible segment dividers for dark or similar colors.

Captured populated boards resolved all NFL,CFB,NBA,NHL,EPL and UCL team colors. Three college identities intentionally remain neutral: New Orleans (renamed catalog identity not independently reconciled), Le Moyne (catalog does not publish a color), and St. Thomas-Minnesota (no exact verified crest/name match). Missing branding never changes or invents percentages. A frozen-payload rendering test proves original split evidence remains unchanged, including reversed provider order, zero/partial values and both source cards. MLB/WNBA remain offseason-empty; their existing complete sport branding registries and aliases are covered without paid requests.

Focused follow-up validation passed: team/league identity and immutable split tests,42 reader contracts,817 provider-render views, full TypeScript, focused lint and an optimized staging-flag webpack build. Eighteen additional rendered split/category checks covered the member reader at1280/669px plus its native mobile dialog at390/320px, and the homepage demo at1280/390px. No page or split-card horizontal overflow was observed. These focused checks supplement the earlier216-panel review; hosted member authentication and real-network latency certification remain outstanding.
