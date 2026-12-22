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
- This early checkpoint predates the authenticated hosted review documented below. Local/dev timings do not certify hosted performance.
- College injuries remain omitted without verified reports; never represent missing feeds as all-clear. Current MLB/WNBA paid coverage must be checked on subscription resumption.
- A real stored World Cup knockout example remains a distinct historical qualification gate. Its current empty board must not inherit club fixtures or club stats.
- Final open-PR reconciliation checked all 19 other open PRs, including both file-list pages for PR1138: no changed-file intersection with this candidate. The earlier PR716 concern is resolved because this candidate no longer changes `DailyEdgeShell.tsx`. Recheck if another PR merges or the candidate changes.
- Main protections were confirmed in the signed-in GitHub settings UI after the connector returned403: a pull request and the GitHub Actions `current-main-ancestor` check are required, branches must be up to date, and administrator bypass is disabled. Existing settings were inspected without modification. This branch remains for owner click-through, not go-live.

The initial saved Vercel CLI credential was invalid. The owner subsequently authorized the normal CLI device login; access is now working. The account security setup prompt was not dismissed. The repository’s normal PR Preview integration handles deployment; no production security setting was changed.

## Follow-up checks

The optimized current-slate HTTP audit returned all seven populated sport/competition profiles with Market already in the first HTML response: NFL16, CFB16, NBA47, CBB95, NHL11, EPL10, UCL18 (December22 sample). MLB/WNBA and World Cup correctly had empty current boards. Initial local page responses were 0.38–2.03s; optional stats were 0.61–4.36s independently. These are local optimized-build measurements, not hosted/mobile-network promises.

That audit exposed an oversized NFL shared-cache attempt (7.8MB full player-props state). The reader now projects only game/team/passing facts before caching: 490,136 bytes on the captured season, retaining all491 passing samples. Stored Stats can render while enrichment refreshes; provider loading/failure no longer replaces existing stats with an empty loading view. The new category strip also shows the original grade labels in production, as reviewed locally.

The inherited member header overflowed at tablet widths because its desktop one-line arrangement began at640px. Its existing brand, navigation and status controls now use their existing wrapped arrangement until1280px; no new header or navigation behavior was introduced. Injury text was confirmed within its cards at669px, including multiword statuses.

The World Cup final archive is now included at `/lab/reader-review?sport=soccer`. SELECT-only inspection found the July19 ARG–ESP original four-market lock. The older native assembler displayed Total as No Play and BTTS as Watchlist while the original records say Watchlist and Market-Aligned. No stored row was corrected or rewritten. This staging-only adapter renders the original per-market records literally, with original probabilities/prices, all four categories (including Double Chance), seven pre-lock tournament results per side, original raw evidence, and explicit regulation/advancement distinction. Twelve panel checks prove exact legacy grade precedence and immutability. The current World Cup board remains empty and cannot inherit club stats.

Draft PR1233 triggered the normal Vercel Git preview successfully. The existing Ball Don't Lie key was added, with explicit owner approval, as a Secret for only `codex/reader-staging-20261222` Preview deployments. Production and all other branch environments remain unchanged. Hosted member checks initially needed login alignment because cached passwords did not match the old Preview setting. The owner subsequently approved staging-only login alignment. The existing local preview password is now stored as a Secret only for this branch’s Preview environment; normal hosted sign-in succeeds. Production credentials were not changed.


## Final optimized local UI checkpoint

216 browser panel checks passed at1280px desktop,669px tablet,390px phone and320px narrow phone, including all seven populated profiles, three original archives and all soccer Double Chance sections. No page or injury-card horizontal overflow was observed. The homepage demo passed all three categories across Market/Stats/Model at1280px and390px; its modal opens/closes normally. The saved local evidence is `reader-final-responsive-checks.json`, `reader-final-homepage-checks.json`, `reader-final-desktop.jpg` and `reader-final-injuries-phone.jpg` in this chat's visualization directory. These are browser viewport checks, not physical-device or throttled-network certification.

The final local HTTP rerun returned all seven populated slates with Market already in HTML, optional stats200 and signed-out401. Optional first Stats reads took0.49–2.90s; repeat reads8ms–1.07s depending on the source. No oversized-cache warning recurred. The desktop header's selected grade uses the same original published DTO as the prediction strip/body, preserving locked precedence throughout the whole reader.

Both hosted required checks (Integration safety and Prediction market display proof) and Vercel Preview succeeded for fcb3d43e48a837e2cd50dc407e3a12c90d5280f0. Main remained3862309f85c5574bd955d7b59c39a40292dd5302. The branch remains a draft and unmerged. The subsequent hosted checkpoint below supersedes the earlier login blocker. No production release is approved.


## Focused market polish and team split branding

The odds tracker now separates each outcome’s identity, three aligned price cells, quoted threshold and timestamps. Both outcomes remain visible; the single game spread/total sequence remains separate. Missing source observations no longer create an empty three-number line tracker or dead Full price history control. Original quotes, their source boundaries and movement calculations are unchanged.

Both public and sportsbook split cards share one presentation-only team-color resolver. Supplied valid team branding wins, followed by sport-scoped registries; college basketball and EPL use a checked-in public ESPN identity/color catalog (363 college teams with published colors,20 EPL clubs). No new runtime/provider requests are added. College abbreviations alone never establish identity; exact verified crest IDs or unique full names are required. Football can reuse the same institution’s verified branding when its existing football registry lacks an entry. Existing pro, UCL and World Cup tables remain sport-scoped. Over/Under, first-inning runs, BTTS and Draw use distinct outcome colors, not team colors. Names/percentages stay high contrast, with matching legend swatches and visible segment dividers for dark or similar colors.

Captured populated boards resolved all NFL,CFB,NBA,NHL,EPL and UCL team colors. Three college identities intentionally remain neutral: New Orleans (renamed catalog identity not independently reconciled), Le Moyne (catalog does not publish a color), and St. Thomas-Minnesota (no exact verified crest/name match). Missing branding never changes or invents percentages. A frozen-payload rendering test proves original split evidence remains unchanged, including reversed provider order, zero/partial values and both source cards. MLB/WNBA remain offseason-empty; their existing complete sport branding registries and aliases are covered without paid requests.

Focused follow-up validation passed: team/league identity and immutable split tests,42 reader contracts,817 provider-render views, full TypeScript, focused lint and an optimized staging-flag webpack build. Eighteen additional rendered split/category checks covered the member reader at1280/669px plus its native mobile dialog at390/320px, and the homepage demo at1280/390px. No page or split-card horizontal overflow was observed. These focused checks supplement the earlier216-panel review; Hosted sign-in and workstation latency measurements are documented below; physical-device and throttled-network tests remain outside this checkpoint.


## Authenticated hosted checkpoint and final reader refinements

The owner explicitly approved staging-only login alignment. Vercel’s branch-specific `LAB_BETA_PASSWORD` Secret applies only to `codex/reader-staging-20261222` Preview deployments; the general Preview and Production settings are untouched. Redeployment `oddsphere-177wdg596-oddsphereai-sketchs-projects.vercel.app` is Preview and retains the branch alias. Both the normal browser form and the normal POST login flow succeeded. Signed-out reader-stats requests still return401. No session or credential value is recorded in this report.

Authenticated hosted HTTP reads returned all seven populated profiles with Market already in the HTML: NFL16,CFB16,NBA47,CBB95,NHL11,EPL10,UCL18. MLB/WNBA and World Cup current boards remained empty. All seven Stats reads returned200; first reads0.50–1.50s and warm reads0.39–0.59s. All21 selected-category chart requests returned200 in0.53–1.91s. NFL/CFB/NBA/CBB/NHL/EPL had recorded Kalshi and sportsbook series. UCL had stored sportsbook observations but no current eligible Kalshi feed, and its reader rendered a sportsbook-only chart with the native availability message. The three authenticated archive reviews returned200. These are measured hosted requests from this workstation, not physical-device or mobile-network guarantees.

Before the final cosmetic refinements,198 hosted browser panels passed: all seven current profiles and three original archives × three categories × Market/Stats/Model × desktop1355px/phone390px, plus soccer Double Chance sections. No page, injury or comparison-row horizontal overflow or stats-refresh error was observed. Native mobile readers opened automatically. A second-game NFL click exposed the Market panel in511ms.

The requested final styling uses one display-only metric-direction allowlist: efficient offense and scoring margin favor higher values; points/yardage allowed, turnovers, defensive rating, ERA/WHIP and goalie goals-against favor lower values; save percentage and goals saved above expected favor higher values. Unsupported labels, mismatched units, absent values, ties, pace/rest, sample sizes, cumulative workloads and betting-outcome frequencies remain neutral. Fraction comparisons use their actual denominators. A small check identifies the favorable metric independently of color; original values are not reformatted or rewritten. The shared treatment covers paired tables, recent scoring/allowance, lead-passer rates and goalie metrics. The narrow320px NBA scoring averages receive a small font adjustment so the indicator does not overflow.

The new reader’s Selected Edge heading shows the existing compact28px team marks beside both names. Existing CBB/UCL identity layouts and the mobile header retain their spacing. Verified source logos win; exact known college/club identities can supply missing marks. Unknown identities keep a monogram. Header image state resets when team/source identity changes, so one failed logo cannot suppress a later team’s valid mark. Legacy reader/card rendering remains unchanged with the new presentation off.

Final refinement validation: focused metric-direction and nine-sport header-logo tests,817 provider-render views,42 category contracts,21 offseason views,12 World Cup panels, unchanged default card markup, authenticated/immutable member supplements, native chart parity, full TypeScript, focused lint and the optimized staging build passed. Local320px checks covered NBA scoring averages, football passing, NHL goalies and both offseason archives with no comparative-value or recent-card overflow. The final deployed cosmetic pass and owner click-through status are maintained in draft PR1233 so deployment-only checks do not require another source change.


## Final pre-merge checkpoint

The production base is still `3862309f85c5574bd955d7b59c39a40292dd5302`. The deployed application revision `cad6c5d61344b32d8ee4f50195979c33dae0c3aa` passed the hosted final refinement review:72 Stats/header cases across desktop1355px, tablet669px, phone390px and narrow phone320px, plus18 homepage category/tab cases. No checked page, injury, comparative-value or recent-card overflow occurred. All inspected team-header pairs loaded both logos. A second-game NBA narrow-phone selection exposed Market in178ms. Saved evidence is `reader-hosted-final-checks.json` in this chat's visualization directory. The earlier198-panel/source/latency checkpoint remains applicable; these are browser viewport/workstation measurements, not a physical-device/network guarantee.

The final regression pass found five stale source-text assertions expecting the pre-approved opt-in composition. Those assertions now explicitly verify the retained default and new opt-in paths. All234 native experience checks pass. The site contract proves263 exact original game payloads, including35 locked games, and182 unchanged production functions. A new in-memory comparison compiles the actual production-base identity components and current components without replacing checkout files:27 default rendered HTML comparisons across nine sport/competition profiles match exactly, explicit opt-outs match, the opt-in headers contain both marks, and original DTOs remain unchanged with zero network requests. Homepage parity, date grouping/weekly slates, card parity, member wiring, native charts,42 category contracts,817 source/provider views,21 offseason views,12 original World Cup panels, stat direction and header-logo checks all pass. Full TypeScript and focused lint pass. This checkpoint commit changes only tests and this record; application/runtime files remain identical to the reviewed cad6c5d application tree.

Production data-key name checks confirmed existing Ball Don't Lie, Playbook and Supabase configuration without reading or recording secret values. No authentication or production setting was changed. `READER_EXPERIENCE_ENABLED` is absent in Production, so merging alone will retain the legacy presentation. The staging-only opt-in and existing production member-access configuration are separate concerns.

Remaining sequence after the owner's final staging approval:

1. Resolve remote main again; reconcile changes/overlaps, rerun affected tests and clean integration safety, and confirm the required checks and remote candidate tree.
2. Explicitly opt Production into the reader using `READER_EXPERIENCE_ENABLED=true` only with owner authorization. The setting must be present for the production build because the public homepage is built statically.
3. Merge through the protected PR and verify the deployed commit, public homepage/demo, signed-in weekly/current slates, all category/tab contracts, available native chart sources, mobile/desktop layouts and loading. Do not call a preview deployment production verification.
4. If needed, disable the presentation flag and redeploy to restore the preserved legacy presentation; do not rewrite stored projections, locks or model data.

PR1233 remains draft and unmerged. No production activation, merge or deployment is authorized at this checkpoint. UCL Kalshi availability, unverified college injuries and offseason paid subscriptions remain the documented data limitations above, rather than fabricated values or empty designed placeholders.


## Owner review refinements — scores, comparisons, cards and fictional demo

The new reader score strip now includes compact team marks and highlights the higher projected score in soft green. Equal projections remain neutral and actual finals remain secondary. Original score selection and locked-record precedence are unchanged.

Shared paired-stat tables use team-colored bars on a common zero-inclusive scale, with exact original values and the existing direction-aware green/red cues retained. Percentages use0–100 and fractions use their true denominators; signed metrics share the same zero axis. Mixed units, missing values and nonnumeric records/names do not acquire a misleading bar. Notes and source/sample windows remain available. This reaches the sport/category tables used by all current models and both original offseason readers, without treating split percentages as stat ratios or changing a model input.

Approved compact cards have more room: two columns at desktop1280px (three on wider1536px screens), larger predictions/grade labels, and a restrained whole-card wash in the existing grade color. Each market action retains its own grade color. Date groups, filters, original card behavior/default markup and source projections remain intact.

The staging activity endpoint now applies the same read-only staging display gates as the reader for football and club soccer. Its cache separates native and staging scope. A selected empty soccer competition cannot overwrite Active when another soccer competition has published games. No writer, publication, model or cron flag was enabled.

The public demo now includes eight authored sport examples, adding CBB, with ten fictional past games per team, fuller team/quarterback/goalie/pitching groups and fictional availability. Public and sportsbook split cards are populated for supported examples; MLB first-inning splits are not fabricated as a provider capability. An explicit disclosure says the matchup and all statistics/prices/projections are fictional and separate from the member slate. The demo reads no member snapshot or paid provider. NRFI examples use opening-frame context rather than full-game bullpen comparisons. Existing authored fixtures are cloned, never edited in place. MLB/WNBA member layouts retain their two-source split and stat components; original archives cannot be backfilled with invented missing observations. Paid live enrichment remains disabled pending subscription resumption and renewed coverage verification.

Validation:24 eight-sport/category fictional-data views, signed/percentage/fraction bar axes, immutable examples, exact score/logo/leader rendering and soccer aggregate activity tests pass with zero network requests. The234 native experience checks,263 original game/35 locked DTO contracts,27 exact default identity render comparisons,181 unchanged production functions,817 provider views,42 category contracts,21 offseason panels,12 World Cup panels, member wiring, card/homepage parity, TypeScript and focused lint pass. The optimized staging build succeeds. Sixty-four local viewport checks across1280px desktop,390px phone and320px narrow phone cover the seven active profiles and original MLB/WNBA archives across all three categories, with no checked page, stat-row or score-strip overflow. Saved evidence: `reader-polish-local-layout-checks.json`. These are browser viewport checks, not physical-device certification. Hosted follow-up is recorded in PR1233 before owner sign-off; the PR remains unmerged and Production is untouched.

Hosted follow-up caught the new CBB example being filtered against the live calendar. The fictional fixture now includes an explicit authored kickoff, and only embedded examples select their authored snapshot date. Real CBB retains its existing present-date/weekly behavior. A focused test runs the real CBB date-selection and game-filter helpers against the authored example.

## December 22 starter and stats freshness checkpoint

Work starts from remote main `3862309f85c5574bd955d7b59c39a40292dd5302` in a new isolated `codex/reader-data-freshness-20261222` worktree, fast-forwarded to this task's approved staged design `db39c6617f27bd83f1d705491146d08841a5f4e3`. No layout/CSS, model input, forecast, grade, price, writer, lease, database or locked record changes.

The owner explicitly approved a temporary Tanner McKee starter correction for HOU at PHI (`nfl-1392440`, kickoff `2026-12-25T01:15:00.000Z`). NFL.com's December 22 roundup reports Nick Sirianni's announcement. The new descriptive reader fact is limited to that exact future, open event and the old **projected** Milton row. It expires at kickoff; locked/archive/demo payloads and newer different or confirmed starter rows win. Historical Milton passing samples remain literal. Stats shows McKee as the announced starter with a source link. Stats and Model explicitly disclose that the saved matchup context still names Milton and forecast reconciliation is pending. This is not a manual replacement of model evidence.

Read-only staging audit at `2026-12-22T16:56:19.261Z`:

| Profile | Published games | Stats HTTP 200 | Populated current context |
| --- | ---: | ---: | --- |
| NFL | 16 | 16 | All 16 have team/quarterback box-score context; durable season complete through Week 15 |
| CFB | 16 | 16 | All 16 have current advanced, season team and passing context |
| NBA | 47 | 47 | All 47 have season comparisons and both teams' recent history |
| CBB | 95 | 95 | All 92 open games have season comparisons; 3 locked games retain their original scope |
| NHL | 11 | 11 | All 11 have team metrics, both goalie profiles (22 total) and both teams' recent history |
| EPL | 10 | 10 | Both teams' competition-scoped recent history and native matchup data |
| UCL | 18 | 18 | Both teams' competition-scoped recent history and native matchup data |

Across 639 core category contracts, no native stat contained NaN/Infinity. All season supplements use 2026. The descriptive stats requests had median459ms, p95 791ms and maximum1,357ms during this pass (warm hosted staging, not a cold-start or mobile-network guarantee). Original model rows may be empty where the profile intentionally supplies comparisons through Stats; the NBA season supplement was populated for every game. Retrieval time is not represented as proof that every underlying provider fact was updated at that time.

A separate direct, read-only check of all 32 NFL team rosters at `2026-12-22T16:58:41.060Z` still returned Milton first with `D`; McKee is exact provider ID279805. The saved roster capture was `2026-12-22T05:06:09.521Z`, despite newer board/availability receipts. Pittsburgh and New Orleans raw first-depth QBs were Out, while the authoritative saved matchups correctly selected Will Howard and Spencer Rattler. No saved expected QB had an explicit Out/Doubtful designation in its exact-game injury report. Philadelphia's exact report says Did Not Participate; this does not establish a blanket Out rule. A refresh alone cannot fix a provider still naming Milton.

MLB/WNBA remain offseason: no paid provider calls or fabricated current slates. All21 original archive/category render views passed with zero network requests. The release registry was checked against the exported MLB r92 decision and WNBA v1.8/runtime identifiers; neither model was changed. Unavailable college injury panels remain omitted; this pass does not establish new college injury coverage.

**Launch remains held for Philadelphia forecast/source reconciliation.** The current starter is corrected descriptively in staging, but the saved model context remains an auditable separate fact. Do not certify the saved forecast as incorporating the McKee announcement. Any change to canonical prediction inputs must use the existing writer, lease, versioned model-change safety process and immutable lock precedence. The 213 successful data reads and existing817 source-to-render checks establish coverage/rendering, not independent verification of every player announcement.

Reproducible read-only audit: `scripts/operator/audit-reader-data-freshness.mjs`. Local raw receipts and the 32-team source audit are retained outside the checkout in the private reader-data-freshness artifacts. No credential or session-cookie values are logged or committed.

## Superseding owner review — restore projected-starter authority

The owner rejected the separate "Announced starter" treatment and requested the normal provider/model process. This checkpoint supersedes the temporary descriptive override above: remove the exact-game announcement module, its note in Stats/Model, and its dedicated tests. Render the original stored expected-quarterback row and native Projected/Confirmed status again, exactly as before the manual correction. No label-only rename of McKee, model-input override, forecast adjustment, new writer or injury-exclusion rule is retained. Existing locked-reader/writer precedence remains unchanged.

The December22 read-only operational check found the existing quarter-hour job active: latest run17:06:11–17:06:16UTC succeeded; the full16:51 capture completed16:52:30UTC with partial named-price-history and split-contract coverage (not a starter refresh failure). The HOU–PHI evidence remained16:51:30UTC, with original05:06:09UTC roster source, Milton Projected and exact injury status Did Not Participate. A new board receipt cannot be represented as a new roster observation.

For the exact Thursday December24 8:15PMET kickoff, the existing schedule derives roster preparation at12:00PMET and6:35PMET on game day, before its existing early/final review windows; the normal T60 path also requests fresh depth. These are due preparation boundaries, executed by the unchanged6/21/36/51-minute cron, not promises of provider publication at those exact instants. The same authoritative NFL writer re-evaluates unlocked evidence and publishes its model/reader snapshot; locked payloads remain frozen. A changed starter does not guarantee a numerically different score or prove provider freshness by itself.

The owner accepts the normal automatic provider process rather than the temporary display-only correction. Presentation readiness and upstream data correctness remain distinct: reader/homepage checks pass, while the exact Philadelphia starter still requires a fresh source check before Thursday's lock. No production launch is performed by this change or this go-live recommendation.
