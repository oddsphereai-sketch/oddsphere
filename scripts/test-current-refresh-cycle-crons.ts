import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  assessSlateCyclePostludeBudget,
  buildSlateCyclePostludeTiming,
  SLATE_CYCLE_MARKET_INTELLIGENCE_BUDGET_MS,
  SLATE_CYCLE_RESPONSE_SNAPSHOT_BUDGET_MS,
  SLATE_CYCLE_TIMEOUT_SAFETY_RESERVE_MS,
} from "../lib/cron/slateCyclePostludeBudget";

const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  crons?: Array<{ path?: string; schedule?: string }>;
};
const crons = vercel.crons ?? [];
const source = (path: string) => readFileSync(path, "utf8");
const scheduled = (path: string) => crons.some((cron) => cron.path === path);

assert.ok(scheduled("/api/cron/slate-cycle"), "cold slate-cycle is scheduled");
assert.ok(scheduled("/api/cron/slate-cycle?intraday=true"), "intraday slate-cycle is scheduled");
assert.ok(scheduled("/api/cron/lineup-watch"), "lineup-watch is scheduled");
assert.ok(scheduled("/api/cron/pregame-sweep?lockOnly=true"), "targeted lock sweep is scheduled");
assert.ok(scheduled("/api/cron/public-splits-observations-refresh"), "public-splits refresh is scheduled");
assert.ok(scheduled("/api/cron/tracking-refresh"), "tracking refresh is scheduled");
assert.ok(scheduled("/api/cron/wnba-daily-refresh"), "WNBA's gated three-day seed writer is scheduled");
assert.ok(scheduled("/api/cron/wnba-daily-refresh?intraday=true"), "WNBA's authoritative writer has a current-slate intraday mode");
assert.ok(scheduled("/api/cron/nba-daily-refresh"), "NBA's gated daily seed/ratings/lines writer is scheduled");
assert.ok(scheduled("/api/cron/nba-daily-refresh?intraday=true"), "NBA's authoritative writer has an intraday market refresh");
assert.ok(scheduled("/api/cron/nhl-daily-refresh"), "NHL's gated daily seed/lines/predictions writer is scheduled");
assert.ok(scheduled("/api/cron/nhl-daily-refresh?intraday=true"), "NHL's authoritative writer has an intraday market refresh");
assert.ok(scheduled("/api/cron/mlb-player-props-refresh"), "fast Player Props refresh is scheduled");
assert.ok(scheduled("/api/cron/mlb-player-props-refresh?full=true"), "full Player Props refresh is scheduled");
assert.ok(scheduled("/api/cron/mlb-player-props-settlement"), "Player Props settlement is scheduled");

for (const legacy of ["/api/cron/midday-refresh", "/api/cron/afternoon-refresh", "/api/cron/evening-refresh"]) {
  assert.equal(scheduled(legacy), false, `${legacy} is not a competing scheduled writer`);
}

for (const path of [
  "app/api/cron/slate-cycle/route.ts",
  "app/api/cron/lineup-watch/route.ts",
  "app/api/cron/pregame-sweep/route.ts",
  "app/api/cron/public-splits-observations-refresh/route.ts",
  "app/api/cron/mlb-player-props-refresh/route.ts",
]) {
  const body = source(path);
  assert.match(body, /leaseGroup:\s*["']prediction_pipeline["']/, `${path} uses the shared prediction lease`);
  assert.match(body, /requireLease:\s*true/, `${path} requires the shared prediction lease`);
}

const slateCycleSource = source("app/api/cron/slate-cycle/route.ts");
assert.match(slateCycleSource, /export const maxDuration = 300/, "slate-cycle retains its five-minute platform duration");
assert.match(slateCycleSource, /SLATE_CYCLE_MARKET_INTELLIGENCE_BUDGET_MS \+\s*SLATE_CYCLE_RESPONSE_SNAPSHOT_BUDGET_MS/, "the first boundary budgets both postlude stages");
assert.match(slateCycleSource, /requiredWorkMs: SLATE_CYCLE_RESPONSE_SNAPSHOT_BUDGET_MS/, "the route recomputes its budget before snapshot publication");
assert.match(slateCycleSource, /refreshDailyEdgeResponseSnapshot/, "slate cycle republishes Daily Edge when budget remains");
assert.match(slateCycleSource, /insufficient_time_after_core_orchestrator/, "slow core deferral is explicit");
assert.match(slateCycleSource, /insufficient_time_after_market_intelligence/, "snapshot budget is rechecked after MI-v2");
assert.match(slateCycleSource, /postlude_timing/, "postlude elapsed and deferred telemetry is returned");

const fullPostludeWorkMs =
  SLATE_CYCLE_MARKET_INTELLIGENCE_BUDGET_MS +
  SLATE_CYCLE_RESPONSE_SNAPSHOT_BUDGET_MS;
const exactFullBudget = assessSlateCyclePostludeBudget({
  routeStartedAtMs: 0,
  nowMs: 210_000,
  requiredWorkMs: fullPostludeWorkMs,
});
assert.equal(exactFullBudget.remainingMs, 90_000, "full postlude exact boundary retains 90 seconds");
assert.equal(exactFullBudget.canRun, true, "full postlude runs at the exact 90-second boundary");
assert.equal(
  assessSlateCyclePostludeBudget({
    routeStartedAtMs: 0,
    nowMs: 210_001,
    requiredWorkMs: fullPostludeWorkMs,
  }).canRun,
  false,
  "full postlude defers one millisecond below the 90-second boundary",
);

const exactSnapshotBudget = assessSlateCyclePostludeBudget({
  routeStartedAtMs: 0,
  nowMs: 255_000,
  requiredWorkMs: SLATE_CYCLE_RESPONSE_SNAPSHOT_BUDGET_MS,
});
assert.equal(exactSnapshotBudget.remainingMs, 45_000, "post-MI snapshot exact boundary retains 45 seconds");
assert.equal(exactSnapshotBudget.canRun, true, "post-MI snapshot runs at the exact 45-second boundary");
assert.equal(
  assessSlateCyclePostludeBudget({
    routeStartedAtMs: 5_000,
    nowMs: 4_000,
    requiredWorkMs: fullPostludeWorkMs,
  }).elapsedMs,
  0,
  "backward wall-clock skew cannot create negative elapsed time",
);

const completedStage = { status: "completed" as const, elapsed_ms: 22_000, deferred_reason: null };
const deferredStage = {
  status: "deferred" as const,
  elapsed_ms: 0,
  deferred_reason: "insufficient_time_after_market_intelligence",
};
const timing = buildSlateCyclePostludeTiming({
  routeStartedAtMs: 0,
  nowMs: 270_000,
  budgetAfterCore: exactFullBudget,
  marketIntelligenceV2: completedStage,
  responseSnapshot: deferredStage,
});
assert.deepEqual(
  timing,
  {
    max_duration_ms: 300_000,
    core_elapsed_ms: 210_000,
    remaining_after_core_ms: 90_000,
    required_remaining_after_core_ms: 90_000,
    safety_reserve_ms: SLATE_CYCLE_TIMEOUT_SAFETY_RESERVE_MS,
    market_intelligence_v2: completedStage,
    response_snapshot: deferredStage,
    total_elapsed_ms: 270_000,
    remaining_at_return_ms: 30_000,
  },
  "postlude telemetry derives exact core, stage, total, and remaining timing",
);
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/nba-daily-refresh?intraday=true").map((cron) => cron.schedule),
  ["12 6-10,12 * * *", "12,42 0-5,13-23 * * *"],
  "NBA refreshes hourly before the member day and every 30 minutes through its active market window",
);
assert.match(source("app/api/cron/lineup-watch/route.ts"), /refreshDailyEdgeResponseSnapshot/, "lineup changes republish Daily Edge");
assert.match(source("app/api/cron/pregame-sweep/route.ts"), /refreshDailyEdgeResponseSnapshot/, "locks republish Daily Edge");
assert.match(source("app/api/cron/public-splits-observations-refresh/route.ts"), /refreshDailyEdgeResponseSnapshot/, "split changes republish Daily Edge");
assert.match(source("app/api/cron/public-splits-observations-refresh/route.ts"), /runScheduledMarketIntelligenceV2Collection/, "split refresh runs the provenance-qualified Owls observation collector");
const captureOrder = source("app/api/cron/public-splits-observations-refresh/route.ts").match(/const SPORTS: Sport\[\] = (\[[^;]+\]);/)?.[1];
assert.ok(captureOrder, "the existing collector has an explicit sport order");
assert.deepEqual(JSON.parse(captureOrder), ["cbb", "mlb", "wnba", "nhl", "nba", "nfl", "cfb", "soccer"],
  "CBB captures before its member refresh; all eight sports run once and retain their released relative order");
assert.match(source("app/api/cron/public-splits-observations-refresh/route.ts"), /\["nba", "nfl", "cfb", "cbb"\]\.includes\(sport\)/, "weekly and rolling sports use the bounded seven-day capture window");
assert.doesNotMatch(source("app/api/cron/public-splits-observations-refresh/route.ts"), /includeSharpApiHistory:\s*true/, "active split refresh does not restore SharpAPI history calls");
assert.match(source("lib/services/marketIntelligenceV2/shadowSync.ts"), /path:\s*["']\/events["']/, "Sharp recovery discovers event IDs independently of the league split snapshot");
assert.match(source("app/api/cron/tracking-refresh/route.ts"), /refreshTrackingResponseSnapshot/, "tracking cron republishes member Tracking");
assert.match(source("app/api/cron/mlb-player-props-refresh/route.ts"), /refreshMlbPropsBoard/, "Player Props has one canonical board refresh");

const coldSlateSchedules = crons.filter((cron) => cron.path === "/api/cron/slate-cycle").map((cron) => cron.schedule);
assert.deepEqual(coldSlateSchedules, ["5 10-12 * * *"], "MLB full follow-up cycles remain staggered after the rollover seed");
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/slate-cycle?rollover=true").map((cron) => cron.schedule),
  ["5 7,8 * * *"],
  "MLB receives two UTC opportunities while the route admits only the one that is 03:05 ET",
);
assert.match(source("app/api/cron/slate-cycle/route.ts"), /isMlbRolloverSeedWindow/, "MLB rollover seed is DST-gated in the route");
assert.match(source("app/api/cron/slate-cycle/route.ts"), /incomplete_member_pipeline/, "an incomplete MLB cycle cannot replace the ready member snapshot");
assert.match(source("app/api/cron/slate-cycle/route.ts"), /shouldPublishOfficialEmptyMlbRollover/, "an authoritative MLB off-day publishes the exact-date empty rollover snapshot");
assert.match(source("app/api/cron/slate-cycle/route.ts"), /MLB_DAILY_REFRESH_SCHEDULE_RELEASE/, "MLB exposes its immutable official-empty rollover schedule release");
assert.ok(crons.some((cron) => cron.path === "/api/cron/tracking-refresh" && cron.schedule === "33 * * * *"), "Tracking publishes hourly");
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/wnba-daily-refresh").map((cron) => cron.schedule),
  ["23 11 * * *"],
  "WNBA performs one staggered three-day seed each day",
);
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/wnba-daily-refresh?intraday=true").map((cron) => cron.schedule),
  ["23 4-10,12 * * *", "23,53 0-3,13-23 * * *"],
  "WNBA refreshes the current slate hourly overnight and every 30 minutes in the active window",
);
assert.match(source("app/api/cron/wnba-daily-refresh/route.ts"), /intraday \? \[0\] : \[0, 1, 2\]/, "WNBA separates the daily future seed from current-slate volatile work");
assert.match(source("app/api/cron/wnba-daily-refresh/route.ts"), /wnba_daily_refresh_schedule_2026_11_29_r3_empty_slate_history_guard/, "WNBA exposes its empty-slate historical-load guard release");
assert.match(source("app/api/cron/wnba-daily-refresh/route.ts"), /OWLS_INSIGHT_API_KEY/, "WNBA active refresh requires Owls rather than SharpAPI");
assert.doesNotMatch(source("app/api/cron/wnba-daily-refresh/route.ts"), /SHARPAPI_KEY/, "WNBA active refresh no longer depends on the cancelled SharpAPI credential");
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/nba-daily-refresh").map((cron) => cron.schedule),
  ["30 11 * * *"],
  "NBA has one staggered daily stable-input refresh; the route's exact env gate controls writes",
);
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/nhl-daily-refresh?intraday=true").map((cron) => cron.schedule),
  ["18 6-11 * * *", "48 10 * * *", "18,48 0-5,12-23 * * *"],
  "NHL adds bounded 06:48 and 07:18 ET rollover retries before the full daily refresh",
);
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /intraday \? "intraday_market" : "daily_full"/, "NBA separates lightweight market refreshes from the full ratings scrape");
assert.match(source("app/api/cron/nhl-daily-refresh/route.ts"), /intraday \? "intraday_market" : "daily_full"/, "NHL separates lightweight market refreshes from the full stats scrape");
assert.deepEqual(
  crons.filter((cron) => cron.path === "/api/cron/nhl-daily-refresh").map((cron) => cron.schedule),
  ["47 11 * * *"],
  "NHL's sole daily stats refresh starts after the quarter-hour split publisher releases the shared lease",
);
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /process\.env\[NBA_CRON_ENV\] !== "true"/, "NBA refresh remains fail-closed behind its runtime gate");
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /refreshDailyEdgeResponseSnapshot/, "NBA publishes the prepared date-keyed member snapshot");
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /leaseGroup:\s*"prediction_pipeline"/, "NBA snapshot publication shares the sport prediction lease");
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /requireLease:\s*true/, "NBA snapshot publication requires the shared lease");
assert.match(source("app/api/cron/nhl-daily-refresh/route.ts"), /process\.env\[NHL_CRON_ENV\] !== "true"/, "NHL refresh remains fail-closed behind its runtime gate");
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /nba_daily_refresh_schedule_2026_11_11_r26_two_phase_priority/, "NBA refresh exposes its released two-phase-priority schedule");
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /season:\s*season - 1[\s\S]*skipFetchWhenRegularSeasonComplete:\s*true/, "NBA full refresh recovers an incomplete prior-season ratings pack once");
assert.match(source("app/api/cron/nba-daily-refresh/route.ts"), /futureWindowPartial:\s*partial && snapshotBlockers\.length === 0/, "future-window quote gaps remain visible without suppressing a complete current NBA slate");
assert.match(source("app/api/cron/nhl-daily-refresh/route.ts"), /nhl_daily_refresh_schedule_2026_11_01_r15_stats_lease_recovery/, "NHL refresh exposes its stats lease-recovery release");
assert.match(source("app/api/cron/nhl-daily-refresh/route.ts"), /leaseRetryMaxWaitMs:\s*intraday \? 0 : 60_000/, "the once-daily stats run retries short contention without multiplying intraday work");
assert.ok(crons.some((cron) => cron.path === "/api/cron/pregame-sweep?lockOnly=true" && cron.schedule?.startsWith("* ")), "lock sweep runs every minute while remaining targeted");
assert.ok(crons.some((cron) => cron.path === "/api/cron/public-splits-observations-refresh" && cron.schedule === "*/15 11-12 * * *"), "split recovery starts at 07:00 ET");
assert.ok(
  crons.some((cron) => cron.path === "/api/cron/public-splits-observations-refresh" && cron.schedule === "20 4-10 * * *"),
  "canonical split and price evidence cannot go stale during the NBA overnight hourly refresh window",
);
assert.match(source("app/api/cron/pregame-sweep/route.ts"), /leaseRetryMaxWaitMs:\s*!dryRun && gateActive \? 20_000/, "lock sweep briefly waits for the shared lease before deferring");
assert.match(source("app/lab/hooks/useDailyEdge.ts"), /refreshIntervalMs = 60_000/, "an open member board observes a newly published lock within a minute");

console.log("PASS current refresh-cycle schedules use the authoritative leased writers and republish member snapshots");
