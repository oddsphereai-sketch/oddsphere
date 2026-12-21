# Game reader design review — December 20, 2026

Status: **private design review; not approved for member rollout**.

December 21 visual refinement: the scope remains the opened game reader. The
site navigation, game/slate cards and market-selection cards retain their prior
design. The Stats card structure is preserved. Clearer boundaries, restrained
surface contrast and spacing distinguish the selected read and Market evidence
groups. A reader-only interactive copy is available directly in the chat, so
reviewing this styling does not depend on a running localhost link.

Starting production base: `d9c4386b284cb5717848fda6a720a95915b8cf76`.
Task branch: `codex/reader-design-review-20261220`.
Isolated worktree: `/private/tmp/oddsphere-reader-design-review-20261220`.
Review route: `/dev/reader-design-review`.

This route uses the actual `ProductAppFrame`, site navigation, global fonts and
background. Its scoped tablet-only wrapper gives the unchanged Lab navigation
a second row; browser inspection found its existing nowrap row extended to
942px at a 768px viewport. That production-shell issue must be resolved during
integration. The reader lives entirely in new, development-only files.
Neither the member route nor its candidate flag changes. Production builds,
including Vercel preview builds, return 404 for this route regardless of existing
experience-preview flags. Local source captures are ignored artifacts, never
public assets. No model, provider refresh, writer, lease, lock or tracking path is
invoked by the review page.

## Agreed reader structure

1. Familiar team identity, logos and restrained team-color accents.
2. Existing sport-specific market choices. A forecast and its exact-price Bet
   grade remain distinct when they differ. A missing selection is not invented.
3. Compact selected read at the top, with its evaluated price, stored projected
   score and risk. Long explanation and risk text remain accessible in Model.
4. Market / Stats / Model navigation, initially Market.
5. Market Pulse: two-sided odds history, followed by a **single** point-line
   timeline when relevant. Public consensus and named-book splits are side by
   side by default. One comparison chart area follows them.
6. Stats retain recent form, sample selectors, matchup comparisons and game
   logs. The NFL review preserves the approved QB/offense/defense structure.
   Injuries & Availability remain visible at the bottom, with all players
   expandable and source timestamps intact.
7. Model keeps original native input labels, windows, probabilities, fair-market
   values, explanations, risks and the complete selected-market/game payloads.

The mobile reader follows the same order. Soccer's four market choices use a
two-by-two grid on phones. Split source cards stay adjacent; long labels wrap.
Tables scroll within their own container. The chart measures its actual width,
so mobile axis text does not shrink with a fixed desktop SVG viewBox.

## Sport and model presentation contract

The legacy DTO slot `first_inning` has different meanings by sport. It must not
be named or interpreted globally as a spread or first-inning market.

| Sport/profile | Markets | Point-line tracking | Stats and source requirements | Evidence in this review |
| --- | --- | --- | --- | --- |
| NFL | Moneyline / Total / Spread | One selected-team spread; one common total; none for ML | Actual pregame final-game sample; QB appearances and nullable TD/INT coverage; own offensive and opponent defensive box scores; projected starter status separate | 16-game weekly publication; 3 examples, including original approved Dec 17 CHI–BUF capture and a locked record. Real separate current-season box scores feed the private Stats view |
| CFB | Moneyline / Total / Spread | Same shared-line pattern | Recent actual scores; FBS/FCS scope; expected QB status; frozen prior EPA/strength/scoring inputs stay in Model | 29-game weekly fixture; 2 examples. Recent score history is captured; recent QB performance and detailed defensive box scores are not attached |
| NBA | Moneyline / Total / Spread | One spread and one total | Recent form/logs; native adjusted net/offensive/defensive efficiency where supplied; exact-game ESPN availability | 51-game rolling publication; 2 examples. Spread input rows remain available even when other markets have no detailed stat rows |
| CBB | Moneyline / Total / Spread | One spread and one total | Exact numeric-school-ID final-game history; recent D1 scoring/allowance, tempo, eFG%, turnover and rebound rates retain original windows | 163-game publication; 3 examples. Embedded `cbb_reader_team_stats_2026_12_16_r1_exact_id_finals` histories are used; abbreviation fallback is refused |
| WNBA | Moneyline / Total / Spread | One spread and one total | WNBA-native efficiency/pace/rotation context, real recent games and exact-game availability | Empty offseason board. Empty-state design checked; **populated reader and current model tuples are unverified** |
| NHL | Moneyline / Total / Puck line | One puck-line timeline and one total | Recent goals/form; native xG share, xG/60, goalie xGSAA, special teams and rest; goalie confirmation stays distinct from an estimated metric | 9-game publication; 2 examples. Native metrics retained. Verified injury reports and fuller goalie identity/status coverage still require integration review |
| MLB full game | Moneyline / Total | Common total only in these displayed markets | Confirmed/probable starter identity, pitcher sample, offense and bullpen, park/weather, recent game results | Empty offseason board. **Populated current-release reader unverified** |
| MLB first inning | NRFI / YRFI in the First inning slot | No game-spread tracker | Existing first-inning intelligence, both board prices, actual team first-inning results and each confirmed starter's first-inning sample. Full-game W/L cannot stand in for these | **No populated captured example. Dedicated first-inning layout/data validation remains required** |
| EPL / Soccer | Regulation match result / Total / BTTS / Double Chance | Total only; no spread for BTTS or DC | Away/draw/home odds with all three outcomes; binary BTTS; overlapping DC prices; competition-scoped recent form and source-reported injuries; model heads separate from goal outlook | 10-game publication; 2 examples, including a lock. Three-way and four-market navigation checked. One generic-history join is refused because identity is incomplete/ambiguous |
| UCL competition | Regulation match result / Total / BTTS / Double Chance | Total only | Same soccer distinctions plus leg, aggregate and neutral-venue context. Match result is not qualification | 18-game stored publication; 2 pregame examples. A UCL locked example remains unverified; review navigation does not enable any planned/member availability flag |

The MLB and WNBA release registry was read and checked against exported runtime
constants. Their current contracts remain MLB decision
`mlb_daily_edge_decision_2026_10_16_r92_unified_game_distribution`, MLB market
snapshot `mlb_market_input_snapshot_v5_owls_provider_cutover_2026_10_28`, and WNBA
model `wnba_v1_8_owls_current_odds` with its existing v8 distribution, v4 calibration
and v12 grade policy. No model audit or numerical change is part of this work.
Legacy World Cup/released historical-reader variants require their own actual
locked samples before a migration can claim complete historical coverage.

## Price, line and chart rules

- Opening, prior price and captured/locked quote stay source-specific. A first
  stored receipt is labeled First recorded unless it is a real provider opening.
- Odds are shown for both team/binary outcomes; soccer result odds include the
  draw. Different books cannot form a claimed same-book movement.
- A changed price is highlighted in restrained teal. “Shorter”/“Longer” appears
  only when the compared prices belong to the same book and quoted line. A
  price change across different spreads is labeled Different quoted lines.
- Point-line landmarks are selected independently from American-price changes.
  The spread timeline is oriented to the displayed reference team. There is no
  duplicate mirrored opponent timeline. Total uses the common threshold.
- Full history preserves both sources' actual receipts. A missing quote stays
  missing. Same-time, different-threshold or repeated observations are retained;
  they cannot collapse silently into one invented pair.
- Public and named-book split percentages are never merged or complemented.
  Incomplete breakdowns do not form a 100% bar or directional summary. A tie is
  not assigned to the first team. Soccer's draw segment remains distinct.
- One comparison-chart area per selected market. No second lower spread/total
  graph. Book curves use the selected threshold; other line observations stay
  in the separate tracker. Single quotes are dots.
- The original NFL capture includes exact resolved pre-cutoff Kalshi receipts.
  Under 55.5 versus sportsbook Under 56.5 is explicitly **different thresholds**;
  BUF −3 keeps its stored push-adjusted-contract explanation. Extra Kalshi
  history fields, such as volume, are not interpreted as American prices.
- Other sport examples currently show source-matched sportsbook history and an
  explicit missing-exchange-capture message. A matching Kalshi contract is not
  inferred or borrowed from another game. **Those comparison charts have not
  passed source integration review.**

## Snapshot and data integrity

Football captures must read the authoritative sport-owned weekly fixtures. The
generic NFL/CFB daily cache can be an empty compatibility response while the
real weekly reader has games. Other daily boards are pinned to an explicit slate
date; EPL/UCL use their own competition stores.

`capture-reader-design-review.mjs` performs SELECT queries only. It preserves a
content-addressed copy of each source capture under ignored local artifacts.
The dataset records original source keys, generation times, game hashes and the
production base. Offline repacking reuses generic histories only for the exact
same game hash and capture boundary.

The page never reconstructs or writes a projection, probability, pick, grade,
price, stake or locked evidence field. Frozen datasets are rendered repeatedly
in tests and compared byte-for-byte afterward. Stored evaluated price takes
precedence over any separate current quote; each is labeled independently.
The DTO does not consistently expose a separate evaluated-book identity. The
private heading states that limitation and labels the known current book as
current context; it does not infer an evaluated book from equal prices.

NFL recent stats are supplementary context from the stored current-season feed,
not new model inputs. Only final games before the captured start/lock/as-of
boundary are eligible. The selected game is excluded. QB appearances can be
fewer than team games. Null passing TD/INT values remain missing, and coverage
is reported. Completion, yards/play and third-down rates use summed valid
denominators. Defense uses the opponents' box scores in those same games.

## Validation and remaining rollout gates

Focused checks:

```bash
node --import tsx scripts/test-reader-design-review.tsx
node node_modules/eslint/bin/eslint.js app/dev/reader-design-review \
  scripts/test-reader-design-review.tsx scripts/operator/capture-reader-design-review.mjs
node --max-old-space-size=8192 node_modules/typescript/bin/tsc --noEmit --incremental false
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1 SUPABASE_SERVICE_ROLE_KEY=test \
  node --import tsx scripts/test-nfl-current-price-receipt.ts
```

The focused review test covers **52 real market views across 16 captured
examples, including six locked records**, all nine sport contracts, one chart
area, one relevant line tracker, source-separated prices, same-time history
retention, CBB ID precedence, nullable/weighted stats and exact evaluated tuples.
It does not convert offseason emptiness into a populated-model pass.

Browser review covers the real app shell, populated sport market navigation,
three-way soccer/DC, empty MLB/WNBA states, 320/390/768/1280px layouts,
side-by-side split positions, responsive chart text, full-price-history rows,
NFL L10 QB denominators and the expansion of all 31 reported players in the
original NFL example.

Known existing base failure: `scripts/test-cbb-forecast-only-tracking.tsx`
expects no additional field after enrichment, but the unchanged base now adds
`movementEvidenceRelease: cbb_verified_movement_2026_12_20_r2_bounded_continuity`.
Neither that test nor its production code was changed in this task. Treat this
as an existing integration gate to reconcile before a future reader PR.

Before member implementation, resolve these concrete gaps:

1. Review populated MLB and WNBA snapshots from the current released model
   contracts, including MLB's dedicated first-inning intelligence and both
   first-inning prices. Include original legacy locks and a UCL lock.
2. Wire real NFL recent stats through the authoritative reader data path;
   establish equivalent CFB QB/defensive box-score coverage. Keep these display
   supplements separate from model/writer inputs.
3. Attach verified CBB/NHL/CFB injury reports where available; preserve explicit
   missing, stale and verified-clear states. Review goalie/starter confirmation.
4. Validate source-resolved Kalshi/book comparisons per sport and market with
   exact, nearby, push-adjusted, unavailable, one-quote and locked boundaries.
   Keep unsupported markets honest; do not force an exchange comparison.
5. Resolve evaluated-book provenance from an authoritative stored field. Keep
   evaluated-versus-current prices and independent forecasts explicit.
6. Complete production loading/error/retry, deep-link, mobile-sheet, focus-return
   and real board-navigation integration, including the existing tablet shell
   overflow. The private market strip already supports linked tab panels,
   roving tab focus, arrows, Home/End and a safe soccer-only selection fallback.
   This private review uses
   captured game buttons; it does not replace or certify the production board,
   URL selection, deferred loaders or mobile portal lifecycle.
7. Reconcile the existing CBB test failure, refresh against the latest remote
   main, review overlap, rerun affected reader/writer precedence checks, and pass
   the repository's clean-worktree integration gate. Publish only through a
   protected PR after owner design approval. No live cutover is authorized here.

## Running the private review

```bash
# Read-only recapture using the owner's existing environment configuration:
node --env-file=/absolute/path/to/existing/.env.local \
  scripts/operator/capture-reader-design-review.mjs --date=2026-12-20
# Or repack already captured files with no network calls:
node scripts/operator/capture-reader-design-review.mjs --offline
# Start the isolated site:
node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 8790
```

The optional original approved NFL capture is a separate historical example.
It never replaces a newer publication or locked payload. No source artifacts,
credentials or service-role configuration are committed.
