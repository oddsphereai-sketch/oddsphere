# NFL reader passing outcomes — December 23, 2026

Production base: `fb330daf046c2fc2a77f4b5a6fbececa3705b9fc`.

The projected-QB reader selected Tanner McKee's five regular-season passing games correctly: 128 attempts, 81 completions, 704 yards and 46 rushing yards. Three older season-state rows lacked passing TD/INT fields. Summing only the two populated rows displayed `0 / 1` beside the full five-game sample. The provider's exact player/game logs and the Eagles' official 2026 game log confirm the complete sample is **2 TD / 3 INT**. The yards/game (140.8), completion percentage (63.3%) and yards/attempt (5.5) already match those five games.

This change affects descriptive NFL Stats only. For unlocked forecasts, the reader can fill absent TD/INT counters for the literal projected quarterbacks from a bounded, cached player-season GET receipt (at most two exact player IDs, two 100-row pages, 15-minute shared reader Data Cache). A final regular-season game already in the season context, exact player ID/name/team/date, and identical attempts/completions/yards are required. Preseason, other players, post-cutoff data, changed passing lines and conflicting duplicate receipts cannot supply a counter. Existing counters are never overwritten. Provider failure leaves the available reader data intact, and partial TD/INT sums are no longer shown as complete totals.

The cards also show passing attempts explicitly and label Last 5, Last 10 and season samples correctly. Locked historical cards retain their original rendering and original source precedence. No durable season state, feature bundle, forecast, model input, grade, stake, lock, tracking record, writer, lease or model release is modified. The reader's existing original-game hash check remains in force.

Validation: real five-game McKee fixture; all three markets and three sample windows; exact identity/season/final/clock checks; missing-only fields; duplicate and changed-line rejection; source/DTO immutability; literal locked reader precedence; actual production loader GET-only integration and cached repeat requests; quarterback-context tests; 42 captured reader market views; provider-attribution regression; production TypeScript and focused ESLint.

Repository-wide TypeScript also reports a pre-existing excess-property error in `scripts/test-reader-customer-attribution.tsx` (`note` on a test fixture); the production TypeScript configuration passes. `test-reader-polish.tsx` has an existing fictional-copy assertion failure, reproduced unchanged at the starting production base. Neither unrelated baseline issue is altered here.

Staging caught the distinction between the development capture loader and the production member-stats loader. Both now use the same pure missing-outcome verifier; the integration regression imports `lib/services/dailyEdge/reader/sportStats.ts`, the module used by `/api/lab/reader-stats`.
