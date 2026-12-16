import assert from "node:assert/strict";
import { mock } from "node:test";
import { supabase } from "../lib/db/supabase";
import { refreshLogger } from "../lib/services/refreshLogger";
import { GET } from "../app/api/cron/pregame-sweep/route";
import { pregameSweepSports } from "../lib/cron/pregameSweepSports";

async function main() {
  const savedEnv = { ...process.env };
  const RealDate = Date;
  let clock = RealDate.parse("2026-12-16T04:30:00Z");
  class FixedDate extends RealDate {
    constructor(value?: string | number | Date) { super(value === undefined ? clock : value instanceof RealDate ? value.getTime() : value); }
    static now() { return clock; }
  }
  globalThis.Date = FixedDate as DateConstructor;
  process.env.CRON_SECRET = "coverage-test";
  process.env.PREGAME_SWEEP_CRON_ACTIVE = "true";
  delete process.env.PREGAME_SWEEP_DRY_RUN;
  delete process.env.ODDSPHERE_CRONS_DISABLED;
  delete process.env.CRON_PREGAME_SWEEP_ENABLED;
  delete process.env.WNBA_PREGAME_SWEEP_ENABLED;
  const calls: Array<{ table: string; methods: Array<[string, unknown[]]> }> = [];
  const leases: Array<[string, Record<string, unknown>]> = [];
  let fixtureDates: Array<string | null> = [];
  let probeError = false;
  let expire = false;
  let completed = 0;
  const healthy = new Map<string, Date>();
  const logSports = new Map<number, string>();
  const request = (secret = "coverage-test") => new Request("https://example.test/api/cron/pregame-sweep?lockOnly=true", {
    headers: { authorization: `Bearer ${secret}` },
  });
  // No network is permitted anywhere in this real route integration test.
  mock.method(globalThis, "fetch", async () => { throw new Error("unexpected provider/database network call"); });
  mock.method(supabase, "from", (table: string) => {
    const call = { table, methods: [] as Array<[string, unknown[]]> }; calls.push(call);
    const query: unknown = new Proxy({}, { get: (_target, key) => {
      if (key === "then") return (resolve: (result: unknown) => unknown) => {
        const probe = call.methods.some(([name, args]) => name === "select" && args[0] === "slate_date");
        assert.equal(table, "games", "empty fixtures cannot read/write prediction or audit tables");
        return Promise.resolve(resolve({ data: probe ? fixtureDates.map((slate_date) => ({ slate_date })) : [],
          error: probe && probeError ? { message: "probe unavailable" } : null }));
      };
      return (...args: unknown[]) => {
        assert.ok(!["insert", "update", "upsert", "delete"].includes(String(key)), "no prediction/lock writes on empty candidates");
        call.methods.push([String(key), args]); return query;
      };
    } });
    return query;
  });
  mock.method(supabase, "rpc", async (name: string, args: Record<string, unknown>) => {
    leases.push([name, args]);
    assert.ok(["try_acquire_cron_job_lease", "release_cron_job_lease"].includes(name));
    assert.match(String(args.p_job_name), /^prediction_pipeline:(nba|nhl)$/);
    return { data: { acquired: true, lease_expires_at: new Date(clock + 360_000).toISOString() }, error: null };
  });
  const getHealthy = mock.method(refreshLogger, "getLastHealthyCompleted", async (_source: string, sport: string | null) => healthy.get(String(sport)) ?? null);
  mock.method(refreshLogger, "closeStaleRuns", async () => 0);
  mock.method(refreshLogger, "start", async (_source: string, sport: string | null) => {
    const id = logSports.size + 1; logSports.set(id, String(sport)); return id;
  });
  mock.method(refreshLogger, "complete", async (id: number) => {
    completed++;
    healthy.set(logSports.get(id)!, new Date());
    if (expire) clock += 55_000;
  });
  try {
    assert.equal((await GET(request("bad"))).status, 401);
    assert.equal(calls.length, 0, "auth precedes fixture read");
    process.env.ODDSPHERE_CRONS_DISABLED = "true";
    assert.equal((await (await GET(request())).json()).disabled, true);
    assert.equal(calls.length, 0, "global kill switch precedes probe");
    delete process.env.ODDSPHERE_CRONS_DISABLED;
    process.env.CRON_PREGAME_SWEEP_ENABLED = "false";
    assert.equal((await (await GET(request())).json()).disabled, true);
    assert.equal(calls.length, 0, "route kill switch precedes probe");
    delete process.env.CRON_PREGAME_SWEEP_ENABLED;
    const empty = await (await GET(request())).json();
    assert.equal(empty.reason, "no_nearby_fixtures");
    assert.equal(calls.length, 1);
    assert.equal(leases.length, 0);
    assert.equal(completed, 0, "empty added-hour checks write no refresh logs");
    assert.ok(calls[0].methods.some(([name, args]) => name === "limit" && args[0] === 200));
    assert.ok(calls[0].methods.some(([name, args]) => name === "abortSignal" && args[0] instanceof AbortSignal));
    fixtureDates = ["2026-12-15", "2026-12-16"];
    calls.length = 0;
    const dueResponse = await GET(request());
    const due = await dueResponse.json();
    assert.equal(dueResponse.status, 200);
    assert.equal(due.ok, true);
    assert.deepEqual(due.coverage.dates, fixtureDates);
    assert.deepEqual([...new Set(due.runs.map((run: { date: string }) => run.date))], fixtureDates);
    const sports = pregameSweepSports();
    assert.equal(due.runs.length, sports.length * 2);
    assert.ok(due.runs.every((run: { status: string; records_updated: number }) => run.status === "ok" && run.records_updated === 0));
    assert.equal(getHealthy.mock.calls.length, sports.length, "internal next slate bypasses only cadence guard; it acquires its own sport lease");
    assert.equal(leases.filter(([name]) => name === "try_acquire_cron_job_lease").length, sports.length * 2);
    assert.equal(leases.filter(([name]) => name === "release_cron_job_lease").length, sports.length * 2);
    for (const date of fixtureDates) assert.equal(calls.filter((call) => call.methods.some(([name, args]) => name === "eq" && args[0] === "slate_date" && args[1] === date)).length, sports.length);
    const acquisitions = leases.length;
    const duplicate = await (await GET(request())).json();
    assert.ok(duplicate.runs.every((run: { status: string }) => run.status === "skipped"));
    assert.equal(leases.length, acquisitions, "an independent duplicate cannot bypass cadence for either slate");
    healthy.clear();
    probeError = true;
    const recovered = await (await GET(request())).json();
    assert.equal(recovered.coverage.reason, "fixture_lookup_unavailable");
    assert.equal(recovered.runs.length, sports.length * 2, "probe failure cannot hide due slate work");
    probeError = false;
    healthy.clear();
    expire = true;
    const deferredResponse = await GET(request());
    const deferred = await deferredResponse.json();
    assert.equal(deferredResponse.status, 503, "remaining slate must retry rather than claim full success");
    assert.equal(deferred.ok, false);
    assert.deepEqual(deferred.coverage.deferred_dates, ["2026-12-15", "2026-12-16"]);
    assert.equal(deferred.partial, true);
    console.log("PASS real pregame route auth, no-fixture zero writes/network, indexed bounded read, two slate leases, failure recovery and deadline retry");
  } finally {
    mock.restoreAll(); globalThis.Date = RealDate;
    for (const key of Object.keys(process.env)) if (!(key in savedEnv)) delete process.env[key];
    Object.assign(process.env, savedEnv);
  }
}
void main().catch((error) => { console.error(error); process.exitCode = 1; });
