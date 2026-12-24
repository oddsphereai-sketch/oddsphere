import manifest from "./fixtures/nbaRetainedTrackingDec12.json";
import dec23 from "./fixtures/nbaRetainedTrackingDec23.json";
import type { PredictionGradeRow } from "../../types/domain/Tracking";
import type { PredictionRecordRow } from "../../types/domain/Tracking";

export const NBA_RETAINED_TRACKING_RELEASE =
  "nba_retained_tracking_2026_12_24_r2_original_dec12_dec23" as const;

if (manifest.release !== "nba_retained_tracking_2026_12_13_r1_original_dec12" || manifest.records.length !== 21 ||
    new Set(manifest.records.map(record => record.gameId)).size !== 7) {
  throw new Error("Invalid reviewed NBA retained tracking manifest");
}
if (dec23.records.length !== 45 || new Set(dec23.records.map(record => record.gameId)).size !== 15) throw new Error("Invalid reviewed Dec23 NBA publication");
const originals = new Map([...manifest.records, ...dec23.records].map(record => [record.recordId, record]));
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
  if (record.sport !== "nba" || !["2026-12-12", "2026-12-23"].includes(record.slate_date) ||
      record.locked_at !== null || record.id === undefined) return false;
  const original = originals.get(record.id);
  if (!original) return false;
  return Object.entries(original.original).every(([key, value]) =>
    originalScalar(record[key as keyof PredictionRecordRow], key) === originalScalar(value, key));
}

/** Restore the last successfully published page, including its later quote
 * and grade. Literal saved fields take precedence over the earlier unsealed
 * capture; no model runs, stored-row updates or synthetic lock timestamps. */
export function withReviewedNbaPublishedTracking(record: PredictionRecordRow): PredictionRecordRow {
  if (!isReviewedNbaRetainedTrackingRecord(record)) return record;
  return { ...record, ...originals.get(record.id!)!.publicationFields } as PredictionRecordRow;
}

/** The saved Dec23 page differs from one unsealed Spread row. Render that
 * original public contract's independently verified result without rewriting
 * its raw row, raw grade, or inventing a successful historical lock. */
export function withReviewedNbaPublishedGrade(record: PredictionRecordRow, grade: PredictionGradeRow | null): PredictionGradeRow | null {
  if (!grade || record.id === undefined || record.locked_at !== null || record.sport !== "nba" || record.slate_date !== "2026-12-23") return grade;
  const saved = dec23.records.find(row => row.recordId === record.id);
  if (!saved) return grade;
  const expected = { ...saved.original, ...saved.publicationFields };
  if (!Object.entries(expected).every(([key, value]) => originalScalar(record[key as keyof PredictionRecordRow], key) === originalScalar(value, key))) return grade;
  if (grade.result !== saved.originalResult || grade.actual_home_score !== saved.actualHomeScore || grade.actual_away_score !== saved.actualAwayScore) throw new Error("Reviewed NBA original settlement evidence changed");
  if (grade.result === saved.publishedResult) return grade;
  return { ...grade, result: saved.publishedResult as PredictionGradeRow["result"], win: saved.publishedResult === "win", loss: saved.publishedResult === "loss", push: saved.publishedResult === "push", pending: false, void: false };
}
