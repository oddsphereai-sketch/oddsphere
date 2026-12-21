import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cfbTeamMarginTarget, projectCfbTeamMargin, updateCfbTeamMarginState, validateCfbTeamMarginState, type CfbTeamMarginState } from "../lib/services/football/cfbTeamMarginCalibration";
import { applyCfbTeamMarginReader, cfbTeamMarginArtifactHash, cfbTeamMarginSeed, cfbTeamMarginStateHash } from "../lib/services/football/cfbTeamMarginForecast";
import { cfbTeamMarginFeedbackObservation, loadCfbTeamMarginContext } from "../lib/services/football/cfbTeamMarginContext";
import { summarizePmf } from "../lib/services/football/cfbMarketSharpAwareShadow";
import { CFB_V1_DECISION_RELEASE, type CfbV1Forecast } from "../lib/services/football/cfbV1Decision";
import { CFB_TEAM_MARGIN_ARTIFACT_SHA256, CFB_TEAM_MARGIN_CALIBRATION_RELEASE, CFB_TEAM_MARGIN_RELEASE } from "../lib/services/football/cfbTeamMarginVersion";
import { CFB_TEAM_MARGIN_NOISE_MULTIPLIER } from "../lib/services/football/cfbTeamMarginForecast";

async function main() {
  globalThis.fetch = async () => { throw new Error("Synthetic team Margin tests prohibit network"); };
  const artifact = JSON.parse(readFileSync("lib/services/football/modelArtifacts/cfbTeamMarginR1.json", "utf8"));
  const reversed = (v: unknown): unknown => Array.isArray(v) ? v.map(reversed) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reversed(x)])) : v;
  assert.equal(cfbTeamMarginArtifactHash(artifact), CFB_TEAM_MARGIN_ARTIFACT_SHA256);
  assert.equal(cfbTeamMarginArtifactHash(reversed(artifact)), CFB_TEAM_MARGIN_ARTIFACT_SHA256, "production JSON packaging may reorder fields without changing values");
  const changedArtifact = structuredClone(artifact); changedArtifact.seed.mean[0] += 1;
  assert.notEqual(cfbTeamMarginArtifactHash(changedArtifact), CFB_TEAM_MARGIN_ARTIFACT_SHA256, "a changed fitted number still fails exact artifact identity");
  const initial: CfbTeamMarginState = { teams: [1, 2], mean: [0, 0], covariance: [[4, 0], [0, 4]], noiseMultiplier: 1, knownAt: "2026-12-20T00:00:00Z", consumedGameIds: [] };
  const fact = { providerGameId: "one", homeId: 1, awayId: 2, forecastAt: "2026-12-20T01:00:00Z", finalAt: "2026-12-20T05:00:00Z", originalMean: 0, originalVariance: 8, actualMargin: 8 };
  const asOf = "2026-12-21T15:00:00Z", bytes = JSON.stringify(initial);
  const posterior = updateCfbTeamMarginState(initial, [fact], asOf);
  assert.equal(JSON.stringify(initial), bytes);
  // Independent scalar oracle: prior difference variance8, observation variance8.
  assert.deepEqual(posterior.mean, [2, -2]);
  assert.deepEqual(posterior.covariance, [[3, 1], [1, 3]]);
  assert.deepEqual(cfbTeamMarginTarget(posterior, 1, 2, 0, 8), { mean: 4, variance: 12, correction: 4, parameterVariance: 4 });
  assert.deepEqual(cfbTeamMarginTarget(posterior, 2, 1, 0, 8), { mean: -4, variance: 12, correction: -4, parameterVariance: 4 });
  assert.equal(cfbTeamMarginTarget(posterior, 999, 1, 0, 8), null);
  assert.deepEqual(updateCfbTeamMarginState(posterior, [fact], asOf), posterior);
  assert.throws(() => updateCfbTeamMarginState(initial, [fact, fact], asOf), /observation contract/);
  assert.throws(() => updateCfbTeamMarginState(initial, [{ ...fact, finalAt: asOf }], asOf), /observation contract/);
  assert.throws(() => updateCfbTeamMarginState(initial, [{ ...fact, forecastAt: fact.finalAt }], asOf), /observation contract/);
  assert.throws(() => updateCfbTeamMarginState(initial, [{ ...fact, originalVariance: -1 }], asOf), /observation contract/);
  assert.throws(() => validateCfbTeamMarginState({ ...initial, covariance: [[1, 2], [2, 1]] }), /positive definiteness/);
  const stationary = Array.from({ length: 500 }, (_, i) => ({ ...fact, providerGameId: String(i), actualMargin: 5, finalAt: new Date(Date.parse(fact.finalAt) + i * 1000).toISOString() }));
  const learned = updateCfbTeamMarginState(initial, stationary, asOf);
  assert(Math.abs(learned.mean[0]! - learned.mean[1]! - 5) < .011, "learn original forecast residual, not the corrected forecast a second time");

  let pmf: CfbV1Forecast["pmf"] = [];
  for (let home = 4; home <= 40; home++) for (let away = 4; away <= 40; away++) pmf.push({ home, away, probability: Math.exp(-((home - 22) ** 2 + (away - 18) ** 2) / 80) });
  const mass = pmf.reduce((s, c) => s + c.probability, 0); pmf = pmf.map(c => ({ ...c, probability: c.probability / mass }));
  const f: CfbV1Forecast = { providerGameId: "synthetic-margin", homeTeam: "HOME", awayTeam: "AWAY", gameStartsAt: "2026-12-21T23:00:00Z", ...summarizePmf(pmf), pmf };
  const mean = f.expectedMarginHome, variance = pmf.reduce((s, c) => s + (c.home - c.away - mean) ** 2 * c.probability, 0);
  const projected = projectCfbTeamMargin(f, mean + 3, variance * .9)!;
  assert(projected); assert(Math.abs(projected.expectedMarginHome - mean - 3) < 1e-7);
  assert(Math.abs(projected.pmf.reduce((s, c) => s + (c.home - c.away - projected.expectedMarginHome) ** 2 * c.probability, 0) - variance * .9) < 1e-6);
  for (let t = 8; t <= 80; t++) assert(Math.abs(pmf.filter(c => c.home + c.away === t).reduce((s, c) => s + c.probability, 0) - projected.pmf.filter(c => c.home + c.away === t).reduce((s, c) => s + c.probability, 0)) < 1e-12);
  assert.equal(projectCfbTeamMargin(f, 500, 1), null);
  assert.equal(projectCfbTeamMargin({ ...f, pmf: [...pmf, pmf[0]!] }, mean, variance), null);
  const context = { ...posterior, asOf, stateSha256: cfbTeamMarginStateHash(posterior) };
  const empty = () => ({ families: [], targetExcludedFamilies: [] });
  const args = { forecast: f, independentForecast: f, histories: [], currentObservation: { capturedAt: asOf, markets: { moneyline: empty(), spread: empty(), total: empty() }, playbookSplits: null, sharpApiSplits: [] }, kickoffAt: f.gameStartsAt, awayFbs: true, homeFbs: true, awayConferenceId: 1, homeConferenceId: 2, evaluatedLines: { homeSpread: -3.5, total: 40.5 }, evaluatedSportsbooks: { moneyline: "fanduel", spread: "draftkings" }, homeId: 1, awayId: 2, asOf, context };
  const sourceBytes = JSON.stringify(args), applied = applyCfbTeamMarginReader(args);
  assert(applied.teamMarginReceipt.applied); assert.equal(JSON.stringify(args), sourceBytes);
  assert.deepEqual(applied.teamMarginReceipt.excludedFamilies, ["draftkings", "fanduel"]);
  assert.equal(applyCfbTeamMarginReader({ ...args, locked: true }).teamMarginReceipt.disposition, "locked_payload_preserved");
  assert.equal(applyCfbTeamMarginReader({ ...args, context: null }).teamMarginReceipt.applied, false);
  assert.equal(applyCfbTeamMarginReader({ ...args, context: { ...context, stateSha256: "wrong" } }).teamMarginReceipt.disposition, "state_identity_mismatch");
  assert.equal(applyCfbTeamMarginReader({ ...args, awayId: 999 }).teamMarginReceipt.disposition, "unsupported_team_state");
  assert.equal(applyCfbTeamMarginReader({ ...args, asOf: f.gameStartsAt }).teamMarginReceipt.disposition, "pregame_identity_clock");
  const conditional = (line: number) => {
    let win = 0, loss = 0;
    for (const c of pmf) { if (c.home - c.away > -line) win += c.probability; else if (c.home - c.away < -line) loss += c.probability; }
    return win / (win + loss);
  };
  const american = (p: number) => p >= .5 ? -100 * p / (1 - p) : 100 * (1 - p) / p;
  const frame = (at: string, delta: number) => {
    const prior = conditional(-3.5), p = 1 / (1 + Math.exp(-Math.log(prior / (1 - prior)) - delta));
    return [at, 0, "f", -3.5, american((1 - p) * 1.04), american(p * 1.04)] as const;
  };
  const sourceArgs: Parameters<typeof applyCfbTeamMarginReader>[0] = {
    ...args, evaluatedSportsbooks: { moneyline: "circa", spread: "fanduel" },
    currentObservation: { ...args.currentObservation, markets: { ...args.currentObservation.markets, spread: {
      families: ["circa", "pinnacle"].map(source => [source, "s", "c", null, frame("2026-12-20T15:00:00Z", 0), frame(asOf, .08)]), targetExcludedFamilies: ["circa", "pinnacle"],
    } } },
  };
  const sourceResult = applyCfbTeamMarginReader(sourceArgs);
  assert(sourceResult.teamMarginReceipt.applied);
  assert.equal(sourceResult.namedMarginStatus, "insufficient", "the ML execution family cannot become independent Spread support");
  const changedExcluded = structuredClone(sourceArgs);
  const priorFamily = changedExcluded.currentObservation.markets.spread.families[0]!;
  changedExcluded.currentObservation.markets.spread.families[0] = [priorFamily[0], priorFamily[1], priorFamily[2], priorFamily[3], priorFamily[4], frame(asOf, -.8)];
  assert.deepEqual(applyCfbTeamMarginReader(changedExcluded).forecast, sourceResult.forecast, "excluded execution-source jumps cannot move the candidate law");

  const receipt = { release: CFB_TEAM_MARGIN_RELEASE, calibrationRelease: CFB_TEAM_MARGIN_CALIBRATION_RELEASE, artifactSha256: CFB_TEAM_MARGIN_ARTIFACT_SHA256, applied: true, providerGameId: "future-original", asOf, stateKnownAt: initial.knownAt, stateSha256: "a".repeat(64), homeId: 1, awayId: 2, originalMean: 0, originalVariance: 100, correction: 2, parameterVariance: 4, targetMean: 2, targetVariance: CFB_TEAM_MARGIN_NOISE_MULTIPLIER * 100 + 4 };
  const row = { odds_american: -110, identity: { homeId: 1, awayId: 2 }, id: 42, external_id: "future-original", game_date: f.gameStartsAt, locked_at: asOf, published_at: asOf, created_at: asOf, side: "home", line_value: -3.5, receipt, prediction_grades: { result: "win", actual_home_score: 28, actual_away_score: 20, grade_source: "auto_score_ingest", graded_at: "2026-12-22T03:00:00Z" } };
  const future = "2026-12-23T00:00:00Z";
  assert.equal(cfbTeamMarginFeedbackObservation(row, future).observation?.actualMargin, 8);
  assert.equal(cfbTeamMarginFeedbackObservation(row, "2026-12-22T03:00:00Z").observation, null);
  assert.equal(cfbTeamMarginFeedbackObservation({ ...row, prediction_grades: { ...row.prediction_grades, grade_source: "owner_correction" } }, future).observation, null);
  assert.equal(cfbTeamMarginFeedbackObservation({ ...row, receipt: { ...receipt, artifactSha256: "old" } }, future).refused, "head_identity");
  assert.equal(cfbTeamMarginFeedbackObservation({ ...row, receipt: { ...receipt, targetMean: 999 } }, future).refused, "original_moment_contract");
  assert.equal(cfbTeamMarginFeedbackObservation({ ...row, created_at: row.prediction_grades.graded_at }, future).refused, "original_knowledge_clock");
  assert.equal(cfbTeamMarginFeedbackObservation({ ...row, prediction_grades: { ...row.prediction_grades, result: "loss" } }, future).refused, "score_result");
  const reads: string[] = [];
  const client = { from(table: string) { assert.equal(table, "prediction_records"); const q = { select() { return q; }, eq(k: string, v: string) { reads.push(`${k}:${v}`); return q; }, in(k: string, values: string[]) { reads.push(`${k}:${values.join(",")}`); return q; }, is() { return q; }, not() { return q; }, gte() { return q; }, lt() { return q; }, order() { return q; }, range() { return q; }, async abortSignal() { return { data: [], error: null }; } }; return q; } } as unknown as SupabaseClient;
  const loaded = await loadCfbTeamMarginContext({ client, asOf: future, season: 2026, decisionRelease: CFB_V1_DECISION_RELEASE });
  assert(loaded.context); assert.equal(loaded.context.consumedGameIds.length, cfbTeamMarginSeed().consumedGameIds.length);
  assert(reads.includes("market:spread") && reads.includes(`model_version:${CFB_V1_DECISION_RELEASE}`));
  console.log("CFB team Margin: independent posterior/moment oracles, stationary truth, uncertainty, clocks, duplicates, locked preservation, native Total masses and bounded original-only feedback passed.");
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
