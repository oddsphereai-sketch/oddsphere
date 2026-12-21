import type { SupabaseClient } from "@supabase/supabase-js";
import { updateCfbTeamMarginState, type CfbTeamMarginObservation } from "./cfbTeamMarginCalibration";
import { CFB_TEAM_MARGIN_NOISE_MULTIPLIER, cfbTeamMarginSeed, cfbTeamMarginStateHash, type CfbTeamMarginContext } from "./cfbTeamMarginForecast";
import { CFB_TEAM_MARGIN_ARTIFACT_SHA256, CFB_TEAM_MARGIN_CALIBRATION_RELEASE, CFB_TEAM_MARGIN_FIRST_DECISION_RELEASE, CFB_TEAM_MARGIN_RELEASE } from "./cfbTeamMarginVersion";

const object = (v: unknown): Record<string, unknown> | null => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : null;
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Admit only original matching-head automatic finals; no legacy reconstruction. */
export function cfbTeamMarginFeedbackObservation(value: unknown, asOf: string): { observation: CfbTeamMarginObservation | null; refused?: string } {
  const row = object(value), now = Date.parse(asOf);
  if (!row || !Number.isFinite(now)) return { observation: null, refused: "record_clock_shape" };
  const grades = row.prediction_grades;
  const grade = object(Array.isArray(grades) && grades.length === 1 ? grades[0] : grades);
  if (!grade || grade.grade_source !== "auto_score_ingest" || !["win", "loss", "push"].includes(String(grade.result))) return { observation: null };
  const finalAt = String(grade.graded_at ?? "");
  if (!Number.isFinite(Date.parse(finalAt)) || Date.parse(finalAt) >= now) return { observation: null };
  if (!finite(row.odds_american) || Math.abs(row.odds_american) < 100) return { observation: null };
  const r = object(row.receipt);
  if (!r || r.applied !== true) return { observation: null };
  if (r.release !== CFB_TEAM_MARGIN_RELEASE || r.calibrationRelease !== CFB_TEAM_MARGIN_CALIBRATION_RELEASE || r.artifactSha256 !== CFB_TEAM_MARGIN_ARTIFACT_SHA256 || String(r.providerGameId) !== String(row.external_id)) return { observation: null, refused: "head_identity" };
  const identity = object(row.identity);
  if (!identity || identity.homeId !== r.homeId || identity.awayId !== r.awayId) return { observation: null, refused: "original_team_identity" };
  const forecastAt = String(r.asOf), locked = Date.parse(String(row.locked_at)), game = Date.parse(String(row.game_date)), published = Date.parse(String(row.published_at)), created = Date.parse(String(row.created_at));
  if (!Number.isFinite(locked) || !Number.isFinite(game) || !Number.isFinite(published) || !Number.isFinite(created) || !Number.isFinite(Date.parse(forecastAt)) || Date.parse(forecastAt) !== locked || locked >= game || Date.parse(finalAt) < game || published > game || created >= game || created > now || !(Date.parse(String(r.stateKnownAt)) < locked)) return { observation: null, refused: "original_knowledge_clock" };
  const home = grade.actual_home_score, away = grade.actual_away_score;
  if (!finite(home) || !finite(away) || !Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0 || !Number.isSafeInteger(row.id) || !Number.isSafeInteger(r.homeId) || !Number.isSafeInteger(r.awayId) || r.homeId === r.awayId || !finite(r.originalMean) || !finite(r.originalVariance) || !(r.originalVariance > 0) || !finite(r.correction) || !finite(r.parameterVariance) || !(r.parameterVariance > 0) || !finite(r.targetMean) || !finite(r.targetVariance) || Math.abs(r.originalMean + r.correction - r.targetMean) > 1e-8 || Math.abs(CFB_TEAM_MARGIN_NOISE_MULTIPLIER * r.originalVariance + r.parameterVariance - r.targetVariance) > 1e-7 || typeof r.stateSha256 !== "string" || !/^[a-f0-9]{64}$/.test(r.stateSha256)) return { observation: null, refused: "original_moment_contract" };
  const line = row.line_value;
  if (!finite(line) || !["home", "away"].includes(String(row.side))) return { observation: null, refused: "original_spread_contract" };
  const result = (row.side === "home" ? home - away : away - home) + line;
  if (grade.result !== (result > 0 ? "win" : result < 0 ? "loss" : "push")) return { observation: null, refused: "score_result" };
  return { observation: { providerGameId: String(row.external_id), homeId: r.homeId as number, awayId: r.awayId as number, forecastAt, finalAt, originalMean: r.originalMean, originalVariance: r.originalVariance, actualMargin: home - away } };
}

/** Bounded, SELECT-only feedback through the existing leased CFB writer. */
export async function loadCfbTeamMarginContext(args: { client: SupabaseClient; asOf: string; season: number; decisionRelease: string }) {
  if (args.season !== 2026) throw new Error("CFB team Margin seed season mismatch");
  const seed = cfbTeamMarginSeed();
  if (!Number.isFinite(Date.parse(args.asOf)) || Date.parse(args.asOf) <= Date.parse(seed.knownAt)) return { context: null, sourceRows: 0, refused: [] as { recordId: number | null; reason: string }[] };
  const observations: CfbTeamMarginObservation[] = [], refused: { recordId: number | null; reason: string }[] = [];
  let sourceRows = 0, exhausted = false;
  for (let offset = 0; offset <= 2_500; offset += 500) {
    const count = offset === 2_500 ? 1 : 500;
    const result = await args.client.from("prediction_records")
      .select("id,external_id,game_date,locked_at,published_at,created_at,side,line_value,odds_american,identity:snapshot_json->team_margin_identity_at_lock,receipt:snapshot_json->authoritative_forecast->teamMarginReceipt,prediction_grades(result,actual_home_score,actual_away_score,grade_source,graded_at)")
      .eq("sport", "cfb").eq("market", "spread").in("model_version", [...new Set([args.decisionRelease, CFB_TEAM_MARGIN_FIRST_DECISION_RELEASE])])
      .eq("prediction_source", "cfb_forward_evidence_t60").is("snapshot_json->supersedes_prediction_record_id", null).not("locked_at", "is", null).not("odds_american", "is", null)
      .gte("game_date", `${args.season}-01-01T00:00:00Z`).lt("game_date", `${args.season + 1}-03-01T00:00:00Z`)
      .order("id", { ascending: true }).range(offset, offset + count - 1).abortSignal(AbortSignal.timeout(8_000));
    if (result.error) throw new Error(`CFB team Margin feedback read failed: ${result.error.message}`);
    if (offset === 2_500 && result.data?.length) throw new Error("CFB team Margin feedback season bound");
    for (const row of result.data ?? []) {
      sourceRows++;
      const parsed = cfbTeamMarginFeedbackObservation(row, args.asOf);
      if (parsed.observation) observations.push(parsed.observation);
      if (parsed.refused) refused.push({ recordId: Number(object(row)?.id) || null, reason: parsed.refused });
    }
    if ((result.data?.length ?? 0) < count) { exhausted = true; break; }
  }
  if (!exhausted) throw new Error("CFB team Margin feedback pagination incomplete");
  const counts = new Map<string, number>();
  for (const o of observations) counts.set(o.providerGameId, (counts.get(o.providerGameId) ?? 0) + 1);
  const unique = observations.filter(o => {
    if (counts.get(o.providerGameId) === 1) return true;
    refused.push({ recordId: null, reason: "duplicate_original_game" }); return false;
  });
  const state = updateCfbTeamMarginState(seed, unique, args.asOf);
  const context: CfbTeamMarginContext = { ...state, asOf: args.asOf, stateSha256: cfbTeamMarginStateHash(state) };
  return { context, sourceRows, refused };
}
