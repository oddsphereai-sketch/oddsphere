# Private reader: sport and prediction-category review

Status: **review work only; no member cutover, model change, PR publication or deployment**.
Starting base: `d9c4386b284cb5717848fda6a720a95915b8cf76`.
Integration base: `420b8d28a6498438dda39ff800538b3c9660c4c9` (CFB PR1231).
No task-owned file overlaps that change. The new original-CFB-lock precedence
and spread-price tests are rerun; old captured payloads keep their own release.

The owner's clarification is authoritative: reuse what the current readers
already provide, preserve the existing website/cards and approved Stats feel,
and verify relevance for each sport **and each prediction category**. This is
not a request to add arbitrary advanced metrics or redesign the site.

## Reuse and placement

The current `ActualDailyEdgePreview` already has category-sensitive recent
context, football evidence, soccer evidence, starter detail, first-inning
intelligence, team first-inning history, pitcher opening frames and availability.
The legacy `DailyEdgeShell` supplies market-native key stats and notes.
The private reader now restores those distinctions in its simpler Stats tab.
No production component, loader, API, writer or release is changed.

| Sport/model | Moneyline/result | Total | Spread/special category |
| --- | --- | --- | --- |
| NFL | Actual W–L, scoring margin, QB sample, own offense/opponent defense | Completed-game combined scoring vs selected threshold; scoring/allowance and QB/offense/defense | Margin and efficiency context; no invented ATS record |
| CFB | Recent finals, expected QB separate from primary-passer sample, native EPA/first-down metrics | Scrimmage plays/game, yards/drive, scoring and opponent defense | Margin, EPA and defensive context; native per-game metric means and coverage |
| NBA | Recent form and native adjusted net rating | Scoring environment, native adjusted offense/defense; pace only if actually supplied | Margin and net/efficiency differences; existing Spread-carried ratings remain reachable from other categories with attribution |
| CBB | Exact-school-ID recent D1 form and scoring context | Tempo, scoring/allowance and native efficiency | Margin, eFG, turnovers and rebounds; original stat windows retained |
| WNBA v1.8 | Native original model decision and separate historical scoring/form lookup | Combined scoring and scoring/allowance | Margin; no invented pace/rotation ratings. The native model adapter supplies no detailed `keyStats` |
| NHL | Recent results, xG share and separate goalie status | xGF/xGA per60, scoring and special teams | Puck-line margin/xG context, not NRFI or a duplicate mirrored line |
| MLB r92 | Original starter/lineup/bullpen context | Original lineup, pitching, park/weather context | Run line remains context-only; not introduced as an official prediction |
| MLB FI r85 | Not a full-game ML view | Not a full-game total view | NRFI/YRFI: starter FI ERA/WHIP, top-of-order OPS and original paired board. Projected FI runs stay in Model. Full-game W–L cannot substitute for opening frames |
| EPL and UCL | Regulation W–D–L and team-strength context; retain draw outcome | Scoring, xG creation and resistance | BTTS uses both teams' scoring and clean-sheet frequencies. Double Chance uses non-loss context with an explicit overlapping-contract distinction. UCL keeps stage/leg/aggregate scope |

The same recent games remain accessible across categories. The selected category
changes their emphasis and relevant descriptive comparisons. A past game total
above today's line is **not** a historical Over win. Scoring margin is **not**
ATS performance. Missing first-inning scores are excluded from that denominator.
Empty samples render unavailable, not zero.

Native calculated matchup fields are not discarded merely because their source
is `computed`: MLB bullpen quality and lineup-vs-starter remain useful context.
Forecast probabilities and projected scores remain in Model. Original input
rows, labels, windows, explanations and raw payloads remain accessible there.

## Sources actually recovered

- Refreshed SELECT-only board capture: 263 current captured games / 817 native
  market records across nine profiles, plus the separately verified NFL sample
  and original MLB/WNBA lock evidence. Earlier captures remain in the ignored
  content-addressed archive. The smaller current count reflects a later slate,
  not removal of production data.
- NFL's approved historical sample remains independently provider-matched:
  240 fields, zero differences. Source cutoff and nullable QB coverage stay.
- CFB: one eligible unlocked APP–MTSU example now uses the existing 932-game
  current-advanced store. Team matching uses exact full identities/registered
  aliases, never short prefixes. The source's `pace` is correctly shown as
  scrimmage plays/game; `success` is first downs created/play. These are means
  of captured per-game metrics, not pooled weighted rates. Opponent metrics
  supply defensive context. A source updated after lock is refused.
- NHL: the existing ESPN collector returned one exact-match injury/goalie
  report. Expected/confirmed goalie identity remains distinct from xGSAA.
  This is a separate current availability lookup, not a new model input.
- WNBA: captured the existing historical native reader for October31 with
  all three decision tuples checked against original locks: side, line, price,
  probability, grade, score and locked timestamp. Its original capture retains
  first/current pairs at the evaluated sportsbook. The review reads those
  literal pairs separately without editing the older DTO or manufacturing prior
  quotes. Historical recent form is explicitly labeled as a later lookup from
  pre-lock final scores; it cannot replace any field stored at lock.

Original raw captures and source reports stay in ignored local evidence; no
raw captures or credentials are committed. The historical assembler capture
was guarded to permit only database GET/HEAD traffic. It attempted ancillary
cache upserts, which the guard rejected before any network write. The review
does not call that assembler on page load.

## MLB discrepancy — do not paper over it

The October28 historical assembler returned MIL3.4–3.2TB. The original ML and
Total records store3.33–3.28; the original FI record stores3.66–3.30. These are
different original per-market payloads, not permission to choose a preferred
score or rewrite them into one coherent game score.

The assembled MLB DTO is excluded from the review. A separate original-record
view renders the selected market's literal pick, grade, confidence, price and
score first; it reuses the existing stat formatter only on that original
record's captured features. Complete raw payload access remains. Held Toss-Up
stays held; no null evaluated price or missing starter is filled from a later
record. This view is not certification of the production historical assembler.

Before production integration, its original-lock reader precedence must be
resolved without touching stored records, and original team/pitcher opening-frame
receipts must be verified. No owner correction of a stored lock was requested
or performed.

## Remaining honest gaps

- The sampled current CFB game's last30 stored evidence rows contain no verified
  availability report. CBB has no equivalent availability collector wired into
  this reader path. Historical WNBA availability is also not established. None
  is displayed as a verified all-clear.
- CFB's stored advanced source does not include named-passer yards, TD/INT or
  raw attempt denominators. NFL's richer QB card cannot be copied into CFB with
  invented values. WNBA's native model uses scoring/form context and does not
  supply the generic advanced metrics previously imagined for it.
- Resolved exchange comparison captures beyond the approved NFL example still
  need authenticated source integration review. A local unauthenticated API
  capture returned401; no authentication control was changed or bypassed, and
  that response is not treated as proof that the market has no data.
- Production board loading, URL/deep links, mobile sheet/focus return, existing
  tablet navigation overflow and original legacy/UCL/World Cup locked variants
  remain integration gates. Physical-device QA remains separate.

## Validation

Contract/render checks exercise42 actual market views across the current private
examples, four locked examples and the separately quarantined original MLB
records. Every category renders its own relevant heading/context. Tests cover
same-book original WNBA pairs, cutoff rejection, CFB identity collisions,
first-inning missing denominators, current-threshold equality, no ATS claims,
native MLB computed stats, immutable inputs and literal original scores.

Shared derivation writer lock-guard tests, NBA original-member precedence and
EPL original-lock precedence pass with mocked test credentials. No live writer
or prediction refresh runs. The earlier documented base CBB forecast-only
failure remains an independent pre-release gate.

Browser evidence: all26 populated sport/category choices × Stats/Model × phone
and desktop =104 views at320/1280px, no page overflow. The separate MLB original
record view passed36 market/section checks across320/390/768/1280px. Model inputs
reflow into paired team-value cards on phones instead of a compressed table.
The site's cards/navigation remain unchanged.
The WNBA original-pair Market view also passed all three categories across the
four widths; the inline NFL category/period combinations and mobile Model cards
passed40 additional checks. Soccer's explicit W–D–L correction was rechecked
afterward. Every generic history lookup now requires final status and a strict
pre-cutoff timestamp, while sport-owned captured histories retain precedence.

After integrating PR1231, all42 contract/render cases passed again, along with
CFB stored-lock continuity, resolved spread-price, R63/R64 legacy Total locks,
and the no-IO NFL current-price receipt checks. TypeScript and focused ESLint
passed. An additional24 CFB category/section browser views across all four
widths passed on that integrated base. No rollout is approved by these checks.
