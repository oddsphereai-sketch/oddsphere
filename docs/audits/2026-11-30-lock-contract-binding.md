# Lock-time contract binding

Base: `8189f34f11d815504bced11f696546234b095785`.
Continuation of the owner's request to keep every recorded Kalshi chart visible
and frozen at lock. The natural November30 NBA lock exposed DEN–DET spread
without an exact tuple receipt after the selected line changed. Yesterday's
NO–CIN Total had the same gap. Falling back to the rolling live feed could lose
that history later even when actual pre-lock contract quotes were retained.

`frozen_chart_contract_2026_11_30_r1_recorded_selection` reads the original exact
receipt first. Only when it has no market, find an actual same-event/start/team
pair/kind/direction receipt captured before lock. Require source timestamps not
later than capture, and an actual contract label within two points of the locked
line. Moneyline receipts already retain both original outcomes; a newly selected
side must exist in that original receipt. No price inversion, recomputation,
relabeled contract, synthetic observation or newly downloaded quote is added.

Return that receipt unchanged and flag the view as a separately recorded
contract. Display release r4 identifies it as a recorded pre-lock nearby contract
and separately states the locked sportsbook selection. Preserve any push-adjusted
qualification. Existing exact receipts and all stored member and auxiliary values
keep precedence. The original missing exact-selection capture is not claimed to
have existed; the available real contract stays frozen at its real quote time.

No model/input/output, grade, stake, writer, cadence, request or lease changes.
Zero same-input actionable promotions/demotions or board-count changes. Validate
the actual first-at-lock cases and negative source/identity/time/selection/line
controls, frozen route and writer/reader immutability, full chart/model safety,
type/lint/build, fresh-main/no-overlap/protected PR and actual production/ordinary
collector proof. Verify the formerly live-fallback NBA spread now exposes its
actual archived capture and retains its curve after reload.
