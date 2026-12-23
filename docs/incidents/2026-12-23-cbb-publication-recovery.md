# CBB publication recovery — December 23, 2026

Starting production base: `3f64954e71e3439348771a307743c78c528a278c`.

The scheduled CBB refresh failed before fixture sync with `CBB team 916 has a conflicting stored identity`. Canonical row 497590, created November 14, stored only `Golden Bears` as its display name. Current provider team 916 and exact fixture 10885154 independently report `WVU Tech Golden Bears`, away at Marshall, December 23 at 7pm Eastern. The stored fixture already points to those exact canonical team IDs. No current member-game snapshot exists for that fixture. No December 23 board was published; the reader correctly refused to present a stale prior-date board as current.

A bounded read-only audit of the eligible December 23–29 rolling slate found twelve exact canonical name mismatches (including WVU Tech). Each is independently verified against a fresh provider team receipt, an exact fixture receipt, and existing canonical fixture pointers; the checked-in incident manifest records these receipts. The incident-specific operator repairs **only** `teams.display_name` for those twelve exact canonical rows. All entries are preflighted before any write. It verifies both fresh provider receipts and the stored provider ID, old mascot/name, abbreviation, slug and missing location; a compare-and-set protects concurrent edits. It is dry-run by default and idempotent. It does not relax institutional identity matching, drop a fixture, rewrite member snapshots, update games, change model inputs/features from the provider, or write predictions, grades, stakes, calibration or tracking records. All other stored team metadata stays unchanged.

The numerical model and its sole prediction writer are unchanged: `cbb_member_pipeline_2026_12_16_r70_measured_d1_entrant`, under the shared sport-scoped `prediction_pipeline` lease. No model release bump applies to this display-metadata correction. Normal scheduled refresh remains the only forecast/publication path.

After protected PR merge, run the committed operator with existing credentials:

```sh
node --env-file=.env.local scripts/operator/repair-cbb-slate-display-names.mjs
node --env-file=.env.local scripts/operator/repair-cbb-slate-display-names.mjs --apply
```

Then verify a successful normal CBB refresh, today's fresh full-board snapshot, current model identifier, and actual live slate/reader on desktop and mobile. Do not declare recovery from the metadata write alone. NHL has no games today per owner confirmation and requires no change.
