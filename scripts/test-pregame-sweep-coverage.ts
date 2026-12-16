import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planPregameSweepCoverage, PREGAME_SWEEP_COVERAGE_RELEASE } from "../lib/cron/pregameSweepCoverage";
import { currentSlateDate } from "../lib/dates/slateDate";
import type { PregameCoverageWindow } from "../lib/cron/pregameSweepCoverage";

async function main() {
  const cron = JSON.parse(readFileSync("vercel.json", "utf8")).crons.filter(
    (entry: { path: string }) => entry.path.startsWith("/api/cron/pregame-sweep"),
  );
  assert.deepEqual(cron, [{ path: "/api/cron/pregame-sweep?lockOnly=true", schedule: "* * * * *" }]);
  // Every minute of both winter/summer UTC days has exactly one invocation.
  for (const day of ["2026-12-16", "2026-07-16"]) {
    for (let minute = 0; minute < 1440; minute++) {
      const now = new Date(`${day}T00:00:00Z`);
      now.setUTCMinutes(minute);
      let reads = 0;
      const date = currentSlateDate("nba", now);
      const plan = await planPregameSweepCoverage({ now, date, sports: ["nba", "nhl"], lockOnly: true,
        dryRun: false, gateActive: true, explicitDate: false,
        lookup: async () => { reads++; return { dates: [date], complete: true }; },
      });
      assert.equal(plan.skip, false);
      assert.ok(plan.dates.includes(date));
      assert.equal(reads, now.getUTCHours() >= 3 && now.getUTCHours() < 14 ? 1 : 0);
    }
  }
  const now = new Date("2026-12-16T03:00:00Z");
  const base = { now, date: "2026-12-15", sports: ["nba"] as const, lockOnly: true,
    dryRun: false, gateActive: true, explicitDate: false };
  let seen: PregameCoverageWindow | undefined;
  const denver = await planPregameSweepCoverage({ ...base, lookup: async (window) => {
    seen = window; return { dates: ["2026-12-15"], complete: true };
  } });
  assert.deepEqual(denver.dates, ["2026-12-15"]);
  assert.equal(seen?.through, "2026-12-16T04:00:00.000Z", "DEN–POR enters T60 at 03:00 UTC");
  assert.equal(seen?.from, "2026-12-16T02:00:00.000Z");
  assert.deepEqual(seen?.sports, ["nba"]);
  for (const clock of ["2026-12-16T04:30:00Z", "2026-07-16T03:30:00Z"]) {
    const midnight = new Date(clock);
    const date = currentSlateDate("nba", midnight);
    const next = currentSlateDate("nba", new Date(midnight.getTime() + 3_600_000));
    assert.notEqual(date, next);
    const plan = await planPregameSweepCoverage({ ...base, now: midnight, date,
      lookup: async (window) => { assert.deepEqual(window.dates, [date, next]); return { dates: [next, date, next], complete: true }; },
    });
    assert.deepEqual(plan.dates, [date, next], "midnight uses each game's actual slate date");
  }
  for (const override of [{ lockOnly: false }, { dryRun: true }, { gateActive: false }, { explicitDate: true }]) {
    const plan = await planPregameSweepCoverage({ ...base, ...override,
      lookup: async () => { throw new Error("must not probe manual/gated/read-only paths"); },
    });
    assert.equal(plan.reason, "explicit_or_read_only_run");
    assert.deepEqual(plan.dates, [base.date]);
  }
  const empty = await planPregameSweepCoverage({ ...base, lookup: async () => ({ dates: [], complete: true }) });
  assert.equal(empty.skip, true);
  const noSports = await planPregameSweepCoverage({ ...base, sports: [], lookup: async () => { throw new Error("no sports"); } });
  assert.equal(noSports.reason, "no_active_sports");
  for (const lookup of [
    async () => { throw new Error("database unavailable"); },
    async () => ({ dates: [], complete: false }),
    async () => ({ dates: [null], complete: true }),
    async () => ({ dates: ["1900-01-01"], complete: true }),
  ]) {
    const plan = await planPregameSweepCoverage({ ...base, lookup });
    assert.equal(plan.skip, false, "lookup uncertainty must fail open to the authoritative sweep");
    assert.equal(plan.reason, "fixture_lookup_unavailable");
    assert.deepEqual(plan.dates, [base.date]);
  }
  assert.match(PREGAME_SWEEP_COVERAGE_RELEASE, /2026_12_16_r1_all_utc/);
  console.log("PASS full UTC minute coverage, DEN T60 regression, winter/summer midnight, bounded probe and failure recovery");
}
void main().catch((error) => { console.error(error); process.exitCode = 1; });
