# CFB reader freshness after source recovery

Base: `6613dc6af923e4f7be2d80fa7f312788bbb434cd` (deployed PR #1196).

Live verification confirmed four recovered future FCS price sets and exact
Mercer locked-record preservation. Stephen F. Austin's reader shows the genuine
DraftKings spread history from -9.5 to -11.5 after reload. However, first opening
Youngstown State from that same fresh board returned an older cached reader
(-109 / total 61.5 instead of the board's -114 / total 63.5).

The existing Next `unstable_cache` can return an expired entry while revalidating
in the background. Its sixty-second revalidation is not a maximum returned age.
The repair stamps each compressed compact-snapshot read and checks elapsed read
age before returning it. Expired, future/invalid-clock, corrupt or null entries
read the authoritative stored publication. Same-instance foreground recovery is
coalesced by season; valid warm entries perform no additional database query.

This is member transport only: preserve the existing compression size bound,
all original quote observation times, grades, probabilities, projections and
legacy locked fields. No new provider request, prediction, writer, cron or lease.
No global cache-component migration is required by this narrow repair.

Qualification: executable oversized fixture roundtrip plus stale-entry/recovery
controls, exact original-lock precedence, reader integration test, affected CFB
production tests, model gate, TypeScript and full production build. Publish only
through the protected fresh-main PR workflow, then verify the actual live
reader/board tuple and T-60 snapshots. The separate Navy upstream orientation
incident remains outside this cache repair.
