# Current pre-kickoff weather in the reader

Starting production base: `d3f4450057e1e93428db5ceffcaa9975f4305d1a`.
Task branch: `codex/reader-live-weather-20261223`.

## Scope declared before implementation

This is descriptive reader context, not a model-input repair. NFL routine unlocked evidence
captures deliberately skip weather. The reader currently prints that internal status verbatim.
A direct read of the existing weather provider returned a forecast for Philadelphia on December 24.

Add a separate authenticated, shared-cache current-weather read for selected upcoming NFL,
CFB and MLB games with verified existing venue coordinates. Refresh the visible weather context
before kickoff, including the final pre-kickoff hour, without changing captured model evidence.
Original locked keyStats/weather/forecasts/grades/prices/stakes retain exact precedence and remain
visible separately. The weather service has no persistence or prediction writer. It must not call
any weather-adjustment/model function. Source reads must validate the published game/start/lock.
No provider call for an indoor game, unsupported venue, started game or game outside the forecast
horizon. Reuse stadium-level forecast responses across readers and markets; requests are not made
for every card. Bound timeout, cache size and retry cadence.

Audit: CFB already collects weather on unlocked captures with a six-hour source reuse limit and
an exact kickoff/venue guard (neutral venues deliberately excluded). MLB refreshes weather in
morning/afternoon/evening and feature-coverage jobs. Neither has NFL's explicit unlocked skip.
Soccer/UCL do not currently have a reader weather capture/verified coordinate contract; do not
infer their stadium coordinates from a home club or add an empty weather panel. Basketball and
NHL are outside this outdoor-weather scope. No suspended offseason sports-data subscriptions
are requested. MLB is audited only for weather plumbing; the registry's R92/v2_7, FI R85,
market-input v5 match exported runtime constants. WNBA v1.8/distribution v8/grade v12 likewise
match its registry and are unchanged.

## Release and authority

Reader context release: `reader_current_weather_2026_12_23_r1`.
All model, calibration, collector, member DTO, cron, lock and tracking releases are unchanged.
NFL, CFB and MLB retain their existing single prediction writers and sport-scoped leases. The
new read is separate from those writers and cannot become model evidence. Actionable promotions,
demotions, changes to scores/probabilities/prices/stakes: zero by construction and tested with
frozen original locked and unlocked games. Captured evidence is not rewritten or suppressed for
locked records. No numerical model audit or new model behavior is authorized by this change.

## Acceptance

Focused tests must verify exact identity/start/lock guards; valid real zero values; forecast-time
and retrieval-age checks; refresh/failure behavior; cache sharing; indoor/unsupported/neutral and
started-game exclusions; before-kickoff cutoff; no source writes; frozen locked and unlocked
payload equality; and separate current vs captured context rendering. Check full TypeScript,
lint/build, the required model-safety suite, integration safety from the latest remote main,
protected PR checks, then deployed current forecast and original lock equality on mobile/desktop.

## Verification receipts — December 24

- Three executable focused suites pass: current weather/source immutability and presentation,
  actual component timer/visibility/kickoff lifecycle, and authenticated route/error contracts.
- Existing OpenWeather provider: 47 passed, zero failures. Existing CFB kickoff-weather tests pass;
  its prediction/weather-adjustment behavior is unchanged.
- GET-only current-source audit at 13:16 UTC examined 16 upcoming NFL and nine upcoming CFB games.
  The two bounded existing-provider checks returned real forecasts for HOU–PHI and WYO–TULN.
  Both original boards were byte-identical after the read; seven original locked CFB game DTOs
  were separately hashed for the post-deploy comparison. No real model, snapshot or lock write.
- The NFL venue audit found the provider's established `Arrowhead Stadium` name versus our
  `GEHA Field at Arrowhead Stadium` catalog entry. Only that exact documented alias is accepted;
  the International/neutral-venue refusal remains tested.
- The actual local member reader returned 200 for the new weather endpoint and showed the real
  Philadelphia game-time forecast and original projected quarterbacks/passing stats. A separate
  local analytics-consent configuration issue blocks an unobstructed local screenshot; it is not
  changed in this PR. Final responsive proof uses the existing authenticated hosted preview.
- The server shares a bounded 48-observation stadium forecast tape within each 30-minute clock window. A new window awaits a new tape, including the first visit after a long idle period; no expired stale-while-revalidate response is presented as current. The open
  Stats reader checks every five minutes and on visibility/focus return; hidden tabs pause.
  An older retained forecast is explicitly marked delayed, expires after one hour, and disappears
  at kickoff. No requests for each card or prediction category; no model writes or new cron.
- Build, integration safety, complete model-safety verification, hosted required checks and
  deployed responsive/locked-record proof must all be recorded before production acceptance.

The final cache-boundary regression also verifies that a week-idle first visit makes a fresh read, and a transient refresh failure retains a still-valid prior forecast with an explicit delayed label until ordinary recovery.

The complete current venue audit returned 16/16 verified NFL venues (12 outdoor/retractable
forecasts; four fixed-roof venues) and 9/9 CFB venues. It exposed a college-feed roof label of
`retractable` for Allegiant Stadium. The stadium's own guide confirms a fixed roof:
https://www.allegiantstadium.com/stadium-info/a-z-guide . The descriptive reader reconciles an
exact stadium name AND matching coordinates against the existing NFL stadium facts, so NFL and
CFB now consistently show controlled indoor conditions for that building and make no outdoor
forecast request. Other locations cannot inherit the roof based on name alone. This does not
rewrite the college provider receipt or modify any weather-adjustment/model-input function.
