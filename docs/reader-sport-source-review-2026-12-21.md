# Reader source and responsive review — December 21

Status: **private reader refinement; no live cutover or model changes**.
The subsequent [sport/category readiness review](reader-category-readiness-2026-12-21.md)
records the newer populated WNBA capture, eligible CFB advanced stats, NHL
availability, and quarantined MLB assembler mismatch. Findings below describe
the earlier source-review pass and should not override that follow-up.
The website navigation, slate/game cards and market-selection cards retain their
design. This pass compacts the selected read, makes Model text readable and
reviews the native sources needed by each sport. The existing Stats layout stays.

## Are the NFL stats real?

The CHI–BUF preview uses stored BALLDONTLIE final-game, player and team-box-score
records. They are not authored placeholder values. On December 21, three
read-only requests checked the exact sample directly against the provider:

| Checked | Records | Result |
| --- | ---: | --- |
| Final game identities and scores | 10 | Matched |
| Caleb Williams / Josh Allen game entries | 10 | Matched |
| Own and opponent team box scores | 20 | Matched |
| Individual field comparisons | 240 | No differences |

Local receipt: `ops-local/learning-lab/reader-design-review-20261220/nfl-provider-verification.json`.
The provider responses are retained separately as `provider-proof-*.json`.
No stored record was changed or refreshed by this verification.

This is a **historical sample**, captured December 17. Its stats feed was updated
December 15 and is complete through Week 14. It does not claim to be the live
December 21 board. The production reader still needs the real supplementary
feed connected with date, lock, game-exclusion and sample-coverage guards.

The calculations use actual completed games, exclude the selected game and any
game after its captured cutoff, and distinguish team games from QB appearances.
Completion and conversion rates use summed denominators. Defense comes from
the opponents' box scores in the same games. Missing TD/INT fields remain
missing, with their actual coverage shown.

## Each sport and model was inspected

The read-only source audit inspected **296 captured games and 916 market
records** across nine sport profiles, plus **12 original locked MLB/WNBA market
records**. MLB full-game r92, first-inning r85, and WNBA v1.8 release identifiers
in those original records were checked against their exported runtime constants.
An original lock inspection is not a populated-reader visual approval.
The October 27 MLB locks retain their original v4 input snapshot; October 28
locks use v5. Both carry r92/r85 release identities. The audit reports this
input-version difference explicitly and preserves it; a newer runtime stamp
must never replace the historical one.

Run `node --import tsx scripts/audit-reader-design-coverage.ts` after capturing
the local evidence. Detailed output is in `sport-source-audit.json` beside the
captures. Source payload hashes are recorded and inputs remain unchanged.

| Sport | Correct context for its reader | Finding / action |
| --- | --- | --- |
| NFL | Recent results; QB sample and performance; offense and opponent defense; starter status; injuries | Sample independently matched the provider. Frozen model priors stay in Model. Member-reader feed wiring remains required. |
| CFB | Recent scores; projected/confirmed QB; EPA, success, pace and team context with native units/windows | Existing current-advanced store has 932 game records and 22 native metric fields. It was updated after the older preview capture, so it was not attached retrospectively. Exact team/game matching, units and aggregation must be verified before display. Frozen prior EPA cannot fill this gap. |
| NBA | Recent form; adjusted net/offensive/defensive ratings; exact-game availability | Detailed native metrics are carried on the Spread DTO, while ML/Total can have zero native stat rows. The private Stats view now keeps those exact matchup rows reachable across markets and labels their source. No new rating is calculated. |
| CBB | Exact school-ID recent D1 history; scoring/allowance, tempo, eFG, turnover and rebound metrics | Native rows and their original windows are preserved. Duplicate abbreviations cannot join another school's history. Injury-source coverage remains a separate requirement. |
| WNBA | WNBA-native efficiency, pace, rotations and availability; separate original forecast and evaluated tuple | Original current-release locked records exist and were inspected. The current adapter explicitly publishes `keyStats: []`. A populated full-reader capture and a proper statistical display adapter are still needed; NBA data is not substituted. |
| NHL | Recent goals/results; xG share and xG/60; goalie metric; PP/PK and rest; puck line | Native matchup rows from the game remain reachable without presenting model projected totals as historical stats. A goalie xGSAA value does not confirm the starting goalie. Identity/status, injuries and exchange receipts still need their own coverage. |
| MLB full game | Confirmed/probable starters, native ERA/lineup OPS/bullpen and venue/weather evidence | Original r92 locked records were inspected. A full original populated reader capture is still needed. The native formatter and original `member_facing_at_lock` contract remain authoritative. |
| MLB first inning | NRFI/YRFI; both real board prices; starter FI ERA/WHIP, top-order OPS and team/starter first-inning histories | Original r85 first-inning records were inspected. This needs its own first-inning intelligence view; a basketball spread layout or full-game W/L sample cannot replace it. |
| EPL / Soccer | Competition-scoped results and actual provider stat sample; xG, shots, possession; availability | Dedicated result/Total/BTTS forecast probabilities stay in Model. Stats keep native observed context and source windows. Away/draw/home, BTTS and overlapping Double Chance retain their different market meanings. |
| UCL | Soccer context plus leg, aggregate, neutral venue and regulation/qualification distinctions | Current pregame examples were reviewed with the UCL scope. An original locked full-reader sample and source-matched exchange receipts remain required. |

Computed projections and forecast probabilities cannot fill missing recent
stats. The new `readerMatchupStats` helper only exposes exact original native
rows and marks when they came from another market record. The original selected
market inputs remain visible in Model, and all original payloads remain intact.

## Readability and layout changes

- Selected read: reduced padding and heading size; pick/grade share a compact
  heading; evaluated price and projected score share the quote row. Full text
  stays in Model; the phone view avoids repeating the long risk paragraph.
- Model: explicit readable text and table colors, larger body text, stronger
  table headings and comfortable line height. Missing native rows have a clear
  message. Exact evaluated price and current quote remain distinct.
- Stats: original structure is preserved; NFL source and cutoff are named.
  Basketball's already-stored matchup ratings remain accessible when a different
  market is selected. No false pace, QB, goalie or pitcher value is generated.
- Responsive acceptance covers 320/390px phones, 768px tablet and 1280px desktop.
  Market tables and model inputs may scroll within their own containers; the
  whole page must not overflow. Charts use the measured container width. Phone
  controls have a minimum 44px target, and market tabs retain arrow/Home/End
  navigation with linked tab panels. Physical-device testing is a separate
  pre-release check.

The original [review and rollout gates](reader-design-review-2026-12-20.md) still
apply, including source-resolved exchange charts, original locked-reader
precedence, production loader/URL/mobile-sheet integration, the known base CBB
test failure, fresh-main integration safety and owner approval through a
protected PR. Source and viewport review is not permission to deploy.

## Verification performed

- Native reader in the actual product frame: no page overflow at 320, 390,
  768 and 1280px. Seventy populated-sport/section viewport checks covered
  NFL, CFB, NBA, CBB, NHL, EPL and UCL. Empty MLB/WNBA states are not counted
  as populated reader passes.
- Selected-read height in the native NFL spread example: about 138px at
  desktop and 279px at 390px phone width. The full explanation remains in Model.
- Model cells render at 13px with explicit light text; all visible inline
  preview buttons at phone width measured at least 44px high.
- The inline reader fits 320/390/768/1280px, and its chart viewBox follows the
  actual container. The moneyline history disclosure opens ten real rows;
  injuries expand all 31 original reported players; Last 5/10/Season remain
  separate samples. Native market End-key navigation selects Spread.
- Reader contract/render tests: 52 views, including six original locked
  examples. TypeScript and focused ESLint passed. The source audit records
  unchanged payload hashes and preserves historical MLB input versions.

These are browser viewport checks, not a claim of physical-device testing or
finished production integration.
