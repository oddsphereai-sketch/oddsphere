import { readNbaJointParentObservation } from "./nbaJointParentObservation";
import { NBA_JOINT_EVIDENCE_RELEASE } from "../../automodel/nba/nbaJointEvidence";
import type { NbaJointEvidenceAudit } from "./nbaJointEvidenceAuthor";
import { decodeNbaTotalFrozenArtifact as decodeNbaMarginFrozenArtifact, encodeNbaConsumedPredictionIds, decodeNbaConsumedPredictionIds } from "./nbaTotalResidualFeedback";
import type { SupabaseClient } from "@supabase/supabase-js";
import{isDeepStrictEqual}from"node:util";
import parametersArtifact from "../../automodel/nba/modelArtifacts/nbaMarketRelativeMarginR3.json";
import bootstrapArtifact from "../../automodel/nba/modelArtifacts/nbaMarginResidualBootstrapR3.json";
import ensembleBootstrapArtifact from "../../automodel/nba/modelArtifacts/nbaNativeMarginLocationBootstrapR2.json";
import { decodeNbaNativeFrozen } from "../../automodel/nba/nbaNativeMarginCodec";
import { NBA_NATIVE_MARGIN_HEAD, NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE, advanceNbaPositiveMargin, advanceNbaNativeGate,
  decodeNbaNativeMarginState, encodeNbaNativeMarginState, validateNbaNativeGateFeedback, nbaNativeGateMatchesRecomputedLaw,
  type NbaEncodedNativeMarginState, type NbaNativeMarginState, type NbaNativeGateFeedback } from "../../automodel/nba/nbaNativeMarginState";
import { isSupportedNbaMarginParent, NBA_MARGIN_FEEDBACK_ROOT_RELEASES } from "../../automodel/nba/nbaMarginReceiptLineage";
import{NBA_NATIVE_MARGIN_LOCATION_RELEASE,NBA_NATIVE_MARGIN_LOCATION_HEAD,decodeNbaNativeLocationState,encodeNbaNativeLocationState,advanceNbaNativeLocationState,createNbaNativeLocationLaw,nbaNativeLocationFeedbackScore,type NbaEncodedNativeLocationState,type NbaNativeLocationState,type NbaNativeLocationReceipt}from"../../automodel/nba/nbaNativeMarginLocation";
import{nbaNativeMarginFeedback}from"../../automodel/nba/nbaNativeMarginEnsemble";
import { visitNbaFinalizedFeedbackRows } from "./nbaFinalizedFeedbackDiscovery";
import {
  NBA_MARGIN_CALIBRATION_RELEASE, advanceNbaMarginResidualState,
  assertNbaMarginCalibrationHead, assertNbaMarginResidualState,
  type NbaMarginCalibrationHead, type NbaMarginFeedback, type NbaMarginResidualState,
} from "../../automodel/nba/nbaMarginResidualState";

type FrozenArtifact = { encoding: "canonical-json-sha256-v1"; sha256: string; body: string };
// A JSON numeric literal can be rounded while Turbopack compiles it. Frozen
// canonical JSON is a string so parsing, hashing and runtime values stay exact.
const parameters = parametersArtifact as FrozenArtifact;
export const NBA_MARGIN_CALIBRATION_HEAD = {
  ...decodeNbaMarginFrozenArtifact<Omit<NbaMarginCalibrationHead, "hash">>(parameters), hash: parameters.sha256,
};
assertNbaMarginCalibrationHead(NBA_MARGIN_CALIBRATION_HEAD);
const legacyBootstrap = decodeNbaMarginFrozenArtifact<{
  headRelease: string; headHash: string; state: NbaMarginResidualState;
  consumedPredictionIds: number[]; gradeCursor: number; capturedAt: string;
}>(bootstrapArtifact as FrozenArtifact);
const nativeBootstrap = decodeNbaNativeFrozen<{
  headRelease: string; headHash: string; controlBootstrapSha256: string; controlState: NbaMarginResidualState;
  consumedPredictionIds: number[]; gradeCursor: number; capturedAt: string;
  positiveState: NbaEncodedNativeMarginState["positive"]; gateState: NbaEncodedNativeMarginState["gate"];
  baseHeadRelease:string;baseHeadHash:string;locationState:NbaEncodedNativeLocationState;
}>(ensembleBootstrapArtifact);
if (nativeBootstrap.headRelease !== NBA_NATIVE_MARGIN_LOCATION_RELEASE || nativeBootstrap.headHash !== NBA_NATIVE_MARGIN_LOCATION_HEAD.hash ||
    nativeBootstrap.baseHeadRelease!==NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE||nativeBootstrap.baseHeadHash!==NBA_NATIVE_MARGIN_HEAD.hash||
    nativeBootstrap.controlBootstrapSha256 !== bootstrapArtifact.sha256 ||
    !isDeepStrictEqual(nativeBootstrap.controlState,legacyBootstrap.state)) throw new Error("NBA native/control bootstrap binding differs");
const bootstrap = { ...legacyBootstrap, state: nativeBootstrap.controlState, consumedPredictionIds: nativeBootstrap.consumedPredictionIds,
  gradeCursor: nativeBootstrap.gradeCursor, capturedAt: nativeBootstrap.capturedAt };
const PREVIOUS_MARGIN_FEEDBACK_RELEASE = "nba_margin_feedback_2026_12_15_r5_complete_game_checkpoint" as const;
export const NBA_MARGIN_FEEDBACK_RELEASE = "nba_margin_feedback_2026_12_22_r6_joint_source_stream" as const;
// One new master row. Historical R2 and R3 checkpoints remain unchanged.
const PREVIOUS_MARGIN_FEEDBACK_KEY = `nba::margin-calibration-state::${NBA_NATIVE_MARGIN_LOCATION_RELEASE}`;
export const NBA_MARGIN_FEEDBACK_KEY = `${PREVIOUS_MARGIN_FEEDBACK_KEY}::joint_r1_parent`;
type Pending = NbaMarginFeedback & { gradeId: number; eventId?: number; gateFeedback?: NbaNativeGateFeedback;locationReceipt?:NbaNativeLocationReceipt };
export type NbaMarginFeedbackCheckpoint = {
  release: typeof NBA_MARGIN_FEEDBACK_RELEASE; headHash: string;
  state: NbaMarginResidualState; gradeCursor: number; pending: Pending[];
  pendingGradeIds: number[]; consumedIdsGzipBase64: string; updatedAt: string;
  ensembleHeadHash: string; ensembleState: NbaEncodedNativeMarginState;
  locationHeadHash:string;locationState:NbaEncodedNativeLocationState;
};
export type NbaMarginCalibrationContext = {
  head: NbaMarginCalibrationHead; state: NbaMarginResidualState;
  checkpoint: NbaMarginFeedbackCheckpoint;
  nativeState: NbaNativeMarginState;
  nativeLocationState:NbaNativeLocationState;
  diagnostics: { fromBootstrap: boolean; gradeRowsRead: number; applied: number; pending: number; ignored: number; checkpointBytes: number };
};

function validateCheckpoint(c: NbaMarginFeedbackCheckpoint, at: string) {
  assertNbaMarginCalibrationHead(NBA_MARGIN_CALIBRATION_HEAD); assertNbaMarginResidualState(c.state, NBA_MARGIN_CALIBRATION_HEAD);
  if (c.release !== NBA_MARGIN_FEEDBACK_RELEASE || c.headHash !== NBA_MARGIN_CALIBRATION_HEAD.hash || c.ensembleHeadHash !== NBA_NATIVE_MARGIN_HEAD.hash ||c.locationHeadHash!==NBA_NATIVE_MARGIN_LOCATION_HEAD.hash||
      !Number.isSafeInteger(c.gradeCursor) || c.gradeCursor < bootstrap.gradeCursor ||
      !Array.isArray(c.pending) || !Array.isArray(c.pendingGradeIds) || c.pending.length > 512 || c.pendingGradeIds.length > 512 ||
      !Number.isFinite(Date.parse(c.updatedAt)) || c.state.at * 1000 > Date.parse(at)) throw new Error("Invalid NBA Margin feedback checkpoint");
  if (new Set(c.pendingGradeIds).size !== c.pendingGradeIds.length ||
      c.pendingGradeIds.some(id => !Number.isSafeInteger(id) || id <= 0 || id > c.gradeCursor) ||
      new Set(c.pending.map(o => o.id)).size !== c.pending.length ||
      c.pending.some(o => !Number.isSafeInteger(o.id) || o.id <= 0 || !Number.isSafeInteger(o.gradeId) || o.gradeId <= 0 ||
        o.gradeId > c.gradeCursor || !Number.isFinite(Date.parse(o.availableAt)) ||
        ![o.baseMargin, o.referenceMean, o.actualMargin].every(Number.isFinite) ||
        !NBA_MARGIN_CALIBRATION_HEAD.teams.includes(o.homeTeam) || !NBA_MARGIN_CALIBRATION_HEAD.teams.includes(o.awayTeam) || o.homeTeam === o.awayTeam)) {
    throw new Error("Invalid NBA Margin pending feedback identities or receipts");
  }
  decodeNbaConsumedPredictionIds(c.consumedIdsGzipBase64);
  const native = decodeNbaNativeMarginState(c.ensembleState);
  const location=decodeNbaNativeLocationState(c.locationState);
  if(location.observations<108||location.at>c.state.at)throw Error("NBA location/master posterior clocks differ");
  if (native.positive.at !== c.state.at || native.positive.observations !== c.state.observations ||
      native.positive.at * 1000 > Date.parse(at)) throw new Error("NBA master posterior clocks differ");
  for (const pending of c.pending) if (pending.gateFeedback) {
    validateNbaNativeGateFeedback(pending.gateFeedback);
    if (pending.eventId !== pending.gateFeedback.eventId || Date.parse(pending.gateFeedback.evaluatedAt) >= Date.parse(pending.availableAt)) {
      throw new Error("NBA master pending gate binding differs");
    }
  }
  for(const pending of c.pending)if(pending.locationReceipt){const law=createNbaNativeLocationLaw(pending.locationReceipt);if(law.receipt.eventId!==pending.eventId||!pending.gateFeedback||law.receipt.evaluatedAt!==pending.gateFeedback.evaluatedAt||Date.parse(law.receipt.evaluatedAt)>=Date.parse(pending.availableAt))throw Error("NBA pending location original binding differs");}
}
function initialCheckpoint(): NbaMarginFeedbackCheckpoint {
  if (bootstrap.headRelease !== NBA_MARGIN_CALIBRATION_RELEASE || bootstrap.headHash !== NBA_MARGIN_CALIBRATION_HEAD.hash) {
    throw new Error("NBA Margin feedback bootstrap/head mismatch");
  }
  return { release: NBA_MARGIN_FEEDBACK_RELEASE, headHash: bootstrap.headHash, state: { ...bootstrap.state },
    gradeCursor: bootstrap.gradeCursor, pending: [], pendingGradeIds: [],
    consumedIdsGzipBase64: encodeNbaConsumedPredictionIds(bootstrap.consumedPredictionIds), updatedAt: bootstrap.capturedAt,
    ensembleHeadHash: NBA_NATIVE_MARGIN_HEAD.hash, ensembleState: { positive: nativeBootstrap.positiveState, gate: nativeBootstrap.gateState },
    locationHeadHash:NBA_NATIVE_MARGIN_LOCATION_HEAD.hash,locationState:nativeBootstrap.locationState };
}

type OriginalRow={id:number;model_version?:string;odds_american?:number|null;model_probability?:number|null;joint?:NbaJointEvidenceAudit|null;external_id?:number;side?:string;line_value?:number;nativeFeedback?:NbaNativeGateFeedback|null;
  nativeAudit?:{status?:string;release?:string;headHash?:string;evaluatedAt?:string;mean?:number;variance?:number;receipt?:NbaNativeLocationReceipt;baseFeedback?:NbaNativeGateFeedback}|null;
  independent?:{margin_home?:number;total?:number}|null;knowledge?:{margin?:number;total?:number}|null;
  sport:string;market:string;calibration_version:string;game_date:string;locked_at:string|null;correction:unknown;calibration:Record<string,unknown>|null};
type GradeRow = {
  id: number; prediction_record_id: number; result: string; grade_source: string; graded_at: string;
  actual_home_score: number | null; actual_away_score: number | null;
  prediction_records:OriginalRow|OriginalRow[];
};
const columns = "id,prediction_record_id,result,grade_source,graded_at,actual_home_score,actual_away_score,prediction_records!inner(id,external_id,model_version,side,line_value,odds_american,model_probability,joint:snapshot_json->nba_grounding_audit->joint_evidence,sport,market,calibration_version,game_date,locked_at,correction:snapshot_json->supersedes_prediction_record_id,calibration:snapshot_json->nba_grounding_audit->margin_calibration,nativeFeedback:snapshot_json->nba_grounding_audit->native_margin_ensemble->feedback,nativeAudit:snapshot_json->nba_grounding_audit->native_margin_ensemble,independent:snapshot_json->nba_grounding_audit->independent_projection,knowledge:snapshot_json->nba_grounding_audit->market_reader_knowledge_state->independentInput)";

/** Bounded, scalar SELECTs only. Only the existing leased NBA refresh persists. */
export async function loadNbaMarginCalibrationContext(args: {
  client: SupabaseClient; evaluatedAt: string;
}): Promise<NbaMarginCalibrationContext> {
  const at = Date.parse(args.evaluatedAt);
  if (!Number.isFinite(at) || at < Date.parse(bootstrap.capturedAt)) throw new Error("Invalid NBA feedback evaluation clock");
  const cache = await args.client.from("lab_response_snapshots").select("payload")
    .eq("snapshot_key", NBA_MARGIN_FEEDBACK_KEY).maybeSingle();
  if (cache.error) throw new Error(`NBA Margin feedback read failed: ${cache.error.message}`);
  let previous = cache.data?.payload ? structuredClone(cache.data.payload) as NbaMarginFeedbackCheckpoint : initialCheckpoint();
  if(!cache.data?.payload){
    const legacy=await args.client.from("lab_response_snapshots").select("payload").eq("snapshot_key",PREVIOUS_MARGIN_FEEDBACK_KEY).maybeSingle();
    if(legacy.error)throw Error(`NBA original Margin checkpoint read failed: ${legacy.error.message}`);
    if(legacy.data?.payload){
      if(legacy.data.payload.release!==PREVIOUS_MARGIN_FEEDBACK_RELEASE)throw Error("NBA original Margin checkpoint release differs");
      previous={...structuredClone(legacy.data.payload),release:NBA_MARGIN_FEEDBACK_RELEASE};
    }
  }
  validateCheckpoint(previous, args.evaluatedAt);
  const frontier = await args.client.from("prediction_grades").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  if (frontier.error) throw new Error(`NBA Margin feedback frontier failed: ${frontier.error.message}`);
  const highWater = Number(frontier.data?.id ?? previous.gradeCursor);
  if (!Number.isSafeInteger(highWater) || highWater < previous.gradeCursor) throw new Error("NBA Margin feedback frontier regressed");
  const seen = new Set(decodeNbaConsumedPredictionIds(previous.consumedIdsGzipBase64));
  const pending = new Map(previous.pending.map(o => [o.id, o]));
  const pendingGradeIds = new Set(previous.pendingGradeIds);
  let gradeRowsRead = 0, ignored = 0;
  const consume = (row: GradeRow) => {
    gradeRowsRead++;
    const record = Array.isArray(row.prediction_records) ? row.prediction_records[0] : row.prediction_records;
    if (!record || record.id !== row.prediction_record_id || record.sport !== "nba" || record.market !== "spread") throw new Error("Cross-sport or misbound NBA feedback row");
    if (seen.has(record.id)) { pendingGradeIds.delete(row.id); return; }
    const jointSource=readNbaJointParentObservation(record,row);
    const sourceCalibrationVersion=jointSource?NBA_NATIVE_MARGIN_LOCATION_RELEASE:record.calibration_version;
    const cal = record.calibration;
    if(sourceCalibrationVersion===NBA_NATIVE_MARGIN_LOCATION_RELEASE&&(!cal||cal.release!==NBA_NATIVE_MARGIN_HEAD.controlParentRelease||cal.headHash!==NBA_NATIVE_MARGIN_HEAD.controlParentHeadHash))throw Error("NBA location finalized original parent binding differs");
    if (!cal || cal.status !== "applied" || !isSupportedNbaMarginParent(cal.release, cal.headHash, cal.evaluatedAt) || record.correction !== null ||
        !NBA_MARGIN_FEEDBACK_ROOT_RELEASES.includes(sourceCalibrationVersion) ||
        sourceCalibrationVersion !== "nba_conditional_margin_2026_12_04_r1_source_disagreement" && sourceCalibrationVersion !== NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE && sourceCalibrationVersion!==NBA_NATIVE_MARGIN_LOCATION_RELEASE && sourceCalibrationVersion !== cal.release) {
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
    const baseMargin = Number(cal.baseMargin), referenceMean = Number(cal.referenceMean);
    if (![start, locked, graded, evaluated, stateAvailable, captured, baseMargin, referenceMean].every(Number.isFinite) ||
        captured > evaluated || stateAvailable > evaluated || evaluated > locked || locked >= start || graded < start || graded > at ||
        !Number.isInteger(row.actual_home_score) || !Number.isInteger(row.actual_away_score) ||
        row.actual_home_score! < 0 || row.actual_away_score! < 0 || typeof cal.homeTeam !== "string" || typeof cal.awayTeam !== "string" ||
        !NBA_MARGIN_CALIBRATION_HEAD.teams.includes(cal.homeTeam) || !NBA_MARGIN_CALIBRATION_HEAD.teams.includes(cal.awayTeam) || cal.homeTeam === cal.awayTeam) throw new Error("Invalid NBA finalized feedback receipt");
    const actualMargin = row.actual_home_score! - row.actual_away_score!;
    let gateFeedback: NbaNativeGateFeedback | undefined;
    let locationReceipt:NbaNativeLocationReceipt|undefined;
    if(sourceCalibrationVersion===NBA_NATIVE_MARGIN_LOCATION_RELEASE){
      const audit=record.nativeAudit;if(audit?.status!=="applied"||audit.release!==NBA_NATIVE_MARGIN_LOCATION_RELEASE||audit.headHash!==NBA_NATIVE_MARGIN_LOCATION_HEAD.hash||!audit.receipt||!audit.baseFeedback)throw Error("NBA finalized location original is missing its typed evidence");
      const law=createNbaNativeLocationLaw(audit.receipt),r=law.receipt,homeLine=record.line_value==null?null:record.side==="home"?record.line_value:record.side==="away"?-record.line_value:undefined;
      const expected=nbaNativeMarginFeedback(r.base,homeLine??null);validateNbaNativeGateFeedback(audit.baseFeedback);
      const near=(a:unknown,b:number)=>typeof a==="number"&&Number.isFinite(a)&&Math.abs(a-b)<1e-10;
      if(Number(record.external_id)!==r.eventId||r.evaluatedAt!==cal.evaluatedAt||audit.evaluatedAt!==r.evaluatedAt||!near(audit.mean,law.mean)||!near(audit.variance,law.variance)||homeLine===undefined||!nbaNativeGateMatchesRecomputedLaw(audit.baseFeedback,expected)||
        r.base.control.parentHeadHash!==cal.headHash||!near(cal.mean,r.base.control.parentMean)||!near(cal.variance,r.base.control.parentVariance)||!near(cal.referenceMean,r.base.control.referenceMean)||cal.baseReaderRelease!==r.sourceEpoch||
        !near(record.independent?.margin_home,r.independent.margin)||!near(record.independent?.total,r.independent.total)||!near(record.knowledge?.margin,r.independent.margin)||!near(record.knowledge?.total,r.independent.total))throw Error("NBA finalized location source/contract binding differs");
      gateFeedback=audit.baseFeedback;locationReceipt=r;
    }
    if (sourceCalibrationVersion === NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE) {
      if (cal.release !== NBA_NATIVE_MARGIN_HEAD.controlParentRelease || cal.headHash !== NBA_NATIVE_MARGIN_HEAD.controlParentHeadHash) {
        throw new Error("NBA native finalized original parent binding differs");
      }
      gateFeedback = record.nativeFeedback ?? undefined;
      if (!gateFeedback) throw new Error("NBA native finalized original is missing its gate receipt");
      validateNbaNativeGateFeedback(gateFeedback);
      const homeLine = record.line_value == null ? null : record.side === "home" ? record.line_value : record.side === "away" ? -record.line_value : undefined;
      if (Number(record.external_id) !== gateFeedback.eventId || homeLine !== gateFeedback.homeLine ||
          gateFeedback.evaluatedAt !== cal.evaluatedAt || Date.parse(gateFeedback.evaluatedAt) > locked) throw new Error("NBA native finalized original binding differs");
    }
    pending.set(record.id, { id: record.id, gradeId: row.id, availableAt: new Date(Math.max(start + 5 * 3600000, graded)).toISOString(),
      homeTeam: cal.homeTeam, awayTeam: cal.awayTeam, baseMargin, referenceMean, actualMargin,
      ...(gateFeedback ? { eventId: gateFeedback.eventId, gateFeedback } : {}),...(locationReceipt?{locationReceipt}:{}) });
  };
  for (let offset = 0; offset < previous.pendingGradeIds.length; offset += 100) {
    const ids = previous.pendingGradeIds.slice(offset, offset + 100);
    const q = await args.client.from("prediction_grades").select(columns).in("id", ids)
      .eq("prediction_records.sport", "nba").eq("prediction_records.market", "spread");
    if (q.error || q.data?.length !== ids.length) throw new Error(`NBA pending feedback lookup failed: ${q.error?.message ?? "membership"}`);
    for (const row of q.data) consume(row as unknown as GradeRow);
  }
  await visitNbaFinalizedFeedbackRows<GradeRow>({ client: args.client, market: "spread", columns,
    calibrationRelease: NBA_MARGIN_CALIBRATION_RELEASE,
    compatibleRootReleases: [...NBA_MARGIN_FEEDBACK_ROOT_RELEASES,NBA_JOINT_EVIDENCE_RELEASE],
    since: previous.updatedAt, through: args.evaluatedAt, consume });
  let state = { ...previous.state }, applied = 0;
  let nativeState = decodeNbaNativeMarginState(previous.ensembleState);
  let nativeLocationState=decodeNbaNativeLocationState(previous.locationState);
  for (const o of [...pending.values()].sort((a, b) => Date.parse(a.availableAt) - Date.parse(b.availableAt) || a.id - b.id)) {
    if (Date.parse(o.availableAt) > at) continue;
    if (!seen.has(o.id)) {
      state = advanceNbaMarginResidualState({ head: NBA_MARGIN_CALIBRATION_HEAD, state, observation: o });
      nativeState = { positive: advanceNbaPositiveMargin(nativeState.positive, o),
        gate: o.gateFeedback ? advanceNbaNativeGate(nativeState.gate, o.gateFeedback, o.actualMargin) : nativeState.gate };
      if(o.locationReceipt){const score=nbaNativeLocationFeedbackScore(o.locationReceipt,o.actualMargin);nativeLocationState=advanceNbaNativeLocationState({state:nativeLocationState,sourceEpoch:o.locationReceipt.sourceEpoch,...score,availableAt:o.availableAt});}
      seen.add(o.id); applied++;
    }
    pending.delete(o.id);
  }
  const checkpoint: NbaMarginFeedbackCheckpoint = { release: NBA_MARGIN_FEEDBACK_RELEASE, headHash: NBA_MARGIN_CALIBRATION_HEAD.hash,
    state, gradeCursor: highWater, pending: [...pending.values()], pendingGradeIds: [...pendingGradeIds].sort((a, b) => a - b),
    consumedIdsGzipBase64: encodeNbaConsumedPredictionIds([...seen]), updatedAt: args.evaluatedAt,
    ensembleHeadHash: NBA_NATIVE_MARGIN_HEAD.hash, ensembleState: encodeNbaNativeMarginState(nativeState),
    locationHeadHash:NBA_NATIVE_MARGIN_LOCATION_HEAD.hash,locationState:encodeNbaNativeLocationState(nativeLocationState) };
  validateCheckpoint(checkpoint, args.evaluatedAt);
  const checkpointBytes = Buffer.byteLength(JSON.stringify(checkpoint));
  if (checkpointBytes > 1024 ** 2) throw new Error("NBA feedback checkpoint byte budget exceeded");
  return { head: NBA_MARGIN_CALIBRATION_HEAD, state, checkpoint, nativeState,nativeLocationState,
    diagnostics: { fromBootstrap: !cache.data, gradeRowsRead, applied, pending: pending.size + pendingGradeIds.size, ignored, checkpointBytes } };
}

export async function persistNbaMarginCalibrationContext(args: {
  client: SupabaseClient; context: NbaMarginCalibrationContext; writerRunId: string;
}): Promise<void> {
  const lease = await args.client.from("cron_job_leases").select("run_id,lease_expires_at")
    .eq("job_name", "prediction_pipeline:nba").maybeSingle();
  if (lease.error || lease.data?.run_id !== args.writerRunId || Date.parse(lease.data.lease_expires_at) <= Date.now()) {
    throw new Error("NBA Margin feedback checkpoint requires the active prediction_pipeline:nba lease");
  }
  const c = args.context.checkpoint; validateCheckpoint(c, c.updatedAt);
  const retention = new Date(Date.parse(c.updatedAt) + 550 * 86400000).toISOString();
  const q = await args.client.from("lab_response_snapshots").upsert({ snapshot_key: NBA_MARGIN_FEEDBACK_KEY,
    kind: "daily_edge", sport: "nba", slate_date: null, payload: c, payload_version: NBA_MARGIN_FEEDBACK_RELEASE,
    source: "nba_daily_refresh", generated_at: c.updatedAt, updated_at: c.updatedAt, expires_at: retention, stale_until: retention,
  }, { onConflict: "snapshot_key" });
  if (q.error) throw new Error(`NBA Margin feedback checkpoint write failed: ${q.error.message}`);
}
