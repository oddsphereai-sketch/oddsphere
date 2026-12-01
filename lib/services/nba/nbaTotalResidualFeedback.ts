import type { SupabaseClient } from "@supabase/supabase-js";
import { gzipSync, gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import parametersArtifact from "../../automodel/nba/modelArtifacts/nbaMarketRelativeTotalR1.json";
import bootstrapArtifact from "../../automodel/nba/modelArtifacts/nbaTotalResidualBootstrapR1.json";
import {
  NBA_TOTAL_CALIBRATION_RELEASE, advanceNbaTotalResidualState,
  assertNbaTotalCalibrationHead, assertNbaTotalResidualState,
  type NbaTotalCalibrationHead, type NbaTotalFeedback, type NbaTotalResidualState,
} from "../../automodel/nba/nbaTotalResidualState";

type FrozenArtifact = { encoding: "canonical-json-sha256-v1"; sha256: string; body: string };
/** Preserve frozen decimal bytes across bundlers; never relax a model checksum. */
export function decodeNbaTotalFrozenArtifact<T>(artifact: FrozenArtifact): T {
  if (artifact.encoding !== "canonical-json-sha256-v1" || typeof artifact.body !== "string" ||
      Buffer.byteLength(artifact.body) > 256 * 1024 || !/^[a-f0-9]{64}$/.test(artifact.sha256) ||
      createHash("sha256").update(artifact.body).digest("hex") !== artifact.sha256) {
    throw new Error("NBA Total frozen artifact hash mismatch");
  }
  return JSON.parse(artifact.body) as T;
}
// A JSON numeric literal can be rounded while Turbopack compiles it. Frozen
// canonical JSON is a string so parsing, hashing and runtime values stay exact.
const parameters = parametersArtifact as FrozenArtifact;
export const NBA_TOTAL_CALIBRATION_HEAD = {
  ...decodeNbaTotalFrozenArtifact<Omit<NbaTotalCalibrationHead, "hash">>(parameters), hash: parameters.sha256,
};
assertNbaTotalCalibrationHead(NBA_TOTAL_CALIBRATION_HEAD);
const bootstrap = decodeNbaTotalFrozenArtifact<{
  headRelease: string; headHash: string; state: NbaTotalResidualState;
  consumedPredictionIds: number[]; gradeCursor: number; capturedAt: string;
}>(bootstrapArtifact as FrozenArtifact);
export const NBA_TOTAL_FEEDBACK_RELEASE = "nba_total_feedback_2026_12_01_r1_incremental_grade_cursor" as const;
export const NBA_TOTAL_FEEDBACK_KEY = `nba::total-calibration-state::${NBA_TOTAL_CALIBRATION_RELEASE}`;
type Pending = NbaTotalFeedback & { gradeId: number };
export type NbaTotalFeedbackCheckpoint = {
  release: typeof NBA_TOTAL_FEEDBACK_RELEASE; headHash: string;
  state: NbaTotalResidualState; gradeCursor: number; pending: Pending[];
  pendingGradeIds: number[]; consumedIdsGzipBase64: string; updatedAt: string;
};
export type NbaTotalCalibrationContext = {
  head: NbaTotalCalibrationHead; state: NbaTotalResidualState;
  checkpoint: NbaTotalFeedbackCheckpoint;
  diagnostics: { fromBootstrap: boolean; gradeRowsRead: number; applied: number; pending: number; ignored: number; checkpointBytes: number };
};

export function encodeNbaConsumedPredictionIds(ids: readonly number[]): string {
  const sorted = [...new Set(ids)].sort((a, b) => a - b);
  if (sorted.some(id => !Number.isSafeInteger(id) || id <= 0)) throw new Error("Invalid NBA feedback record identity");
  return gzipSync(Buffer.from(JSON.stringify(sorted))).toString("base64");
}
export function decodeNbaConsumedPredictionIds(encoded: string): number[] {
  if (typeof encoded !== "string" || encoded.length > 2 * 1024 ** 2) throw new Error("NBA feedback identity budget exceeded");
  const ids: unknown = JSON.parse(gunzipSync(Buffer.from(encoded, "base64"), { maxOutputLength: 16 * 1024 ** 2 }).toString());
  if (!Array.isArray(ids) || ids.some((id, i) => !Number.isSafeInteger(id) || id <= 0 || i > 0 && id <= ids[i - 1])) {
    throw new Error("Invalid NBA feedback identity ledger");
  }
  return ids;
}
function validateCheckpoint(c: NbaTotalFeedbackCheckpoint, at: string) {
  assertNbaTotalCalibrationHead(NBA_TOTAL_CALIBRATION_HEAD); assertNbaTotalResidualState(c.state);
  if (c.release !== NBA_TOTAL_FEEDBACK_RELEASE || c.headHash !== NBA_TOTAL_CALIBRATION_HEAD.hash ||
      !Number.isSafeInteger(c.gradeCursor) || c.gradeCursor < bootstrap.gradeCursor ||
      !Array.isArray(c.pending) || !Array.isArray(c.pendingGradeIds) || c.pending.length > 512 || c.pendingGradeIds.length > 512 ||
      !Number.isFinite(Date.parse(c.updatedAt)) || c.state.at * 1000 > Date.parse(at)) throw new Error("Invalid NBA Total feedback checkpoint");
  if (new Set(c.pendingGradeIds).size !== c.pendingGradeIds.length ||
      c.pendingGradeIds.some(id => !Number.isSafeInteger(id) || id <= 0 || id > c.gradeCursor) ||
      new Set(c.pending.map(o => o.id)).size !== c.pending.length ||
      c.pending.some(o => !Number.isSafeInteger(o.id) || o.id <= 0 || !Number.isSafeInteger(o.gradeId) || o.gradeId <= 0 ||
        o.gradeId > c.gradeCursor || !Number.isFinite(Date.parse(o.availableAt)) ||
        ![o.baseTotal, o.referenceMean, o.actualTotal].every(v => Number.isFinite(v) && v > 0))) {
    throw new Error("Invalid NBA Total pending feedback identities or receipts");
  }
  decodeNbaConsumedPredictionIds(c.consumedIdsGzipBase64);
}
function initialCheckpoint(): NbaTotalFeedbackCheckpoint {
  if (bootstrap.headRelease !== NBA_TOTAL_CALIBRATION_RELEASE || bootstrap.headHash !== NBA_TOTAL_CALIBRATION_HEAD.hash) {
    throw new Error("NBA Total feedback bootstrap/head mismatch");
  }
  return { release: NBA_TOTAL_FEEDBACK_RELEASE, headHash: bootstrap.headHash, state: { ...bootstrap.state },
    gradeCursor: bootstrap.gradeCursor, pending: [], pendingGradeIds: [],
    consumedIdsGzipBase64: encodeNbaConsumedPredictionIds(bootstrap.consumedPredictionIds), updatedAt: bootstrap.capturedAt };
}

type GradeRow = {
  id: number; prediction_record_id: number; result: string; grade_source: string; graded_at: string;
  actual_home_score: number | null; actual_away_score: number | null;
  prediction_records: { id: number; sport: string; market: string; game_date: string; locked_at: string | null;
    correction: unknown; calibration: Record<string, unknown> | null } | { id: number; sport: string; market: string; game_date: string;
    locked_at: string | null; correction: unknown; calibration: Record<string, unknown> | null }[];
};
const columns = "id,prediction_record_id,result,grade_source,graded_at,actual_home_score,actual_away_score,prediction_records!inner(id,sport,market,game_date,locked_at,correction:snapshot_json->supersedes_prediction_record_id,calibration:snapshot_json->nba_grounding_audit->total_calibration)";

/** Bounded, scalar SELECTs only. Only the existing leased NBA refresh persists. */
export async function loadNbaTotalCalibrationContext(args: {
  client: SupabaseClient; evaluatedAt: string;
}): Promise<NbaTotalCalibrationContext> {
  const at = Date.parse(args.evaluatedAt);
  if (!Number.isFinite(at)) throw new Error("Invalid NBA feedback evaluation clock");
  const cache = await args.client.from("lab_response_snapshots").select("payload")
    .eq("snapshot_key", NBA_TOTAL_FEEDBACK_KEY).maybeSingle();
  if (cache.error) throw new Error(`NBA Total feedback read failed: ${cache.error.message}`);
  const previous = cache.data?.payload ? cache.data.payload as NbaTotalFeedbackCheckpoint : initialCheckpoint();
  validateCheckpoint(previous, args.evaluatedAt);
  const frontier = await args.client.from("prediction_grades").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  if (frontier.error) throw new Error(`NBA Total feedback frontier failed: ${frontier.error.message}`);
  const highWater = Number(frontier.data?.id ?? previous.gradeCursor);
  if (!Number.isSafeInteger(highWater) || highWater < previous.gradeCursor) throw new Error("NBA Total feedback frontier regressed");
  const seen = new Set(decodeNbaConsumedPredictionIds(previous.consumedIdsGzipBase64));
  const pending = new Map(previous.pending.map(o => [o.id, o]));
  const pendingGradeIds = new Set(previous.pendingGradeIds);
  let gradeRowsRead = 0, ignored = 0;
  const consume = (row: GradeRow) => {
    gradeRowsRead++;
    const record = Array.isArray(row.prediction_records) ? row.prediction_records[0] : row.prediction_records;
    if (!record || record.id !== row.prediction_record_id || record.sport !== "nba" || record.market !== "total") throw new Error("Cross-sport or misbound NBA feedback row");
    if (seen.has(record.id)) { pendingGradeIds.delete(row.id); return; }
    const cal = record.calibration;
    if (!cal || cal.status !== "applied" || cal.release !== NBA_TOTAL_CALIBRATION_RELEASE || cal.headHash !== NBA_TOTAL_CALIBRATION_HEAD.hash || record.correction !== null) {
      ignored++; pendingGradeIds.delete(row.id); return;
    }
    if (Date.parse(row.graded_at) > at) { pendingGradeIds.add(row.id); return; }
    if (row.result === "pending" || !record.locked_at) { pendingGradeIds.add(row.id); return; }
    pendingGradeIds.delete(row.id);
    if (!["win", "loss", "push"].includes(row.result) || row.grade_source !== "auto_score_ingest") { ignored++; return; }
    const start = Date.parse(record.game_date), locked = Date.parse(record.locked_at), graded = Date.parse(row.graded_at);
    const evaluated = Date.parse(String(cal.evaluatedAt));
    const stateAvailable = Date.parse(String(cal.stateAvailableAt));
    const reference = cal.reference as { capturedAt?: string } | undefined;
    const captured = Date.parse(String(reference?.capturedAt));
    const baseTotal = Number(cal.baseTotal), referenceMean = Number(cal.referenceMean);
    if (![start, locked, graded, evaluated, stateAvailable, captured, baseTotal, referenceMean].every(Number.isFinite) ||
        captured > evaluated || stateAvailable > evaluated || evaluated > locked || locked >= start || graded < start || graded > at ||
        !Number.isInteger(row.actual_home_score) || !Number.isInteger(row.actual_away_score) ||
        row.actual_home_score! < 0 || row.actual_away_score! < 0 || baseTotal <= 0 || referenceMean <= 0) throw new Error("Invalid NBA finalized feedback receipt");
    const actualTotal = row.actual_home_score! + row.actual_away_score!;
    if (actualTotal <= 0) throw new Error("Invalid NBA final score feedback");
    pending.set(record.id, { id: record.id, gradeId: row.id, availableAt: new Date(Math.max(start + 5 * 3600000, graded)).toISOString(),
      baseTotal, referenceMean, actualTotal });
  };
  for (let offset = 0; offset < previous.pendingGradeIds.length; offset += 100) {
    const ids = previous.pendingGradeIds.slice(offset, offset + 100);
    const q = await args.client.from("prediction_grades").select(columns).in("id", ids)
      .eq("prediction_records.sport", "nba").eq("prediction_records.market", "total");
    if (q.error || q.data?.length !== ids.length) throw new Error(`NBA pending feedback lookup failed: ${q.error?.message ?? "membership"}`);
    for (const row of q.data) consume(row as unknown as GradeRow);
  }
  let cursor = previous.gradeCursor;
  while (cursor < highWater) {
    const q = await args.client.from("prediction_grades").select(columns).gt("id", cursor).lte("id", highWater)
      .eq("prediction_records.sport", "nba").eq("prediction_records.market", "total")
      .order("id", { ascending: true }).limit(250);
    if (q.error) throw new Error(`NBA feedback page failed: ${q.error.message}`);
    const rows = q.data ?? [];
    if (!rows.length) break;
    for (const row of rows) {
      if (row.id <= cursor || row.id > highWater) throw new Error("NBA feedback page identity/order failed");
      cursor = row.id; consume(row as unknown as GradeRow);
    }
  }
  let state = { ...previous.state }, applied = 0;
  for (const o of [...pending.values()].sort((a, b) => Date.parse(a.availableAt) - Date.parse(b.availableAt) || a.id - b.id)) {
    if (Date.parse(o.availableAt) > at) continue;
    if (!seen.has(o.id)) { state = advanceNbaTotalResidualState({ head: NBA_TOTAL_CALIBRATION_HEAD, state, observation: o }); seen.add(o.id); applied++; }
    pending.delete(o.id);
  }
  const checkpoint: NbaTotalFeedbackCheckpoint = { release: NBA_TOTAL_FEEDBACK_RELEASE, headHash: NBA_TOTAL_CALIBRATION_HEAD.hash,
    state, gradeCursor: highWater, pending: [...pending.values()], pendingGradeIds: [...pendingGradeIds].sort((a, b) => a - b),
    consumedIdsGzipBase64: encodeNbaConsumedPredictionIds([...seen]), updatedAt: args.evaluatedAt };
  validateCheckpoint(checkpoint, args.evaluatedAt);
  const checkpointBytes = Buffer.byteLength(JSON.stringify(checkpoint));
  if (checkpointBytes > 1024 ** 2) throw new Error("NBA feedback checkpoint byte budget exceeded");
  return { head: NBA_TOTAL_CALIBRATION_HEAD, state, checkpoint,
    diagnostics: { fromBootstrap: !cache.data, gradeRowsRead, applied, pending: pending.size + pendingGradeIds.size, ignored, checkpointBytes } };
}

export async function persistNbaTotalCalibrationContext(args: {
  client: SupabaseClient; context: NbaTotalCalibrationContext; writerRunId: string;
}): Promise<void> {
  const lease = await args.client.from("cron_job_leases").select("run_id,lease_expires_at")
    .eq("job_name", "prediction_pipeline:nba").maybeSingle();
  if (lease.error || lease.data?.run_id !== args.writerRunId || Date.parse(lease.data.lease_expires_at) <= Date.now()) {
    throw new Error("NBA Total feedback checkpoint requires the active prediction_pipeline:nba lease");
  }
  const c = args.context.checkpoint; validateCheckpoint(c, c.updatedAt);
  const retention = new Date(Date.parse(c.updatedAt) + 550 * 86400000).toISOString();
  const q = await args.client.from("lab_response_snapshots").upsert({ snapshot_key: NBA_TOTAL_FEEDBACK_KEY,
    kind: "daily_edge", sport: "nba", slate_date: null, payload: c, payload_version: NBA_TOTAL_FEEDBACK_RELEASE,
    source: "nba_daily_refresh", generated_at: c.updatedAt, updated_at: c.updatedAt, expires_at: retention, stale_until: retention,
  }, { onConflict: "snapshot_key" });
  if (q.error) throw new Error(`NBA Total feedback checkpoint write failed: ${q.error.message}`);
}
