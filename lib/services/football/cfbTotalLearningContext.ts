import type { SupabaseClient } from "@supabase/supabase-js";
import { CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE, CFB_CONDITIONAL_TOTAL_RELEASE, CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256, CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256, CFB_TOTAL_LEARNING_RELEASE, CFB_TOTAL_R5_FAMILY, CFB_TOTAL_R65_FAMILY } from "./cfbConditionalTotalVersion";
import { buildCfbTotalLearningContext, cfbTotalLearningFeatures, cfbTotalLearningSeed, cfbTotalPredictiveProbability, type CfbTotalLearningObservation } from "./cfbTotalSequentialLearning";

const object = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** Verify original new-head facts; never reinterpret legacy or corrected rows. */
export function cfbTotalFeedbackObservation(value: unknown, asOf: string): { observation: CfbTotalLearningObservation | null; refused?: string } {
  if (!Number.isFinite(Date.parse(asOf))) return { observation: null, refused: "asof_clock" };
  const row = object(value);
  if (!row) return { observation: null, refused: "record_shape" };
  const gradeValue = row.prediction_grades;
  const grade = object(Array.isArray(gradeValue) && gradeValue.length === 1 ? gradeValue[0] : gradeValue);
  if (!grade || !["win", "loss", "push"].includes(String(grade.result))) return { observation: null };
  if (grade.grade_source !== "auto_score_ingest") return { observation: null };
  const finalAt = typeof grade.graded_at === "string" ? grade.graded_at : "";
  if (!Number.isFinite(Date.parse(finalAt)) || Date.parse(finalAt) >= Date.parse(asOf)) return { observation: null };
  if (typeof row.created_at === "string" && Date.parse(row.created_at) > Date.parse(asOf)) return { observation: null };
  if (row.applied !== true) return { observation: null };
  const evidence = object(row.learning), contract = object(row.contract);
  const line = row.line_value, actual = grade.actual_total, home = grade.actual_home_score, away = grade.actual_away_score;
  const lockedAt = typeof row.locked_at === "string" ? row.locked_at : "", gameAt = typeof row.game_date === "string" ? row.game_date : "";
  if (row.headRelease !== CFB_CONDITIONAL_TOTAL_RELEASE || row.calibrationRelease !== CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE || row.runtimeHead !== CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256 || row.scientificHead !== CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256 || String(row.headGameId) !== String(row.external_id) || evidence?.release !== CFB_TOTAL_LEARNING_RELEASE || !contract) return { observation: null, refused: "head_identity" };
  if (!Number.isFinite(Date.parse(lockedAt)) || Date.parse(lockedAt) !== Date.parse(String(row.headAsOf)) || Date.parse(lockedAt) >= Date.parse(gameAt) || Date.parse(finalAt) < Date.parse(gameAt) || !Number.isFinite(Date.parse(String(evidence.asOf))) || Date.parse(String(evidence.asOf)) > Date.parse(lockedAt) || !Number.isFinite(Date.parse(String(row.published_at))) || Date.parse(String(row.published_at)) > Date.parse(gameAt) || !Number.isFinite(Date.parse(String(row.created_at))) || Date.parse(String(row.created_at)) > Date.parse(asOf)) return { observation: null, refused: "knowledge_clock" };
  if (!finite(line) || !finite(actual) || !finite(home) || !finite(away) || !Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0 || actual !== home + away || contract.line !== line || !["over", "under"].includes(String(row.side))) return { observation: null, refused: "final_contract" };
  if (actual === line) return grade.result === "push" ? { observation: null } : { observation: null, refused: "push_result" };
  const overWon = actual > line, selectedWon = row.side === "over" ? overWon : !overWon;
  if ((grade.result === "win") !== selectedWon) return { observation: null, refused: "score_result" };
  const features = evidence.features, ip = row.readerConditional, mp = row.marketConditional, reference = row.referenceMean, rawMargin = row.rawMargin;
  if (!Array.isArray(features) || features.length !== 7 || !features.every(finite) || !finite(ip) || !(ip > 0 && ip < 1) || !finite(mp) || !(mp > 0 && mp < 1) || !finite(reference) || !finite(rawMargin)) return { observation: null, refused: "feature_shape" };
  const expected = cfbTotalLearningFeatures({ readerConditionalOver: ip, marketConditionalOver: mp, independentMargin: rawMargin, referenceMean: reference });
  if (features.some((x, i) => Math.abs(x - expected[i]!) > 1e-9)) return { observation: null, refused: "original_feature_binding" };
  if (!finite(evidence.logitMean) || !finite(evidence.logitVariance) || !(evidence.logitVariance > 0) || !finite(row.targetConditional) || Math.abs(cfbTotalPredictiveProbability(evidence.logitMean, evidence.logitVariance) - row.targetConditional) > 1e-9 || !finite(contract.pushProbability) || !finite(contract.overProbability) || !finite(contract.underProbability) || Math.abs(contract.overProbability + contract.underProbability - 1) > 1e-8 || !finite(row.model_probability)) return { observation: null, refused: "native_probability_binding" };
  const conditional = (contract.overProbability - 0.5 * contract.pushProbability) / (1 - contract.pushProbability), selectedP = row.side === "over" ? contract.overProbability : contract.underProbability;
  if (!Number.isFinite(conditional) || Math.abs(conditional - row.targetConditional) > 1e-8 || Math.abs(selectedP - row.model_probability) > 1.1e-6) return { observation: null, refused: "stored_probability_binding" };
  if (!Number.isInteger(row.id) || typeof row.external_id !== "number" && typeof row.external_id !== "string") return { observation: null, refused: "record_identity" };
  return { observation: { recordId: row.id as number, providerGameId: String(row.external_id), forecastAt: lockedAt, finalAt, features: [...features] as number[], overWon } };
}

const receipt = "snapshot_json->authoritative_forecast->conditionalTotalReceipt";
const fields = ["id,external_id,game_date,locked_at,published_at,created_at,line_value,side,model_probability", `applied:${receipt}->applied`, `headRelease:${receipt}->release`, `calibrationRelease:${receipt}->calibrationRelease`, `runtimeHead:${receipt}->runtimeHeadSha256`, `scientificHead:${receipt}->scientificHeadSha256`, `headGameId:${receipt}->providerGameId`, `headAsOf:${receipt}->asOf`, `learning:${receipt}->learning`, `contract:${receipt}->finalContract`, `readerConditional:${receipt}->readerConditionalOver`, `marketConditional:${receipt}->marketConditionalOver`, `referenceMean:${receipt}->referenceMean`, `targetConditional:${receipt}->targetConditionalOver`, "rawMargin:snapshot_json->independent_forecast->expectedMarginHome", "prediction_grades(result,actual_total,actual_home_score,actual_away_score,grade_source,graded_at)"].join(",");

/** One bounded slate-level DB read path. This module has no write operation. */
export async function loadCfbTotalLearningContext(args: { client: SupabaseClient; asOf: string; season: number; decisionRelease: string }) {
  const seed = cfbTotalLearningSeed();
  if (Date.parse(args.asOf) <= Date.parse(seed.knownAt)) return { context: null, sourceRows: 0, refused: [] as { recordId: number | null; reason: string }[] };
  if (args.season !== 2026) throw new Error("CFB sequential Total seed is scoped to season2026");
  const observations: CfbTotalLearningObservation[] = [], refused: { recordId: number | null; reason: string }[] = [];
  let sourceRows = 0, exhausted = false;
  for (let offset = 0; offset <= 2_500; offset += 500) {
    const count = offset === 2_500 ? 1 : 500;
    const result = await args.client.from("prediction_records").select(fields)
      .eq("sport", "cfb").eq("market", "total").in("model_version", [...new Set([args.decisionRelease, CFB_TOTAL_R5_FAMILY.decision, CFB_TOTAL_R65_FAMILY.decision])])
      .eq("prediction_source", "cfb_forward_evidence_t60").is("snapshot_json->supersedes_prediction_record_id", null).not("locked_at", "is", null)
      .gte("game_date", `${args.season}-01-01T00:00:00Z`).lt("game_date", `${args.season + 1}-03-01T00:00:00Z`)
      .order("id", { ascending: true }).range(offset, offset + count - 1).abortSignal(AbortSignal.timeout(8_000));
    if (result.error) throw new Error(`CFB Total learning read failed: ${result.error.message}`);
    if (offset === 2_500 && result.data?.length) throw new Error("CFB Total learning season row bound exceeded");
    for (const row of result.data ?? []) {
      sourceRows++;
      const parsed = cfbTotalFeedbackObservation(row, args.asOf);
      if (parsed.observation) observations.push(parsed.observation);
      if (parsed.refused) refused.push({ recordId: Number(object(row)?.id) || null, reason: parsed.refused });
    }
    if ((result.data?.length ?? 0) < count) { exhausted = true; break; }
  }
  if (!exhausted) throw new Error("CFB Total learning pagination incomplete");
  const counts = new Map<string, number>();
  for (const row of observations) counts.set(row.providerGameId, (counts.get(row.providerGameId) ?? 0) + 1);
  const unique = observations.filter(row => {
    if (counts.get(row.providerGameId) === 1) return true;
    refused.push({ recordId: row.recordId, reason: "duplicate_original_game" });
    return false;
  });
  return { context: buildCfbTotalLearningContext({ asOf: args.asOf, observations: unique }), sourceRows, refused };
}
