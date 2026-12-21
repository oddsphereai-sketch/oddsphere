import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildCfbTotalLearningContext, cfbTotalLearningFeatures, cfbTotalLearningSeed, predictCfbSequentialTotal, updateCfbTotalLearningState, type CfbTotalLearningObservation, type CfbTotalLearningState } from "../lib/services/football/cfbTotalSequentialLearning";
import { cfbTotalFeedbackObservation, loadCfbTotalLearningContext } from "../lib/services/football/cfbTotalLearningContext";
import { CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE, CFB_CONDITIONAL_TOTAL_RELEASE, CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256, CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256, CFB_TOTAL_R5_FAMILY, CFB_TOTAL_R65_FAMILY } from "../lib/services/football/cfbConditionalTotalVersion";
import { CFB_V1_DECISION_RELEASE } from "../lib/services/football/cfbV1Decision";

async function main() {
const asOf = "2026-12-22T21:00:00Z", context = buildCfbTotalLearningContext({ asOf: "2026-12-21T15:00:00Z", observations: [] })!;
const features = cfbTotalLearningFeatures({ readerConditionalOver: .56, marketConditionalOver: .50, independentMargin: 10, referenceMean: 55.5 });
const prediction = predictCfbSequentialTotal(context, features), over = prediction.conditionalOver, side = over >= .5 ? "over" : "under";
const row = {
  id: 900001, external_id: 999001, game_date: "2026-12-21T17:00:00Z", locked_at: "2026-12-21T16:00:00Z", published_at: "2026-12-21T16:00:00Z", created_at: "2026-12-21T16:00:01Z",
  side, line_value: 55.5, model_probability: side === "over" ? over : 1 - over,
  applied: true, headRelease: CFB_CONDITIONAL_TOTAL_RELEASE, calibrationRelease: CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE,
  runtimeHead: CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256, scientificHead: CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256,
  headGameId: "999001", headAsOf: "2026-12-21T16:00:00Z", learning: prediction,
  readerConditional: .56, marketConditional: .50, referenceMean: 55.5, rawMargin: 10, targetConditional: over,
  contract: { line: 55.5, overProbability: over, underProbability: 1 - over, pushProbability: 0, expectedTotal: 57, pmfSha256: "a".repeat(64) },
  prediction_grades: { result: side === "over" ? "win" : "loss", actual_home_score: 35, actual_away_score: 25, actual_total: 60, grade_source: "auto_score_ingest", graded_at: "2026-12-21T20:30:00Z" },
};
const original = JSON.stringify(row), parsed = cfbTotalFeedbackObservation(row, asOf);
assert(parsed.observation);
assert.equal(parsed.observation.overWon, true);
assert.equal(cfbTotalFeedbackObservation({ ...row, prediction_grades: [row.prediction_grades] }, asOf).observation?.overWon, true);
assert.equal(JSON.stringify(row), original, "learning cannot mutate an original record");
for (const [name, change] of [
  ["head", { scientificHead: "wrong" }], ["price contract", { line_value: 54.5 }],
  ["model probability", { model_probability: .01 }], ["feature ownership", { rawMargin: 100 }],
  ["result", { prediction_grades: { ...row.prediction_grades, result: side === "over" ? "loss" : "win" } }],
  ["score", { prediction_grades: { ...row.prediction_grades, actual_total: 70 } }],
  ["lock clock", { headAsOf: "2026-12-21T16:01:00Z" }],
  ["posterior", { learning: { ...prediction, logitMean: prediction.logitMean + 1 } }],
] as const) assert.equal(cfbTotalFeedbackObservation({ ...row, ...change }, asOf).observation, null, name);
assert.equal(cfbTotalFeedbackObservation(row, row.prediction_grades.graded_at).observation, null, "a result cannot teach its own availability instant");
assert.equal(cfbTotalFeedbackObservation({ ...row, created_at: "2026-12-23T00:00:00Z" }, asOf).observation, null);
assert.equal(cfbTotalFeedbackObservation({ ...row, prediction_grades: { ...row.prediction_grades, grade_source: "owner_correction" } }, asOf).observation, null);
assert.equal(cfbTotalFeedbackObservation({ ...row, applied: false }, asOf).observation, null);
assert.equal(cfbTotalFeedbackObservation({ ...row, line_value: 60, contract: { ...row.contract, line: 60 }, prediction_grades: { ...row.prediction_grades, result: "push" } }, asOf).observation, null);

const observation = parsed.observation;
const before = cfbTotalLearningSeed(), snapshot = JSON.stringify(before), updated = updateCfbTotalLearningState(before, [observation]);
assert.equal(JSON.stringify(before), snapshot, "state update is pure");
assert.equal(updated.observationCount, before.observationCount + 1);
assert.deepEqual(updateCfbTotalLearningState(updated, [observation]), updated, "one game can teach only once");
assert.throws(() => updateCfbTotalLearningState(before, [observation, observation]), /duplicate game/);
assert.throws(() => updateCfbTotalLearningState(before, [{ ...observation, finalAt: observation.forecastAt }]), /clock/);
const sameDay = buildCfbTotalLearningContext({ asOf: "2026-12-21T20:30:01Z", observations: [observation] })!;
assert.equal(sameDay.observationCount, updated.observationCount, "actual grade clocks admit same-day information without a new waiting quota");
assert.equal(buildCfbTotalLearningContext({ asOf: before.knownAt, observations: [] }), null, "future bootstrap information cannot serve an earlier request");
const noFuture = buildCfbTotalLearningContext({ asOf: "2026-12-21T20:00:00Z", observations: [observation] })!;
assert.equal(noFuture.observationCount, before.observationCount);
assert(predictCfbSequentialTotal(sameDay, features).conditionalOver > over, "an Over result must update in the right direction");
const underState = updateCfbTotalLearningState(before, [{ ...observation, overWon: false }]);
const underContext = buildCfbTotalLearningContext({ asOf, observations: [], seed: underState })!;
assert(predictCfbSequentialTotal(underContext, features).conditionalOver < over);
assert.throws(() => predictCfbSequentialTotal(context, [1]), /input/);

// A known stationary truth must be learned once, not fed back as a corrected label.
const neutral: CfbTotalLearningState = { mean: Array(7).fill(0), covariance: Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => Number(i === j))), knownAt: "2026-12-20T00:00:00Z", consumedGameIds: [], observationCount: 0 };
const stationary: CfbTotalLearningObservation[] = Array.from({ length: 400 }, (_, i) => ({ recordId: i + 1, providerGameId: `stationary-${i}`, forecastAt: "2026-12-21T16:00:00Z", finalAt: "2026-12-21T20:30:00Z", features: [1, 0, 0, 0, 0, 0, 0], overWon: i % 5 < 3 }));
const learned = buildCfbTotalLearningContext({ asOf, observations: stationary, seed: neutral })!;
const learnedP = predictCfbSequentialTotal(learned, [1, 0, 0, 0, 0, 0, 0]).conditionalOver;
assert(learnedP > .59 && learnedP < .61, `stationary probability${learnedP}`);

function fakeClient(rows: unknown[], overflow = false) {
  const reads: { offset: number; count: number }[] = [];
  const client = { from(table: string) {
    assert.equal(table, "prediction_records");
    let offset = 0, end = 0;
    const q = {
      select() { return q; }, eq() { return q; },
      in(column: string, values: string[]) { assert.equal(column, "model_version"); assert.deepEqual(values, [CFB_V1_DECISION_RELEASE, CFB_TOTAL_R5_FAMILY.decision, CFB_TOTAL_R65_FAMILY.decision]); return q; },
      is(column: string) { assert.equal(column, "snapshot_json->supersedes_prediction_record_id"); return q; }, not() { return q; }, gte() { return q; }, lt() { return q; }, order() { return q; },
      range(first: number, last: number) { offset = first; end = last; return q; },
      async abortSignal() { reads.push({ offset, count: end - offset + 1 }); return { data: overflow ? Array(end - offset + 1).fill({}) : rows.slice(offset, end + 1), error: null }; },
    };
    return q;
  } } as unknown as SupabaseClient;
  return { client, reads };
}
const db = fakeClient([row]);
const loaded = await loadCfbTotalLearningContext({ client: db.client, asOf, season: 2026, decisionRelease: CFB_V1_DECISION_RELEASE });
assert.equal(loaded.context?.observationCount, before.observationCount + 1);
assert.equal(loaded.refused.length, 0);
assert.deepEqual(db.reads, [{ offset: 0, count: 500 }]);
const duplicate = fakeClient([row, { ...row, id: 900002 }]);
const duplicateLoaded = await loadCfbTotalLearningContext({ client: duplicate.client, asOf, season: 2026, decisionRelease: CFB_V1_DECISION_RELEASE });
assert.equal(duplicateLoaded.context?.observationCount, before.observationCount);
assert.equal(duplicateLoaded.refused.length, 2, "duplicate originals cannot be chosen by their result");
const capped = fakeClient([], true);
await assert.rejects(loadCfbTotalLearningContext({ client: capped.client, asOf, season: 2026, decisionRelease: CFB_V1_DECISION_RELEASE }), /row bound/);
assert.equal(capped.reads.length, 6);
console.log("CFB sequential Total: original facts/clocks, pure one-time updates, both directions, uncertainty, stationary truth, bounded GET-only discovery and duplicate refusal passed.");

}
main().catch(error => { console.error(error); process.exitCode = 1; });
