# Frozen Kalshi charts across sports

Base: `763174aaa1f465989f7e7b2421fd3f77f7d2c547`.
Owner request: charts must stay visible after lock and freeze with the game.
This explicitly extends the earlier unlocked-only visibility repair to existing
eligible frozen display receipts. Original locked member records and original
auxiliary quotes, probabilities, prices, timestamps and evidence stay exact.

Display release: `prediction_market_history_display_2026_11_30_r3_frozen_receipts`.
Retention release: `prediction_market_retention_2026_11_30_r3_all_sport_current_tuples`.
The original pre-lock archive namespace remains readable; changing it would
discard the existing frozen chart evidence.

All nine sports may render their recorded Kalshi history independently of a
sportsbook overlap, provided an exact identity/selection receipt was actually
captured before the authoritative lock timestamp. Existing two-source views and
stored locked sportsbook evidence keep precedence. Charts show the lock time
separately from the last actual quote time; no quote is stamped at a synthetic
lock boundary. The client uses the current authoritative game lock rather than
the old receipt-fetch clock and invalidates its unlocked cache key on lock.

The sole existing display collector still skips locked games and preserves their
receipts unchanged. Retention now protects every currently published tuple across
sports, using the existing CFB approach, inside the original 450/3000-row bounds
and 48 MB decoded ceiling. Capacity exhaustion fails the capture rather than
silently evicting a current game's frozen chart. No provider calls, timers,
writers, prediction inputs/outputs, grades, stakes or model releases change.
Same-input actionable promotions/demotions and board-count changes are zero.

Read-only current-board audit: 16 locked games, 48 markets; 47 have exact eligible
pre-lock receipts with real multi-point Kalshi history. Yesterday's NO–CIN Total
first selected Over 47.5 at its 17:08:39.356 UTC lock. The final chart receipt at
17:05:51.326 UTC selected Over 48. It cannot be relabeled as the missing locked
selection or claimed as its exact lock-time capture. Preserve this historical gap
and the original records. A market with no real contract/recorded history cannot
be guaranteed a fabricated Kalshi curve.

Tests cover all sports, desktop/mobile chart output, exact frozen receipt and
member payload precedence, post-lock refresh immutability, timestamp/identity/
selection refusals, unknown lock boundaries, transition cache isolation and
retention under capacity pressure. Run the full chart and model-safety suites,
type/lint/build, fresh-main/no-overlap/protected PR checks, then verify the actual
production release, real locked charts and unchanged stored receipt hashes.
