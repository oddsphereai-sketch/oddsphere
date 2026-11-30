# November 30 Kalshi chart visibility

Starting main: `1732d3b6792caa7c1686cc194391110bebda5365`.
Display release: `prediction_market_history_display_2026_11_30_r2_all_unlocked_sports`,
exported by `app/lab/lib/predictionMarketDisplay.ts` and exposed on rendered charts.

The live Celtics–Mavericks Dallas +2 reader displayed sportsbook-only history
despite 38 stored push-adjusted Kalshi candles and two current observations.
Caesars first quoted the selected +2 at 20:30:02.864 UTC; retained candles ended
at 17:45 UTC and current Kalshi observations began at 20:44:58.933 UTC. There
was no nonzero shared chart window. The existing standalone-history fallback
was enabled only for college basketball, college football and NFL.

The saved-feed sweep covered all nine boards. Today's 24 games had matching
contracts for all 72 primary markets (NBA 21, NHL 18, NFL 3, CBB 30); the other
five sports had no games today. The unlocked rendering replay found exactly
two suppressed charts: BOS–DAL spread and NO–SAC total. Both recover genuine
source history; none of today's unlocked matched markets remain suppressed.
Three already frozen NHL markets retain their existing reader semantics.

Enable that same fallback for all nine supported **unlocked** sports. Display
genuine Kalshi observations with their own timestamps and sportsbook history
separately when the sources lack a shared window. Real shared comparisons keep
their previous behavior. Missing contracts/history remain explicitly unavailable;
a single observation cannot manufacture a Kalshi trend. Nearby and push-adjusted
contract labels retain their exact existing meanings.

Every frozen sport policy remains exact, including auxiliary-receipt requirements
and lock ceilings. No writer, stored payload, model input/output, contract matching,
forecast, probability, grade, price, stake, source request, cadence or lease changes.
Model/calibration release identifiers remain unchanged; same-input actionable
promotions/demotions and board-count changes are zero. This is chart coverage,
not a claim of improved prediction accuracy. Rollback restores the prior unlocked
sport allowlist; no database rollback is needed.

Verification includes retained BOS–DAL source observations, all-sport visibility,
non-overlap and one-instant windows, shared-window parity, truthful missing-source
states, exact source timestamps, existing locked writer/reader precedence tests,
the full prediction-market suite, type/lint/build and model safety checks. Publish
through the fresh-main integration check and protected PR, then verify the actual
production commit and Dallas +2 live Kalshi curve and separate Caesars history.
