import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { NbaDailyEdgeDto, NbaDailyEdgeGameDto } from "../lib/services/nba/buildNbaDailyEdgeDto";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";
import { adaptNbaToDailyEdgeResponse } from "../lib/services/nba/adaptNbaToDailyEdgeResponse";
import { NBA_PREDICTION_RECORD_WRITER_RELEASE } from "../lib/services/nba/nbaPredictionRecordAuthoring";
import { applyNbaLockedMemberSnapshotPrecedence, applyNbaRetainedPregameSnapshotPrecedence, buildNbaLockedMemberCapture } from "../lib/services/nba/nbaLockedMemberSnapshot";

const tip = "2026-12-05T20:00:00Z";
const stored = {
  game_external_id: 123, matchup: "AWAY @ HOME", tip_iso_utc: tip,
  projection: { home_score: 110, away_score: 109, total: 219, spread_home: 1 },
  intelligence: { total: { pick_side: "under", model_prob_on_pick: .56, grade: "lean", consensus_line: 224.5 } },
} as unknown as NbaDailyEdgeGameDto;
const member = {
  id: "nba-123", external_id: 123, gameStartAt: tip, lockedAt: null, lockState: "still_unlocked",
  projected: { home: 110, away: 109 },
  predictions: { total: "UNDER 224.5" },
  markets: { total: { pick: "UNDER 224.5", modelProb: .56, currentPriceAmerican: -110, verdict: { key: "lean", label: "Lean" }, currentPriceObservedAt: "2026-12-05T18:00:00Z" } },
} as unknown as DailyEdgeGameDto;
const dynamic = { ...stored, projection: { home_score: 120, away_score: 119, total: 239, spread_home: 1 }, intelligence: { total: { pick_side: "over", grade: "best_angle" } } } as unknown as NbaDailyEdgeGameDto;
const snapshot = {
  ...buildNbaLockedMemberCapture({ gameDto: stored, memberGame: member }),
  nba_prediction_record_writer_release: NBA_PREDICTION_RECORD_WRITER_RELEASE,
  as_of: "2026-12-05T18:00:00Z",
};
const rows = ["moneyline", "spread", "total"].map(market => ({ game_id: 10, market, locked_at: null as string | null, snapshot_json: structuredClone(snapshot) }));
const before = JSON.stringify(rows);
const args = { games: [dynamic], dbIdByExternalId: new Map([[123, 10]]), rows, now: new Date("2026-12-05T20:05:00Z") };
const retained = applyNbaRetainedPregameSnapshotPrecedence(args);
assert.deepEqual(retained.games[0], stored);
const output = adaptNbaToDailyEdgeResponse({ as_of: args.now.toISOString(), slate_date_et: "2026-12-05", games: retained.games } as NbaDailyEdgeDto, { lockedMemberGamesByExternalId: retained.memberGamesByExternalId });
assert.deepEqual(output.games[0], { ...member, lockState: "missed" });
assert.equal(output.games[0].lockedAt, null, "never invent a lock timestamp");
assert.equal(JSON.stringify(rows), before, "reader leaves exact saved rows unchanged");
const pregame = applyNbaRetainedPregameSnapshotPrecedence({ ...args, now: new Date("2026-12-05T19:00:00Z") });
assert.equal(pregame.games[0], dynamic); assert.equal(pregame.memberGamesByExternalId.size, 0, "normal pregame market updates continue");
const oldRows = rows.map(row => ({ ...row, snapshot_json: { ...row.snapshot_json, nba_prediction_record_writer_release: "older-writer" } }));
assert.equal(applyNbaRetainedPregameSnapshotPrecedence({ ...args, rows: oldRows }).games[0], dynamic, "new semantics never reinterpret older unsealed history");
const locked = oldRows.map(row => ({ ...row, locked_at: "2026-12-05T19:00:00Z" }));
const lockedFirst = applyNbaLockedMemberSnapshotPrecedence({ ...args, rows: locked });
const lockedThenRetained = applyNbaRetainedPregameSnapshotPrecedence({ ...args, games: lockedFirst.games, rows: locked });
assert.deepEqual(lockedThenRetained.games, lockedFirst.games);
assert.equal(lockedThenRetained.memberGamesByExternalId.size, 0);
assert.deepEqual(lockedFirst.memberGamesByExternalId.get(123)?.markets, member.markets, "old locked price/probability/grade payload wins literally");
for (const invalid of [
  rows.slice(0, 2),
  rows.map(row => ({ ...row, snapshot_json: { ...row.snapshot_json, as_of: tip } })),
  rows.map(row => ({ ...row, snapshot_json: { ...row.snapshot_json, as_of: "invalid" } })),
  rows.map((row, index) => index ? row : { ...row, snapshot_json: { ...row.snapshot_json, as_of: "2026-12-05T17:00:00Z" } }),
  rows.map((row, index) => index ? row : { ...row, snapshot_json: { ...row.snapshot_json, nba_game_dto_at_capture: dynamic } }),
  rows.map((row, index) => index ? row : { ...row, snapshot_json: { ...row.snapshot_json, nba_daily_edge_game_at_capture: { ...member, external_id: 456 } } }),
]) assert.throws(() => applyNbaRetainedPregameSnapshotPrecedence({ ...args, rows: invalid }), /incomplete or inconsistent/);
const source = readFileSync("lib/services/nba/buildNbaDailyEdgeAdapted.ts", "utf8");
assert(source.indexOf("const retainedPregame =") > source.indexOf("const lockedMemberSnapshots ="));
assert.match(source, /rows: lockedRows, now: new Date\(\)/);
assert.match(source, /const games = \[\.\.\.retainedPregame.games/);
assert.equal(JSON.stringify(rows), before);
console.log("NBA retained pregame member: actual final adapter keeps original picks/prices/probabilities/grades after a missed future lock; honest null lock time, live pregame updates, exact legacy lock priority, incomplete/mixed/future capture refusal and zero stored mutations passed.");
