# Reader prediction-box polish

Starting production base:3862309f85c5574bd955d7b59c39a40292dd5302. Isolated branch:codex/reader-prediction-boxes-20261222, fast-forwarded to approved staginga9449140c before editing.

Only the reviewed reader's top prediction selector changes. Boxes use the existing grade palette (green Best Angle, sky Lean, indigo Watchlist, amber Caution and neutral No Play), with more padding/gap, larger prediction/grade text and separate probability placement. Selection retains the grade hue and adds a stronger border, inset top highlight and outer outline; keyboard focus has its own white outline. Text can wrap instead of truncating the pick. The three-column scoreboard structure remains intact on phones.

The existing gradeLabels opt-in scopes the presentation to the reviewed reader and matching homepage demo. Default reader markup is preserved; card, chart, header, forecast, grade, data/writer, opening behavior and locked-record semantics are unchanged.

The first hosted model suite exposed that the shared native reader is also imported directly by Node model tests, which do not load CSS modules. The styles therefore use the existing Tailwind pipeline through pure presentation tokens. No test loader or model contract is weakened to accommodate the UI change.

Validation: focused lint,263 exact DTOs including35 locked records,181 unchanged production functions,27 exact default header/identity comparisons and24 authored demo category checks pass. Local browser checks cover21 sport/category combinations at390px plus a320px narrow-phone check with one selected market and no detected box/page/dialog overflow. Desktop1280px boxes are140px high; phone boxes are at least132px high. The optimized webpack build including TypeScript passes. Hosted smoke checks follow publication to staging; production remains unchanged and PR1233 remains draft/unmerged.
