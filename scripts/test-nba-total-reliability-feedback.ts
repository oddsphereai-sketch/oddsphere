import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { syntheticCompleteNativeMember } from "./fixtures/nba/completeNativeMemberR50";
import {
  NBA_TOTAL_RELIABILITY_AVAILABLE_BY, NBA_TOTAL_RELIABILITY_RELEASE,
  NBA_TOTAL_RELIABILITY_HEAD_HASH, initialNbaTotalReliabilityState,
  buildNbaTotalReliabilityReceipt, nbaTotalReliabilityHash,
} from "../lib/automodel/nba/nbaTotalReliability";
import type { NbaNativeTotalAudit } from "../lib/automodel/nba/nbaNativeTotal";
import bootstrapArtifact from "../lib/automodel/nba/modelArtifacts/nbaNativeTotalBootstrapR6.json";
import {
  loadNbaNativeTotalContext, persistNbaNativeTotalContext,
  NBA_NATIVE_TOTAL_FEEDBACK_KEY, NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY,
} from "../lib/services/nba/nbaNativeTotalFeedback";
import { NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, NBA_TOTAL_RELIABILITY_MODEL_RELEASE,
  readNbaTotalReliabilityContext, observeNbaTotalReliabilityGrade, finalizeNbaTotalReliabilityContext,
  type NbaReliabilityGradeRow } from "../lib/services/nba/nbaTotalReliabilityFeedback";

const sourceAt = new Date(Date.parse(NBA_TOTAL_RELIABILITY_AVAILABLE_BY) + 60000).toISOString();
const game = syntheticCompleteNativeMember(0, sourceAt), audit = structuredClone(game.grounding_audit!.total_calibration) as NbaNativeTotalAudit;
// A new, explicitly synthetic event; never reuse a real bootstrap game's ID.
game.game_external_id = 99001234;
audit.receipt.eventId = game.game_external_id;
audit.receipt.parent.source.gameId = game.game_external_id;
audit.parent.source.gameId = game.game_external_id;
const receipt = buildNbaTotalReliabilityReceipt({ parent: audit.receipt, state: initialNbaTotalReliabilityState(),
  sportsbook: "draftkings", parentExecutionSportsbook: "draftkings", sourceMargin: game.projection.spread_home,
  quoteCapturedAt: sourceAt, overPrice: -110, underPrice: -110 });
const side = receipt.overProbability >= .5 ? "over" : "under";
const actualTotal = Math.round(receipt.input.line + 8), home = Math.floor(actualTotal / 2) + 3, away = actualTotal - home;
const tip = Date.parse(receipt.tip), graded = new Date(tip + 3 * 3600000).toISOString();
const row: NbaReliabilityGradeRow = { id: 99000001, prediction_record_id: 99000002,
  result: side === "over" ? "win" : "loss", grade_source: "auto_score_ingest", graded_at: graded,
  actual_home_score: home, actual_away_score: away, prediction_records: {
    id: 99000002, external_id: receipt.eventId, sport: "nba", market: "total", root: NBA_TOTAL_RELIABILITY_RELEASE,
    model_version: NBA_TOTAL_RELIABILITY_MODEL_RELEASE, game_date: receipt.tip,
    locked_at: new Date(tip - 3600000).toISOString(), correction: null,
    side, line_value: receipt.input.line, odds_american: -110,
    model_probability: side === "over" ? receipt.overProbability : 1 - receipt.overProbability,
    calibration: audit as unknown as Record<string, unknown>, reliability: {
      status: "applied", release: NBA_TOTAL_RELIABILITY_RELEASE, headHash: NBA_TOTAL_RELIABILITY_HEAD_HASH,
      evaluatedAt: receipt.evaluatedAt, stateAvailableAt: receipt.stateAvailableAt,
      mean: receipt.mean, variance: receipt.variance, receipt,
      parentProjection: game.projection, parentMarginReceiptHash: nbaTotalReliabilityHash((game.grounding_audit!.native_margin_ensemble as {receipt:unknown}).receipt),
    },
    independent: game.grounding_audit!.independent_projection,
    knowledge: (game.grounding_audit!.market_reader_knowledge_state as {independentInput:unknown}).independentInput,
  } as never };
const before = JSON.stringify(row);
const bootstrap = JSON.parse(bootstrapArtifact.body) as { consumedOriginalIds: number[]; parentCheckpoint: { pendingGradeIds: number[] } };
type Filter = [string, string, unknown];
class FakeDb {
  payloads = new Map<string, unknown>();
  leaseOwner = "owner";
  writes = 0;
  historyQueries = 0;
  failReliabilityWrite = false;
  data = structuredClone(row);
  from(table: string) {
    assert(["lab_response_snapshots", "prediction_grades", "cron_job_leases"].includes(table));
    const filters: Filter[] = [];
    let fields = "", cap = 999, update: Record<string, unknown> | undefined;
    const run = async (single = false) => {
      if (update) {
        assert.equal(table, "lab_response_snapshots");
        const key = String(update.snapshot_key);
        if (this.failReliabilityWrite && key === NBA_TOTAL_RELIABILITY_FEEDBACK_KEY) return { data: null, error: { message: "synthetic partial write" } };
        this.payloads.set(key, structuredClone(update.payload)); this.writes++;
        return { data: null, error: null };
      }
      if (table === "cron_job_leases") return { data: { run_id: this.leaseOwner, lease_expires_at: new Date(Date.now() + 3600000).toISOString() }, error: null };
      if (table === "lab_response_snapshots") {
        const key = String(filters.find(f => f[1] === "snapshot_key")![2]);
        return { data: this.payloads.has(key) ? { payload: structuredClone(this.payloads.get(key)) } : null, error: null };
      }
      if (fields === "id") return { data: { id: this.data.id }, error: null };
      const pendingIds = filters.find(f => f[0] === "in" && f[1] === "id")?.[2] as number[] | undefined;
      if (pendingIds?.every(id => bootstrap.parentCheckpoint.pendingGradeIds.includes(id))) {
        // Explicit synthetic already-consumed aliases exercise cleanup of the
        // original bootstrap's pending-grade frontier, without real outcomes.
        return { data: pendingIds.map(id => ({ ...structuredClone(this.data), id,
          prediction_record_id: bootstrap.consumedOriginalIds[0], prediction_records: {
            id: bootstrap.consumedOriginalIds[0], sport: "nba", market: "total", root: "legacy-seen",
          } })), error: null };
      }
      this.historyQueries++;
      const rec = this.data.prediction_records as Exclude<NbaReliabilityGradeRow["prediction_records"], unknown[]>;
      const get = (key: string): unknown => key.startsWith("prediction_records.") ? (rec as unknown as Record<string,unknown>)[key.slice(19) === "calibration_version" ? "root" : key.slice(19)] : (this.data as unknown as Record<string,unknown>)[key];
      const ok = filters.every(([op, key, v]) => {
        const value = get(key);
        return op === "eq" ? value === v : op === "in" ? (v as unknown[]).includes(value) : op === "gte" ? Date.parse(String(value)) >= Date.parse(String(v)) : Date.parse(String(value)) <= Date.parse(String(v));
      });
      if (ok && rec.root === NBA_TOTAL_RELIABILITY_RELEASE) assert(fields.includes("reliability:snapshot_json->nba_grounding_audit->total_reliability"));
      const data = ok ? [structuredClone(this.data)].slice(0, cap) : [];
      return { data: single ? data[0] ?? null : data, error: null };
    };
    const q = { select(v: string) { fields = v; return q; }, eq(k: string, v: unknown) { filters.push(["eq", k, v]); return q; },
      in(k: string, v: unknown[]) { filters.push(["in", k, v]); return q; }, gte(k: string,v: unknown) { filters.push(["gte",k,v]);return q; },
      lte(k: string,v: unknown) { filters.push(["lte",k,v]);return q; }, order() { return q; }, limit(n: number) { cap=n;return q; },
      abortSignal() { return q; }, or() { return q; }, upsert(v: Record<string,unknown>) { update=v;return q; },
      maybeSingle() { return run(true); }, then(resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) { return run().then(resolve,reject); } };
    return q;
  }
}
async function main() {
  const db = new FakeDb(), client = db as unknown as SupabaseClient;
  const legacy = await loadNbaNativeTotalContext({ client, evaluatedAt: sourceAt, enableReliability: false });
  await persistNbaNativeTotalContext({ client, context: legacy, writerRunId: "owner" });
  const legacyBytes = JSON.stringify(db.payloads.get(NBA_NATIVE_TOTAL_FEEDBACK_KEY));
  const earlyAt = new Date(tip + 4 * 3600000).toISOString();
  let queries = db.historyQueries;
  const early = await loadNbaNativeTotalContext({ client, evaluatedAt: earlyAt, enableReliability: true });
  assert.equal(db.historyQueries - queries, 1, "New head added a second grade-history query");
  assert.equal(early.reliability!.checkpoint.state.point.updates, 85);
  assert.equal(early.reliability!.checkpoint.pending.length, 1);
  assert.equal(early.diagnostics.applied, 0);
  await persistNbaNativeTotalContext({ client, context: early, writerRunId: "owner" });
  const afterAt = new Date(tip + 6 * 3600000).toISOString();
  queries = db.historyQueries;
  const ready = await loadNbaNativeTotalContext({ client, evaluatedAt: afterAt, enableReliability: true });
  assert.equal(db.historyQueries - queries, 1);
  assert.equal(ready.diagnostics.applied, 1);
  assert.equal(ready.reliability!.diagnostics.applied, 1);
  assert.equal(ready.reliability!.checkpoint.state.point.updates, 86);
  const writes = db.writes; db.leaseOwner = "another";
  await assert.rejects(() => persistNbaNativeTotalContext({ client, context: ready, writerRunId: "owner" }), /lease/);
  assert.equal(db.writes, writes);
  db.leaseOwner = "owner"; db.failReliabilityWrite = true;
  await assert.rejects(() => persistNbaNativeTotalContext({ client, context: ready, writerRunId: "owner" }), /synthetic partial write/);
  assert(db.payloads.has(NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY));
  db.failReliabilityWrite = false;
  const recovered = await loadNbaNativeTotalContext({ client, evaluatedAt: afterAt, enableReliability: true });
  assert.equal(recovered.diagnostics.applied, 0, "Parent learned twice after its successful write");
  assert.equal(recovered.reliability!.diagnostics.applied, 1, "Second head lost the source behind the parent frontier");
  assert.deepEqual(recovered.reliability!.checkpoint.state, ready.reliability!.checkpoint.state);
  await persistNbaNativeTotalContext({ client, context: recovered, writerRunId: "owner" });
  const again = await loadNbaNativeTotalContext({ client, evaluatedAt: afterAt, enableReliability: true });
  assert.equal(again.diagnostics.applied, 0);
  assert.equal(again.reliability!.diagnostics.applied, 0);
  assert.equal(JSON.stringify(db.payloads.get(NBA_NATIVE_TOTAL_FEEDBACK_KEY)), legacyBytes, "Original R6 master changed");
  assert.equal(JSON.stringify(row), before, "Original locked source/grade changed");
  // Checkpoints and availability use full PostgreSQL timestamp precision.
  const validCheckpoint = structuredClone(db.payloads.get(NBA_TOTAL_RELIABILITY_FEEDBACK_KEY));
  const broken = structuredClone(validCheckpoint) as {state:{point:{mean:number[]}}};
  broken.state.point.mean[0] += .01;
  db.payloads.set(NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, broken);
  await assert.rejects(() => readNbaTotalReliabilityContext({ client, evaluatedAt: afterAt }), /checksum/);
  db.payloads.set(NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, validCheckpoint);
  const preciseDb = new FakeDb(), preciseClient = preciseDb as unknown as SupabaseClient;
  const preciseContext = await readNbaTotalReliabilityContext({ client: preciseClient, evaluatedAt: afterAt });
  const preciseRow = structuredClone(row);
  preciseRow.graded_at = afterAt.replace(/(\.\d{3})Z$/, (_match, fraction: string) => `${fraction}001Z`);
  observeNbaTotalReliabilityGrade(preciseContext, preciseRow);
  finalizeNbaTotalReliabilityContext(preciseContext, afterAt);
  assert.equal(preciseContext.checkpoint.state.point.updates, 85, "Sub-millisecond future grade leaked");
  assert.equal(preciseContext.checkpoint.pending.length, 0);
  assert.throws(() => finalizeNbaTotalReliabilityContext(preciseContext, preciseRow.graded_at), /clock changed/);
  const exactContext = await readNbaTotalReliabilityContext({client:preciseClient,evaluatedAt:preciseRow.graded_at});
  observeNbaTotalReliabilityGrade(exactContext, preciseRow);
  finalizeNbaTotalReliabilityContext(exactContext, preciseRow.graded_at);
  assert.equal(exactContext.checkpoint.state.point.updates, 86);
  assert.equal(exactContext.checkpoint.state.availableAt, preciseRow.graded_at);
  (db.data.prediction_records as {odds_american:number}).odds_american = -999;
  await assert.rejects(() => loadNbaNativeTotalContext({ client, evaluatedAt: afterAt, enableReliability: true }), /tuple differs/);
  const proof = { syntheticOnly: true, gradeHistoryQueriesPerRefresh: 1, futureAvailabilityHeld: true,
    bothHeadsOnceOnly: true, wrongLeaseRefused: true, partialWriteRecoveryExact: true,
    oldR6MasterImmutable: true, originalRecordAndGradeImmutable: true, corruptedPriceRefused: true, checkpointChecksumEnforced: true, submillisecondAvailabilityEnforced: true,
    latestReliabilityCheckpointBytes: recovered.reliability!.diagnostics.bytes, productionWrites: 0 };
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(proof,null,2)+"\n",{flag:"wx"});
  console.log(JSON.stringify(proof));
}
void main();
