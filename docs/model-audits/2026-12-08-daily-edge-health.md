# December 8 Daily Edge health and first-quote chart repair

Base: 1bb50407afb6811b2e07b9f3d43d604e62ddc0ae.

The production member-reader audit covered all nine sport boards, 339 rolling
fixtures and 1,045 markets. It found no critical reader, malformed-price, trail
chronology, source-chain or locked-price defects. All 64 current ET-day games
were present and priced: CBB 43, NHL 10, UCL 9 and NBA 2. EPL/NFL/CFB have upcoming
slates; MLB/WNBA have no games today. The 114 missing display-price warnings
belong to 38 future NBA fixtures, not today's two priced games. Canonical UCL
IDs use their existing 30,000,000 database offset; matching provider IDs directly
would falsely report all nine matches missing. CBB's 13 current cross-division
fixtures remain excluded under the owner's existing unsupported-domain rule.

Stat provenance is current: all 30 current NBA 2027 regular-season ratings were
fetched 11:30Z; NBA's append-only2026-season game inputs include December7 finals,
collected 11:30Z. NHL 2026's 160 team rows and 405 goalie rows were fetched 11:47Z
and its completed-stat receipt is dated today. CBB's current-season pack has
1,614 D1 games through yesterday's late fixtures, updated 08:02Z, plus 292
separately scoped cross-division results. UCL reuses its actual dated model prior
and refreshes current-season match/stat inputs; a frozen prior is never relabeled
as newly observed. Current model identifiers agree with the runtime registry.

Yesterday's 69 original picks are all settled. The independent score/side/line
recalculation agrees with every stored result and grade score, and tracking
aggregate reconciliation has zero mismatches. No historical row was rewritten.

Of 192 current-day primary market charts,191 had an eligible stored sportsbook
trace. Manchester City–Barcelona Total had one genuine Pinnacle receipt at
-268/2.5 captured 13:47:50.331Z, provider observation13:47:41Z. The stored label
was `first`, so the strict legacy chart reader returned null despite the valid
published current quote. Provider allowance warnings only defer optional bounded
historical backfills; current observations remain captured. CBB's recent partial
refreshes publish the whole board with oldest-first evaluation of remaining rows;
today's 43 games all had recent original prediction and source clocks.

Add a narrow unlocked first-receipt chart reader shared by the UI and existing
public-tracker endpoint. The legacy reader always runs first and is unchanged.
Only one explicit current-line receipt with exact current book/price/line and
valid provider/capture clocks can be viewed as a one-point chart. Preserve its
original capture time and stored first label; invent no opening, prior, second
point or source. Refuse after scheduled lock/T-60, on a non-open state, actual
lock, mismatched tuple, malformed receipt, future clock or ambiguous history.
No DTO/database write, provider request, model input, forecast, side, grade,
stake, writer, lease, cadence, member notice or original locked rendering changes.

Focused regressions cover the actual one-quote case, exact values/times,
malformed/mismatch controls, DTO immutability, legacy locked-reader precedence
and source-only chart rendering. Required chart suites, model-change suite,
member-store writer/reader tests, types/lint/build, fresh-main protected release
and actual production verification precede declaring the repair complete.

## Future first-quote lock continuity

Follow-up base: 7962af6231829f9b0da4afd324bdfaebd9b94155 (#1183).
The final writer-path review found that displaying the first quote alone was
insufficient: the existing pre-lock capture also used the strict legacy reader,
and the EPL/UCL producer could freeze a one-point DTO with only the `first` role.

The same capture now uses the guarded initial-quote reader. Newly generated
EPL/UCL DTOs identify a sole actual current-line capture as current; the internal
history cache retains its original first marker. Returned one-point stops are
cloned so later cache role changes cannot mutate a previously published DTO.
Only the role changes: original capture time, source, price, threshold and all
model/grade fields remain exact. A later unchanged provider freshness clock is
allowed without replacing the first real capture clock or inventing a second
observation. New pre-lock feeds stamp the operational initial-capture release.
Existing member locks and every old archive frame remain immutable and retain
literal reader precedence. No provider request, new writer or prediction input.

The regression proves both new writer and reader behavior through the future
lock, stable unchanged-price observations, an actual later price move, original
DTO/cache isolation, preservation of prior archive bytes and unchanged legacy
first-only locked rendering. Existing EPL/UCL production/lock and chart suites
remain required alongside types, lint, build and protected live release gates.
