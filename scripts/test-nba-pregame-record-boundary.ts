import {NBA_NATIVE_TOTAL_RELEASE} from '../lib/automodel/nba/nbaNativeTotal';
import { attachMockNbaAtomicRecordRpc } from "./fixtures/nba/mockAtomicRecordRpc";
import { NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_MODEL_RELEASE } from "../lib/automodel/nba/nbaJointEvidence";
import { NBA_TOTAL_RELIABILITY_RELEASE } from "../lib/automodel/nba/nbaTotalReliability";
import { NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from "../lib/automodel/nba/nbaChampionRuntime";
import { NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE } from "../lib/automodel/nba/nbaNativeMarginState";
import { assertNbaPaceOvertimeTotalMember } from "../lib/services/nba/nbaPaceOvertimeTotalMember";
import { NBA_PREDICTION_RECORD_WRITER_RELEASE, nbaRecordAuthoringFailure } from "../lib/services/nba/nbaPredictionRecordAuthoring";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { NBA_PREDICTION_RECORD_RELEASE } from "../lib/automodel/nba/nbaChampionRuntime";
import { assertNbaConditionalMarginMember } from "../lib/services/nba/nbaConditionalMarginMember";
import { assertNbaPriceAwareTotalMember } from "../lib/services/nba/nbaPriceAwareTotalMember";

type Row = Record<string, unknown>;
type Result = { insertedCount: number; updatedCount: number; skippedLocked: number; errors: unknown[] };
const tip = "2026-12-05T20:00:00Z";
const compiled = ts.transpileModule(readFileSync("lib/services/nba/buildNbaPredictionRecords.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

async function scenario(options: {
  now?: string; source?: string; tip?: string | null; existing?: boolean; locked?: boolean;
  missingMarket?: boolean; deferLock?: boolean; finishPipelineAfterTip?: boolean; crossDuringPlanning?: boolean; unpriced?: boolean; unpricedCompanion?:boolean;
}) {
  let clock = Date.parse(options.now ?? "2026-12-05T18:00:00Z");
  class TestDate extends Date {
    constructor(value?: string | number) { super(value ?? clock); }
    static now() { return clock; }
  }
  const intel = {
    pick_side: "home", grade: "lean", consensus_line: -3.5,
    current_price: { sportsbook: "fanduel", odds_american: -110 as number|null },
    effective_confidence: 56, model_prob_on_pick: .56, market_no_vig_prob_pick: .5,
    opp_ev_percentage_pick: 3, rationale: [], fair_reference_books: [], fair_reference_mode: "paired",
  };
  const game = {
    game_external_id: 123, home_abbr: "ATL", away_abbr: "BOS",
    tip_iso_utc: options.tip === undefined ? tip : options.tip,
    projection: { home_score: 113, away_score: 109, total: 222, spread_home: 4 },
    intelligence: {
      sources: { has_lines: true, has_splits: false, has_opportunities: false, limited_book_coverage: false, book_count: 3 },
      ml: { ...intel, consensus_line: null }, spread: intel, total: { ...intel, pick_side: options.missingMarket ? null : "under", consensus_line: 224.5 },
    },
    grounding_audit: {},
  };
  if(options.unpriced){
    for(const key of ['ml','spread','total'] as const)game.intelligence[key].current_price={sportsbook:'',odds_american:null};
    Object.assign(game.grounding_audit,{total_calibration:{release:NBA_NATIVE_TOTAL_RELEASE,status:'unavailable'}});
  }
  const companion=structuredClone(game);companion.game_external_id=124;
  for(const key of ['ml','spread','total'] as const)companion.intelligence[key].current_price={sportsbook:'',odds_american:null};
  Object.assign(companion.grounding_audit,{total_calibration:{release:NBA_NATIVE_TOTAL_RELEASE,status:'unavailable'}});
  const originals: Row[] = options.existing ? ["moneyline", "spread", "total"].map((market, index) => ({
    id: index + 1, game_id: 10, market, model_version: "legacy",
    locked_at: options.locked ? "2026-12-05T17:00:00Z" : null,
    snapshot_json: { original: index }, pick: "original", line_value: 123,
  })) : [];
  const before = JSON.stringify(originals);
  let mutations = 0, captures = 0;
  const writes: Row[] = [];
  const db = {
    from(table: string) {
      assert.equal(table, "prediction_records");
      let payload: Row | null = null, inserted: Row[] | null = null, id = -1, guarded = false;
      const query = {
        select() { return query; },
        eq(key: string, value: unknown) { if (key === "id") id = Number(value); return query; },
        is(key: string, value: unknown) { assert.equal(key, "locked_at"); assert.equal(value, null); guarded = true; return query; },
        insert(rows: Row[]) { inserted = rows; mutations++; return query; },
        update(row: Row) { payload = row; mutations++; return query; },
        then(resolve: (value: unknown) => unknown) {
          if (inserted) { writes.push(...structuredClone(inserted)); return Promise.resolve(resolve({ error: null, count: inserted.length })); }
          if (payload) {
            assert(guarded, "a raced lock must remain atomically protected");
            const row = originals.find(row => row.id === id)!;
            Object.assign(row, payload); writes.push(structuredClone(row));
            return Promise.resolve(resolve({ data: [{ id }], error: null }));
          }
          return Promise.resolve(resolve({ data: structuredClone(originals), error: null }));
        },
      };
      return query;
    },
  };
  attachMockNbaAtomicRecordRpc(db);
  const member = { external_id: 123, markets: Object.fromEntries(["moneyline", "first_inning", "total"].map(market => [market, { publicSplits: [], oddsTrail: [], lineTrail: [] }])) };
  const imports: Record<string, unknown> = {
    "../../automodel/nba/nbaJointEvidence": { NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_MODEL_RELEASE },
    "../../automodel/nba/nbaTotalReliability": { NBA_TOTAL_RELIABILITY_RELEASE },
    "../../automodel/nba/nbaNativeMarginState": { NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE },
    "./nbaPredictionRecordAuthoring": { NBA_PREDICTION_RECORD_WRITER_RELEASE, nbaRecordAuthoringFailure },
    "./nbaPaceOvertimeTotalMember":{assertNbaPaceOvertimeTotalMember},"./nbaPriceAwareTotalMember": { assertNbaPriceAwareTotalMember },
    "./nbaConditionalMarginMember": { assertNbaConditionalMarginMember },
    "../../automodel/nba/nbaConditionalMargin": { NBA_CONDITIONAL_MARGIN_RELEASE: "conditional-test" },
    "./buildNbaDailyEdgeAdapted": { buildNbaDailyEdgePipeline: async () => {
      if (options.finishPipelineAfterTip) clock = Date.parse(tip) + 1;
      return { nbaDto: { as_of: options.source ?? "2026-12-05T17:59:00Z", games: options.unpricedCompanion?[game,companion]:[game] }, dbIdByExternalId: new Map([[123, 10],[124,11]]) };
    } },
    "./adaptNbaToDailyEdgeResponse": { adaptNbaToDailyEdgeResponse: () => ({ games: options.unpricedCompanion?[member,{...member,external_id:124}]:[member] }) },
    "./nbaLockedMemberSnapshot": { buildNbaLockedMemberCapture: () => {
      captures++; if (options.crossDuringPlanning && captures === 3) clock = Date.parse(tip) + 1;
      return { original_capture: captures };
    } },
    "../../config/officialTrackingStart": { isPublicallyTracked: () => true, NBA_SPREAD_OFFICIAL_TRACKING_START: "2026-10-20" },
    "../../automodel/nba/nbaChampionRuntime": { NBA_PREDICTION_RECORD_RELEASE, NBA_TOTAL_RELIABILITY_MODEL_RELEASE },
    "../../automodel/nba/nbaPaceOvertimeTotal": { NBA_PACE_OVERTIME_TOTAL_RELEASE: "total-test" },
    "../../automodel/nba/nbaMarginResidualState": { NBA_MARGIN_CALIBRATION_RELEASE: "margin-test" },
  };
  const exports: Record<string, unknown> = {};
  vm.runInNewContext(compiled, { exports, require(name: string) { assert(Object.hasOwn(imports, name), name); return imports[name]; }, Date: TestDate, Map, Set, console });
  const result = await (exports.createNbaPredictionRecords as (options: unknown) => Promise<Result>)({
    slateDate: "2026-12-05", apply: true, launchDay: false, deferLock: options.deferLock, supabase: db,
  });
  return { result, mutations, writes, originals, before };
}

async function main() {
  const mixed=await scenario({unpricedCompanion:true});assert.equal(mixed.result.errors.length,0);assert.equal(mixed.result.insertedCount,3,'A no-price future game cannot block a complete priced sibling');
  for(const existing of [false,true]){
    const future=await scenario({existing,unpriced:true});assert.equal(future.result.errors.length,0);assert.equal(future.mutations,0);assert.equal(JSON.stringify(future.originals),future.before);
    const late=await scenario({existing,unpriced:true,now:tip});assert.equal(late.result.errors.length,3,'No-price admission cannot hide a missed pregame lock');
    if(existing){const locked=await scenario({existing:true,locked:true,unpriced:true});assert.equal(locked.result.skippedLocked,3);assert.equal(locked.mutations,0);assert.equal(JSON.stringify(locked.originals),locked.before);}
  }

  for (const existing of [false, true]) {
    for (const now of [tip, "2026-12-05T20:00:00.001Z", "2026-12-06T05:33:30Z"]) {
      for (const deferLock of [false, true]) {
        const s = await scenario({ existing, now, deferLock });
        assert.equal(s.mutations, 0, "neither the tracking writer nor sweep may author post-tip picks");
        assert.equal(JSON.stringify(s.originals), s.before, "missed-lock originals remain literal");
        assert.equal(s.result.errors.length, 3, "missing locks remain visible rather than silently becoming new forecasts");
      }
    }
    for (const extra of [
      { tip: null }, { tip: "invalid" }, { source: "invalid" },
      { source: tip }, { source: "2026-12-05T18:00:00.001Z" },
      { finishPipelineAfterTip: true }, { crossDuringPlanning: true },
    ]) {
      const s = await scenario({ existing, ...extra });
      assert.equal(s.mutations, 0); assert.equal(JSON.stringify(s.originals), s.before);
      assert(s.result.errors.length > 0);
    }
    const incomplete = await scenario({ existing, missingMarket: true });
    assert.equal(incomplete.mutations, 0, "one Held market cannot partially replace the other two stored captures");
    assert.equal(JSON.stringify(incomplete.originals), incomplete.before);
    assert(incomplete.result.errors.length > 0);
    const normal = await scenario({ existing });
    assert.equal(normal.result.errors.length, 0);
    assert.equal(normal.result.insertedCount + normal.result.updatedCount, 3);
    for (const row of normal.writes) {
      assert.equal(row.locked_at, null); assert.equal(row.odds_american, -110);
      assert.equal(row.play_grade, "lean"); assert.equal(row.model_probability, .56);
      assert.equal((row.snapshot_json as Row).nba_prediction_record_writer_release, NBA_PREDICTION_RECORD_WRITER_RELEASE);
    }
    const t60 = await scenario({ existing, now: "2026-12-05T19:30:00Z" });
    assert.equal(t60.result.errors.length, 0);
    for (const row of t60.writes) assert.equal(row.locked_at, "2026-12-05T19:30:00.000Z");
  }
  const legacy = await scenario({ existing: true, locked: true, now: "2026-12-06T05:33:30Z", source: "invalid", tip: null });
  assert.equal(legacy.mutations, 0); assert.equal(legacy.result.skippedLocked, 3);
  assert.equal(JSON.stringify(legacy.originals), legacy.before, "legacy locks win before new clock validation");
  console.log("NBA pregame writer boundary: actual insert/update/default-lock/deferred-lock paths refuse exact-tip, postgame, future/missing clocks and build/commit cutoff races; original locked/unlocked bytes and normal pregame prices/grades remain exact. Synthetic DB/pipeline only; zero providers or production writes.");
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
