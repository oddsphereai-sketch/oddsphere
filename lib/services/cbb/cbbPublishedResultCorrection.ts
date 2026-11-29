import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PredictionGradeRow, PredictionRecordRow } from "@/lib/types/domain/Tracking";

export const CBB_PUBLISHED_RESULT_CORRECTION_RELEASE = "cbb_result_correction_2026_11_29_r1_owner_approved_final" as const;
export const CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION = "cbb_tracking_original_pick_result_correction_2026_11_29_r1" as const;
// Explicit November 29 owner approval covers only these three Void results.
// Original predictions, grades, member payloads and postponed fixture stay intact.
export const CBB_APPROVED_RESULT_CORRECTIONS = [
  { originalId: 652346, market: "moneyline", result: "loss", sourceSha256: "6e33f52358df6217e43e5fcd0da25df2f36bb8c4aac88757e287540d5fd4400e" },
  { originalId: 652347, market: "spread", result: "win", sourceSha256: "5dcb76855a00cf26a54a648cddbfb6956b45b3a70f82bbaf36c2305fb57cfd11" },
  { originalId: 652348, market: "total", result: "win", sourceSha256: "a3a0429e71de1ffcaffa8d7991f01187dc29a9aaa4c6164fd4256fb5f69299e8" },
] as const;
const VERIFIED_FINAL = { provider: "balldontlie", providerGameId: 10883720, season: 2026,
  away: "Creighton", home: "Michigan", awayScore: 99, homeScore: 73,
  sourceObservation: { capturedAt: "2026-11-29T14:21:47.782Z", endpoint: "https://api.balldontlie.io/ncaab/v1/games",
    providerStartAt: "2026-11-24T22:55:00.000Z", providerStatus: "post", providerStatusState: "final",
    providerPeriodDetail: "Final", homeTeamId: 118, awayTeamId: 84,
    homeFirstHalf: 38, awayFirstHalf: 59, homeSecondHalf: 35, awaySecondHalf: 40 } } as const;

function stable(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  const row = value as Record<string, unknown>;
  return `{${Object.keys(row).sort().map(key => `${JSON.stringify(key)}:${stable(row[key])}`).join(",")}}`;
}
function sourceHash(record: PredictionRecordRow, grade: PredictionGradeRow): string {
  return createHash("sha256").update(stable({ record, grade })).digest("hex");
}
function insertShape(record: PredictionRecordRow): PredictionRecordRow {
  const copy = { ...record }; delete copy.id; delete copy.created_at; return copy;
}

export function cbbResultCorrectionSupersededRecordId(args: {
  modelVersion?: string | null; correctionRelease?: unknown; supersedesPredictionRecordId?: unknown;
}): number | null {
  return args.modelVersion === CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION
    && args.correctionRelease === CBB_PUBLISHED_RESULT_CORRECTION_RELEASE
    && CBB_APPROVED_RESULT_CORRECTIONS.some(a => a.originalId === args.supersedesPredictionRecordId)
    ? args.supersedesPredictionRecordId as number : null;
}

export function buildApprovedCbbResultCorrection(record: PredictionRecordRow, grade: PredictionGradeRow): PredictionRecordRow {
  const approval = CBB_APPROVED_RESULT_CORRECTIONS.find(a => a.originalId === record.id);
  if (!approval || sourceHash(record, grade) !== approval.sourceSha256 || record.sport !== "cbb"
    || record.external_id !== VERIFIED_FINAL.providerGameId || record.game_id !== 277795
    || record.market !== approval.market || !record.locked_at || grade.result !== "void"
    || grade.prediction_record_id !== record.id) throw Error("CBB result correction refuses changed or unapproved original");
  return { ...insertShape(record), model_version: CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION,
    prediction_source: "cbb_owner_approved_original_pick_result_correction",
    snapshot_json: { ...record.snapshot_json,
      tracking_correction_release: CBB_PUBLISHED_RESULT_CORRECTION_RELEASE,
      supersedes_prediction_record_id: record.id!,
      original_model_version: record.model_version,
      tracking_correction: { release: CBB_PUBLISHED_RESULT_CORRECTION_RELEASE, owner_approved_on: "2026-11-29",
        reason: "provider_postponed_void_replaced_by_verified_exact_event_final",
        source_sha256: approval.sourceSha256, original_record: record, original_grade: grade,
        verified_final: VERIFIED_FINAL, corrected_result: approval.result },
    } };
}

/** Only the append-only correction copy receives approved result facts. No
 * override applies to the original row or any other event/lock/pick/price. */
export function approvedCbbResultCorrectionFinal(record: PredictionRecordRow): { home_score: number; away_score: number; status: string } | null {
  if (record.model_version !== CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION) return null;
  const receipt = record.snapshot_json?.tracking_correction as {
    original_record?: PredictionRecordRow; original_grade?: PredictionGradeRow;
  } | undefined;
  if (!receipt?.original_record || !receipt.original_grade) throw Error("CBB result correction source receipt missing");
  const expected = buildApprovedCbbResultCorrection(receipt.original_record, receipt.original_grade);
  if (stable(insertShape(record)) !== stable(expected)) throw Error("CBB result correction differs from exact original copy");
  return { home_score: VERIFIED_FINAL.homeScore, away_score: VERIFIED_FINAL.awayScore, status: "STATUS_FINAL" };
}

/** History queries retain narrow projections. Hydrate only these at-most-three
 * approved copies when a read-only settlement audit needs exact source law. */
export async function hydrateCbbResultCorrectionRecords(client: SupabaseClient, records: PredictionRecordRow[], signal?: AbortSignal): Promise<PredictionRecordRow[]> {
  const candidates = records.filter(row => row.model_version === CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION);
  if (!candidates.length) return records;
  if (candidates.length > CBB_APPROVED_RESULT_CORRECTIONS.length || candidates.some(row => !row.id)) throw Error("CBB correction hydration scope invalid");
  let query = client.from("prediction_records").select("*").eq("sport", "cbb")
    .eq("model_version", CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION).in("id", candidates.map(row => row.id!));
  if (signal) query = query.abortSignal(signal);
  const read = await query;
  if (read.error || read.data?.length !== candidates.length) throw Error(`CBB correction hydration incomplete: ${read.error?.message ?? "missing records"}`);
  const full = new Map<number, PredictionRecordRow>();
  for (const row of read.data) {
    if (!candidates.some(candidate => candidate.id === row.id) || full.has(row.id)) throw Error("CBB correction hydration identity invalid");
    approvedCbbResultCorrectionFinal(row as PredictionRecordRow); full.set(row.id, row as PredictionRecordRow);
  }
  return records.map(row => full.get(row.id!) ?? row);
}

/** Existing leased CBB writer only. SELECT/INSERT, never UPDATE/DELETE, no
 * providers or models. Copies carry both full original rows and their hash. */
export async function writeApprovedCbbResultCorrections(client: SupabaseClient): Promise<number> {
  const ids = CBB_APPROVED_RESULT_CORRECTIONS.map(a => a.originalId);
  const [originals, grades, existing] = await Promise.all([
    client.from("prediction_records").select("*").in("id", ids),
    client.from("prediction_grades").select("*").in("prediction_record_id", ids),
    client.from("prediction_records").select("*").eq("sport", "cbb").eq("model_version", CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION),
  ]);
  for (const result of [originals, grades, existing]) if (result.error) throw Error(`CBB approved result read failed: ${result.error.message}`);
  if (originals.data?.length !== ids.length || grades.data?.length !== ids.length) throw Error("CBB approved original set incomplete");
  const copies = originals.data.map(record => buildApprovedCbbResultCorrection(record as PredictionRecordRow,
    grades.data!.find(grade => grade.prediction_record_id === record.id) as PredictionGradeRow));
  const present = new Set<number>();
  for (const row of existing.data ?? []) {
    approvedCbbResultCorrectionFinal(row as PredictionRecordRow);
    const id = cbbResultCorrectionSupersededRecordId({ modelVersion: row.model_version,
      correctionRelease: row.snapshot_json?.tracking_correction_release,
      supersedesPredictionRecordId: row.snapshot_json?.supersedes_prediction_record_id });
    if (id === null || present.has(id)) throw Error("CBB approved result correction identity mismatch");
    present.add(id);
  }
  const pending = copies.filter(row => !present.has(row.snapshot_json!.supersedes_prediction_record_id as number));
  if (!pending.length) return 0;
  const inserted = await client.from("prediction_records").insert(pending).select("id");
  if (inserted.error || inserted.data?.length !== pending.length) throw Error(`CBB approved result insert failed: ${inserted.error?.message ?? "incomplete"}`);
  return pending.length;
}
