# Approved separate CBB pre-lock source charts

Base: 439f999974219d990f541cf5dadabbc5690443c1 (retention repair #1181).

The owner authorized showing the missing locked-game charts after the explicit
request to attach verified pre-lock source history separately while preserving
all originals. Scope: Iowa spread; East Texas A&M–Lamar total;
Mercyhurst–Coppin State total and spread; FDU–Fordham total.

The five original market charts contain one source quote each. The canonical
collector nevertheless retained 277 selected-side receipts before the scheduled
23:00 UTC lock boundary, including source timestamps, fetch and insert timestamps,
source event IDs and original raw-payload hashes. Their exact corresponding
locked records are SHA-256 pinned. Four full-record hashes were rechecked after
the forward retention repair and remained unchanged.

Add separate historical source charts, retrieved after lock, alongside the
literal legacy chart. Do not mutate the stored record, prediction, price, grade,
stake, odds/line trail or original archive, and never merge historical source
prices into the original curve. Keep only the locked exact threshold on the
price chart; show all real point changes on the separate numeric line axis.
Mercyhurst total has only one actual observation at 128.5: its earlier 132.5/129.5
quotes belong to line history, not a fabricated 128.5 price curve. No claimed
provider opener, model change, provider request, cron or writer is introduced.

Fail closed on an unapproved game/market, changed original payload, matchup,
start/lock clock, source event, book, selection, line, raw hash or source clock.
Existing writer immutability and literal locked-reader precedence remain required.
Focused source/render regressions cover all five approvals; verify each against
its actual original and confirm live Iowa history after the protected release.
