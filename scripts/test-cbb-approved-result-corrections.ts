import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PredictionGradeRow, PredictionRecordRow } from "../lib/types/domain/Tracking";
import { approvedCbbResultCorrectionFinal, buildApprovedCbbResultCorrection, CBB_APPROVED_RESULT_CORRECTIONS,
  CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION, CBB_PUBLISHED_RESULT_CORRECTION_RELEASE,
  writeApprovedCbbResultCorrections, hydrateCbbResultCorrectionRecords } from "../lib/services/cbb/cbbPublishedResultCorrection";
import { gradeStoredTrackingRecord } from "../lib/services/predictionGradingService";
import { trackingCorrectionSupersededRecordId } from "../lib/services/tracking/trackingCorrectionPrecedence";

async function main() {
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only-no-network";
globalThis.fetch = async () => { throw Error("test forbids real network I/O"); };
const { dedupePredictionRecordsForTracking } = await import("../lib/services/trackingAggregateService");
const { preferAppendOnlyWinnerTrackingCorrections } = await import("../lib/services/tracking/winnerAccuracyScorecardQuery");
const { inspectTrackingSettlements } = await import("../lib/services/audit/trackingIntegrityAudit");
const originals = JSON.parse(readFileSync("scripts/fixtures/cbb-owner-approved-original-voids-20261129.json", "utf8")) as
  { record: PredictionRecordRow; grade: PredictionGradeRow }[];
const before = JSON.stringify(originals);
const copies = originals.map(({ record, grade }, i) => ({ ...buildApprovedCbbResultCorrection(record, grade), id: 990000 + i }));
for (const [i, { record, grade }] of originals.entries()) {
  const game = { game_date: record.game_date, status: "STATUS_POSTPONED", home_score: null, away_score: null, first_inning_runs: null };
  assert.equal(gradeStoredTrackingRecord(record, game).result, "void", "original settlement law is unchanged");
  assert.equal(approvedCbbResultCorrectionFinal(record), null);
  assert.equal(gradeStoredTrackingRecord(copies[i], game).result, CBB_APPROVED_RESULT_CORRECTIONS[i].result);
  assert.deepEqual(copies[i].snapshot_json?.tracking_correction &&
    (copies[i].snapshot_json.tracking_correction as { original_grade: unknown }).original_grade, grade);
  for (const key of Object.keys(record) as (keyof PredictionRecordRow)[]) {
    if (["id", "created_at", "model_version", "prediction_source", "snapshot_json"].includes(key)) continue;
    assert.deepEqual(copies[i][key], record[key], `original ${key} retained`);
  }
  for (const mutate of [
    (r: PredictionRecordRow) => { r.odds_american = -999; },
    (r: PredictionRecordRow) => { r.pick = "changed"; },
    (r: PredictionRecordRow) => { r.line_value = 100; },
    (r: PredictionRecordRow) => { r.locked_at = "2026-11-25T00:00:00Z"; },
    (r: PredictionRecordRow) => { r.model_probability = .999; },
    (r: PredictionRecordRow) => { r.external_id = 10883804; },
  ]) {
    const bad = structuredClone(copies[i]); mutate(bad);
    assert.throws(() => approvedCbbResultCorrectionFinal(bad), /differs/);
    const changed = structuredClone(record); mutate(changed);
    assert.throws(() => buildApprovedCbbResultCorrection(changed, grade), /changed or unapproved/);
  }
  assert.throws(() => gradeStoredTrackingRecord(copies[i], { ...game, game_date: "2026-11-25T19:30:00Z" }), /identity/);
  assert.throws(() => gradeStoredTrackingRecord(copies[i], { ...game, status: "STATUS_FINAL", home_score: 100, away_score: 90 }), /identity/);
}
const combined = [...originals.map(x => x.record), ...copies];
assert.deepEqual(dedupePredictionRecordsForTracking(combined).map(r => r.id).sort(), copies.map(r => r.id).sort());
assert.deepEqual(dedupePredictionRecordsForTracking([...combined].reverse()).map(r => r.id).sort(), copies.map(r => r.id).sort());
const winnerRows = combined.map(r => ({ ...r, id: r.id!,
  tracking_correction_release: r.snapshot_json?.tracking_correction_release as string | null,
  supersedes_prediction_record_id: r.snapshot_json?.supersedes_prediction_record_id as number | null }));
assert.deepEqual(preferAppendOnlyWinnerTrackingCorrections(winnerRows).map(r => r.id), copies.map(r => r.id));
assert.equal(trackingCorrectionSupersededRecordId({ modelVersion: CBB_PUBLISHED_RESULT_CORRECTION_MODEL_VERSION,
  correctionRelease: CBB_PUBLISHED_RESULT_CORRECTION_RELEASE, supersedesPredictionRecordId: 653541 }), null);
assert.equal(JSON.stringify(originals), before);
const narrowCopies = copies.map(row => ({ ...row, snapshot_json: null }));
const hydrationCalls: string[] = [];
const hydrateClient = { from(table: string) {
  assert.equal(table, "prediction_records"); hydrationCalls.push(table);
  const q = { select() { return q; }, eq() { return q; }, in(_key: string, ids: number[]) {
    assert.deepEqual(ids, copies.map(r => r.id)); return q; },
    then(resolve: (v: unknown) => unknown) { return Promise.resolve(resolve({ data: structuredClone(copies), error: null })); } }; return q;
} } as unknown as SupabaseClient;
assert.deepEqual(await hydrateCbbResultCorrectionRecords(hydrateClient, originals.map(r => r.record)), originals.map(r => r.record));
assert.deepEqual(hydrationCalls, []);
const hydrated = await hydrateCbbResultCorrectionRecords(hydrateClient, narrowCopies);
assert.deepEqual(hydrated, copies);
const finalGrades = new Map(hydrated.map(r => [r.id!, gradeStoredTrackingRecord(r, { status: "STATUS_POSTPONED",
  game_date: r.game_date, home_score: null, away_score: null, first_inning_runs: null })]));
assert.deepEqual(inspectTrackingSettlements({ records: hydrated, now: "2026-11-29T16:00:00Z", grades: finalGrades,
  games: new Map([[277795, { status: "STATUS_POSTPONED", game_date: originals[0].record.game_date,
    home_score: null, away_score: null, first_inning_runs: null }]]) }), []);

const inserted: PredictionRecordRow[] = [];
const mutations: string[] = [];
function mockClient(failRead = false) {
  return { from(table: string) {
    const filters: [string, unknown][] = [];
    let inserting: PredictionRecordRow[] | null = null;
    const query = {
      select() { return query; }, eq(k: string, v: unknown) { filters.push([k, v]); return query; }, in() { return query; },
      insert(rows: PredictionRecordRow[]) { assert.equal(table, "prediction_records"); inserting = rows; mutations.push("insert"); return query; },
      update() { throw Error("original UPDATE forbidden"); }, delete() { throw Error("original DELETE forbidden"); }, upsert() { throw Error("original UPSERT forbidden"); },
      then(resolve: (value: unknown) => unknown) {
        if (failRead) return Promise.resolve(resolve({ data: null, error: { message: "read failed" } }));
        if (inserting) { inserted.push(...structuredClone(inserting)); return Promise.resolve(resolve({ data: inserting.map((_, i) => ({ id: 990000 + i })), error: null })); }
        const data = table === "prediction_grades" ? originals.map(x => x.grade)
          : filters.some(([key]) => key === "model_version") ? inserted : originals.map(x => x.record);
        return Promise.resolve(resolve({ data: structuredClone(data), error: null }));
      },
    }; return query;
  } } as unknown as SupabaseClient;
}
assert.equal(await writeApprovedCbbResultCorrections(mockClient()), 3);
assert.equal(await writeApprovedCbbResultCorrections(mockClient()), 0);
assert.deepEqual(mutations, ["insert"]);
assert.equal(JSON.stringify(originals), before);
await assert.rejects(writeApprovedCbbResultCorrections(mockClient(true)), /read failed/);
const poisoned = structuredClone(inserted[0]); poisoned.pick = "changed"; inserted[0] = poisoned;
await assert.rejects(writeApprovedCbbResultCorrections(mockClient()), /differs/);
console.log("CBB exact owner-approved result copies: original writer immutability, complete source/grade retention, scoped final facts, reader precedence, idempotency and failure controls passed.");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
