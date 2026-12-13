import manifest from "./fixtures/nbaRetainedTrackingDec12.json";
import type { PredictionRecordRow } from "../../types/domain/Tracking";

export const NBA_RETAINED_TRACKING_RELEASE =
  "nba_retained_tracking_2026_12_13_r1_original_dec12" as const;

if (manifest.release !== NBA_RETAINED_TRACKING_RELEASE || manifest.records.length !== 21 ||
    new Set(manifest.records.map(record => record.gameId)).size !== 7) {
  throw new Error("Invalid reviewed NBA retained tracking manifest");
}
const originals = new Map(manifest.records.map(record => [record.recordId, record]));
const clockFields = new Set(["game_date", "published_at", "created_at", "locked_at"]);

function originalScalar(value: unknown, key: string): unknown {
  if (clockFields.has(key) && value !== null && typeof value === "string") {
    const at = Date.parse(value);
    return Number.isFinite(at) ? new Date(at).toISOString() : value;
  }
  return value;
}

/** Exact owner-requested historical cohort only. A missed formal lock is never
 * fabricated. Match every original scalar before admitting its saved page;
 * no full historical snapshot query or new forecast/settlement is required. */
export function isReviewedNbaRetainedTrackingRecord(record: PredictionRecordRow): boolean {
  if (record.sport !== "nba" || record.slate_date !== "2026-12-12" ||
      record.locked_at !== null || record.id === undefined) return false;
  const original = originals.get(record.id);
  if (!original) return false;
  return Object.entries(original.original).every(([key, value]) =>
    originalScalar(record[key as keyof PredictionRecordRow], key) === value);
}

/** Restore the last successfully published page, including its later quote
 * and grade. Literal saved fields take precedence over the earlier unsealed
 * capture; no model runs, stored-row updates or synthetic lock timestamps. */
export function withReviewedNbaPublishedTracking(record: PredictionRecordRow): PredictionRecordRow {
  if (!isReviewedNbaRetainedTrackingRecord(record)) return record;
  return { ...record, ...originals.get(record.id!)!.publicationFields } as PredictionRecordRow;
}
