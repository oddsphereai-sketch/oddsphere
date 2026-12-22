import { readNbaJointParentObservation } from "./nbaJointParentObservation";
import { NBA_JOINT_EVIDENCE_MODEL_RELEASE } from "../../automodel/nba/nbaJointEvidence";
import type { NbaJointEvidenceAudit } from "./nbaJointEvidenceAuthor";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  NBA_TOTAL_RELIABILITY_RELEASE, NBA_TOTAL_RELIABILITY_HEAD_HASH,
  NBA_TOTAL_RELIABILITY_INITIAL_IDS, NBA_TOTAL_RELIABILITY_AVAILABLE_BY,
  initialNbaTotalReliabilityState, assertNbaTotalReliabilityState,
  advanceNbaTotalReliabilityState, assertNbaTotalReliabilityParent,
  createNbaTotalReliabilityLaw,
  nbaTotalReliabilityHash,
  type NbaTotalReliabilityAudit, type NbaTotalReliabilityReceipt, type NbaTotalReliabilityState,
} from "../../automodel/nba/nbaTotalReliability";
import type { NbaNativeTotalReceipt } from "../../automodel/nba/nbaNativeTotal";
import { nbaFinalizationTimestampKey as clock } from "./nbaFinalizedFeedbackDiscovery";

const PREVIOUS_RELIABILITY_FEEDBACK_RELEASE = "nba_total_reliability_feedback_2026_12_18_r1_shared_final_stream" as const;
export const NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE = "nba_total_reliability_feedback_2026_12_22_r2_joint_source_stream" as const;
const PREVIOUS_RELIABILITY_FEEDBACK_KEY = `nba::total-reliability-state::${NBA_TOTAL_RELIABILITY_RELEASE}`;
export const NBA_TOTAL_RELIABILITY_FEEDBACK_KEY = `${PREVIOUS_RELIABILITY_FEEDBACK_KEY}::joint_r1_parent`;
import { NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from "../../automodel/nba/nbaChampionRuntime";
export { NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from "../../automodel/nba/nbaChampionRuntime";
type Pending = { recordId: number; externalId: number; availableAt: string; actualTotal: number; receipt: NbaTotalReliabilityReceipt };
export type NbaTotalReliabilityCheckpoint = {
  release: typeof NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE; headHash: string;
  state: NbaTotalReliabilityState; consumedExternalIds: number[];
  consumedOriginalIds: number[]; pending: Pending[]; updatedAt: string;
  integrityHash: string;
};
export type NbaTotalReliabilityContext = {
  evaluatedAt: string;
  checkpoint: NbaTotalReliabilityCheckpoint;
  diagnostics: { cacheReads: number; sharedRowsVisited: number; applied: number; pending: number; bytes: number };
};
export type NbaReliabilityGradeRow = {
  id: number; prediction_record_id: number; result: string; grade_source: string; graded_at: string;
  actual_home_score: number | null; actual_away_score: number | null;
  prediction_records: {
    id: number; external_id: number; sport: string; market: string; root: string;
    model_version?: string; joint?:NbaJointEvidenceAudit|null; game_date: string; locked_at: string | null; correction: unknown;
    side?: string; line_value?: number | null; odds_american?: number | null; model_probability?: number | null;
    calibration: Record<string, unknown> | null; reliability?: NbaTotalReliabilityAudit | null;
  } | {
    id: number; external_id: number; sport: string; market: string; root: string;
    model_version?: string; joint?:NbaJointEvidenceAudit|null; game_date: string; locked_at: string | null; correction: unknown;
    side?: string; line_value?: number | null; odds_american?: number | null; model_probability?: number | null;
    calibration: Record<string, unknown> | null; reliability?: NbaTotalReliabilityAudit | null;
  }[];
};
function validate(c: NbaTotalReliabilityCheckpoint, at: string) {
  const { integrityHash, ...body } = c;
  if (integrityHash !== nbaTotalReliabilityHash(body)) throw Error("NBA reliability checkpoint checksum differs");
  assertNbaTotalReliabilityState(c.state);
  if (c.release !== NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE || c.headHash !== NBA_TOTAL_RELIABILITY_HEAD_HASH ||
      !Number.isFinite(Date.parse(at)) || !Number.isFinite(Date.parse(c.updatedAt)) || clock(c.updatedAt) > clock(at) ||
      clock(c.state.availableAt) > clock(at) || clock(c.updatedAt) < clock(c.state.availableAt) ||
      c.consumedExternalIds.length !== c.state.point.updates ||
      c.consumedOriginalIds.length !== c.state.point.updates - 85 ||
      c.state.noise.count !== c.state.point.updates - 70 ||
      new Set(c.consumedExternalIds).size !== c.consumedExternalIds.length ||
      new Set(c.consumedOriginalIds).size !== c.consumedOriginalIds.length ||
      [...c.consumedExternalIds, ...c.consumedOriginalIds].some(v => !Number.isSafeInteger(v) || v <= 0) ||
      c.pending.length > 128 || new Set(c.pending.map(p => p.externalId)).size !== c.pending.length ||
      NBA_TOTAL_RELIABILITY_INITIAL_IDS.some(id => !c.consumedExternalIds.includes(id))) throw Error("Invalid NBA reliability checkpoint");
  for (const p of c.pending) {
    createNbaTotalReliabilityLaw(p.receipt);
    if (p.receipt.eventId !== p.externalId || !Number.isSafeInteger(p.recordId) || p.recordId <= 0 ||
        c.consumedExternalIds.includes(p.externalId) || clock(p.availableAt) < clock(new Date(Date.parse(p.receipt.tip)+5*3600000).toISOString()) ||
        !Number.isInteger(p.actualTotal) || p.actualTotal <= 0 || p.actualTotal > 600) throw Error("Invalid NBA reliability pending final");
  }
  if (Buffer.byteLength(JSON.stringify(c)) > 256 * 1024) throw Error("NBA reliability checkpoint byte budget exceeded");
}

/** One tiny latest-state read. Grades arrive through the EXISTING Total loader's
 * bounded stream, not another history query or an independent prediction job. */
export async function readNbaTotalReliabilityContext(args: { client: SupabaseClient; evaluatedAt: string }): Promise<NbaTotalReliabilityContext> {
  const q = await args.client.from("lab_response_snapshots").select("payload").eq("snapshot_key", NBA_TOTAL_RELIABILITY_FEEDBACK_KEY).maybeSingle();
  if (q.error) throw Error(`NBA reliability checkpoint read failed: ${q.error.message}`);
  let checkpoint: NbaTotalReliabilityCheckpoint = q.data?.payload ? structuredClone(q.data.payload) : {
    release: NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE, headHash: NBA_TOTAL_RELIABILITY_HEAD_HASH,
    state: initialNbaTotalReliabilityState(), consumedExternalIds: [...NBA_TOTAL_RELIABILITY_INITIAL_IDS],
    consumedOriginalIds: [], pending: [], updatedAt: NBA_TOTAL_RELIABILITY_AVAILABLE_BY, integrityHash: "",
  };
  if(!q.data?.payload){const { integrityHash: _hash, ...body }=checkpoint;checkpoint.integrityHash=nbaTotalReliabilityHash(body);void _hash;}
  let cacheReads=1;
  if(!q.data?.payload){
    const previous=await args.client.from("lab_response_snapshots").select("payload").eq("snapshot_key",PREVIOUS_RELIABILITY_FEEDBACK_KEY).maybeSingle();cacheReads++;
    if(previous.error)throw Error(`NBA original reliability checkpoint read failed: ${previous.error.message}`);
    if(previous.data?.payload){
      const old=previous.data.payload as Omit<NbaTotalReliabilityCheckpoint,"release">&{release:string};
      const {integrityHash,...body}=old;
      if(old.release!==PREVIOUS_RELIABILITY_FEEDBACK_RELEASE||integrityHash!==nbaTotalReliabilityHash(body))throw Error("NBA original reliability checkpoint integrity differs");
      const next={...structuredClone(body),release:NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE};checkpoint={...next,integrityHash:nbaTotalReliabilityHash(next)};
    }
  }
  validate(checkpoint, args.evaluatedAt);
  return { evaluatedAt:args.evaluatedAt,checkpoint, diagnostics: { cacheReads, sharedRowsVisited: 0, applied: 0, pending: checkpoint.pending.length, bytes: Buffer.byteLength(JSON.stringify(checkpoint)) } };
}

/** Called for the shared raw stream BEFORE parent deduplication, so a partial
 * prior checkpoint write cannot lose the second head's original observation. */
export function observeNbaTotalReliabilityGrade(context: NbaTotalReliabilityContext, row: NbaReliabilityGradeRow): void {
  const rec = Array.isArray(row.prediction_records) ? row.prediction_records[0] : row.prediction_records;
  if (!rec) return;
  const jointSource=readNbaJointParentObservation(rec,row);
  const sourceRoot=jointSource?NBA_TOTAL_RELIABILITY_RELEASE:rec.root;
  if(sourceRoot!==NBA_TOTAL_RELIABILITY_RELEASE)return;
  context.diagnostics.sharedRowsVisited++;
  if (rec.correction !== null) return;
  if (rec.sport !== "nba" || rec.market !== "total" || rec.id !== row.prediction_record_id ||
      ![NBA_TOTAL_RELIABILITY_MODEL_RELEASE,NBA_JOINT_EVIDENCE_MODEL_RELEASE].some(v=>v===rec.model_version)) throw Error("NBA reliability official model/root differs");
  const a = rec.reliability, r = a?.receipt;
  if (!a || a.status !== "applied" || a.release !== NBA_TOTAL_RELIABILITY_RELEASE || !r ||
      a.headHash !== r.headHash || a.evaluatedAt !== r.evaluatedAt || a.stateAvailableAt !== r.stateAvailableAt ||
      Math.abs(a.mean - r.mean) > 1e-9 || Math.abs(a.variance - r.variance) > 1e-8) throw Error("NBA reliability finalized audit differs");
  const law = createNbaTotalReliabilityLaw(r);
  assertNbaTotalReliabilityParent(r, rec.calibration?.receipt as NbaNativeTotalReceipt);
  const side = r.overProbability >= .5 ? "over" : "under";
  const sourceSlot=jointSource?.sourceSlots.total;
  const sourceSide=sourceSlot?.pick_side??rec.side,sourceLine=sourceSlot?.consensus_line??rec.line_value,sourcePrice=sourceSlot?.current_price.odds_american??rec.odds_american,sourceProbability=sourceSlot?.model_prob_on_pick??rec.model_probability;
  if (r.eventId !== rec.external_id || Date.parse(r.tip) !== Date.parse(rec.game_date) ||
      sourceSide !== side || sourceLine !== r.input.line || sourcePrice !== (side === "over" ? r.input.overPrice : r.input.underPrice) ||
      typeof sourceProbability !== "number" || Math.abs(sourceProbability - (side === "over" ? law.calibratedOver : 1 - law.calibratedOver)) > 1.1e-6) throw Error("NBA reliability locked tuple differs");
  const cp = context.checkpoint;
  if (cp.consumedOriginalIds.includes(rec.id)) return;
  if (cp.consumedExternalIds.includes(rec.external_id)) throw Error("Duplicate NBA reliability original game");
  if (!rec.locked_at || row.result === "pending") return;
  if (!["win", "loss", "push"].includes(row.result) || row.grade_source !== "auto_score_ingest") return;
  if(clock(row.graded_at)>clock(context.evaluatedAt))return;
  const tip = Date.parse(rec.game_date), lock = Date.parse(rec.locked_at), source = Date.parse(r.evaluatedAt), grade = Date.parse(row.graded_at);
  if (![tip, lock, source, grade].every(Number.isFinite) || source > lock || lock >= tip || grade < tip ||
      !Number.isInteger(row.actual_home_score) || !Number.isInteger(row.actual_away_score) ||
      row.actual_home_score! < 0 || row.actual_away_score! < 0 || row.actual_home_score! > 300 || row.actual_away_score! > 300 ||
      row.actual_home_score === row.actual_away_score) throw Error("Invalid NBA reliability real-final clock/score");
  const total = row.actual_home_score! + row.actual_away_score!, signed = side === "over" ? total - r.input.line : r.input.line - total;
  const result = signed > 0 ? "win" : signed < 0 ? "loss" : "push";
  if (!jointSource && row.result !== result) throw Error("NBA reliability stored grade disagrees with exact tuple");
  const earliest=new Date(tip+5*3600000).toISOString(),availableAt=clock(row.graded_at)>clock(earliest)?row.graded_at:earliest;
  const pending: Pending = { recordId: rec.id, externalId: rec.external_id, availableAt, actualTotal: total, receipt: r };
  const old = cp.pending.find(p => p.externalId === rec.external_id);
  if (old && old.recordId !== rec.id) throw Error("Conflicting NBA reliability pending originals");
  cp.pending = [...cp.pending.filter(p => p.externalId !== rec.external_id), pending];
}

export function finalizeNbaTotalReliabilityContext(context: NbaTotalReliabilityContext, evaluatedAt: string): NbaTotalReliabilityContext {
  if(context.evaluatedAt!==evaluatedAt)throw Error("NBA reliability evaluation clock changed inside a shared refresh");
  const cp = context.checkpoint, at = clock(evaluatedAt);
  for (const p of [...cp.pending].sort((a, b) => clock(a.availableAt)<clock(b.availableAt)?-1:clock(a.availableAt)>clock(b.availableAt)?1:a.recordId-b.recordId)) {
    if (clock(p.availableAt) > at) continue;
    cp.state = advanceNbaTotalReliabilityState({ state: cp.state, receipt: p.receipt, actualTotal: p.actualTotal, availableAt: clock(p.availableAt) < clock(cp.state.availableAt) ? cp.state.availableAt : p.availableAt });
    cp.consumedExternalIds.push(p.externalId);
    cp.consumedOriginalIds.push(p.recordId);
    cp.pending = cp.pending.filter(x => x.recordId !== p.recordId);
    context.diagnostics.applied++;
  }
  cp.updatedAt = evaluatedAt;
  const { integrityHash: _hash, ...body }=cp;cp.integrityHash=nbaTotalReliabilityHash(body);void _hash;
  validate(cp, evaluatedAt);
  context.diagnostics.pending = cp.pending.length;
  context.diagnostics.bytes = Buffer.byteLength(JSON.stringify(cp));
  return context;
}

export async function persistNbaTotalReliabilityContext(args: { client: SupabaseClient; context: NbaTotalReliabilityContext; writerRunId: string }): Promise<void> {
  const q = await args.client.from("cron_job_leases").select("run_id,lease_expires_at").eq("job_name", "prediction_pipeline:nba").maybeSingle();
  if (q.error || q.data?.run_id !== args.writerRunId || Date.parse(q.data.lease_expires_at) <= Date.now()) throw Error("NBA reliability persistence requires the active prediction_pipeline:nba lease");
  const c = args.context.checkpoint;
  validate(c, c.updatedAt);
  const retention = new Date(Date.parse(c.updatedAt) + 550 * 86400000).toISOString();
  const r = await args.client.from("lab_response_snapshots").upsert({ snapshot_key: NBA_TOTAL_RELIABILITY_FEEDBACK_KEY,
    kind: "daily_edge", sport: "nba", slate_date: null, payload: c, payload_version: NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE,
    source: "nba_daily_refresh", generated_at: c.updatedAt, updated_at: c.updatedAt, expires_at: retention, stale_until: retention }, { onConflict: "snapshot_key" });
  if (r.error) throw Error(`NBA reliability checkpoint write failed: ${r.error.message}`);
}
