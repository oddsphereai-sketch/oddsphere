import { createHash } from "node:crypto";
import artifact, { CFB_TEAM_MARGIN_SERIALIZED_ARTIFACT } from "./modelArtifacts/cfbTeamMarginR1";
import { applyCfbCompleteMarketReader } from "./cfbCompleteMarketReader";
import { reconcileCfbNearTiePmfWinnerCoherence } from "./cfbFinalWinnerCoordinator";
import { cfbTeamMarginTarget, projectCfbTeamMargin, validateCfbTeamMarginState, type CfbTeamMarginState } from "./cfbTeamMarginCalibration";
import { CFB_TEAM_MARGIN_ARTIFACT_SHA256, CFB_TEAM_MARGIN_CALIBRATION_RELEASE, CFB_TEAM_MARGIN_RELEASE, CFB_TEAM_MARGIN_SCIENTIFIC_ARTIFACT_SHA256 } from "./cfbTeamMarginVersion";
import type { CfbV1Forecast } from "./cfbV1Decision";

export type CfbTeamMarginContext = CfbTeamMarginState & { asOf: string; stateSha256: string };
export type CfbTeamMarginReceipt = {
  release: typeof CFB_TEAM_MARGIN_RELEASE;
  calibrationRelease: typeof CFB_TEAM_MARGIN_CALIBRATION_RELEASE;
  artifactSha256: typeof CFB_TEAM_MARGIN_ARTIFACT_SHA256;
  applied: boolean;
  disposition: string;
  providerGameId: string;
  asOf: string;
  homeId: number;
  awayId: number;
  excludedFamilies: string[];
  originalMean: number | null;
  originalVariance: number | null;
  correction: number | null;
  parameterVariance: number | null;
  targetMean: number | null;
  targetVariance: number | null;
  stateSha256: string | null;
  stateKnownAt: string | null;
  observationCount: number;
};

const canonical = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
function canonicalValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => [key, canonicalValue(v)]));
  return value;
}
export function cfbTeamMarginArtifactHash(value: unknown) {
  return createHash("sha256").update(JSON.stringify(canonicalValue(value))).digest("hex");
}
export function cfbTeamMarginStateHash(state: CfbTeamMarginState) {
  return cfbTeamMarginArtifactHash(state);
}
if (createHash("sha256").update(CFB_TEAM_MARGIN_SERIALIZED_ARTIFACT).digest("hex") !== CFB_TEAM_MARGIN_SCIENTIFIC_ARTIFACT_SHA256 || cfbTeamMarginArtifactHash(artifact) !== CFB_TEAM_MARGIN_ARTIFACT_SHA256 || artifact.release !== CFB_TEAM_MARGIN_RELEASE) throw new Error("CFB team Margin artifact identity");
validateCfbTeamMarginState(artifact.seed);
export const CFB_TEAM_MARGIN_NOISE_MULTIPLIER = artifact.noiseMultiplier;
export function cfbTeamMarginSeed(): CfbTeamMarginState { return structuredClone(artifact.seed); }

/** The original per-market reader remains the whole-forecast fallback. */
export function applyCfbTeamMarginReader(args: Parameters<typeof applyCfbCompleteMarketReader>[0] & {
  independentForecast: CfbV1Forecast;
  context?: CfbTeamMarginContext | null;
  homeId: number;
  awayId: number;
  asOf: string;
  locked?: boolean;
}) {
  const incumbent = applyCfbCompleteMarketReader(args);
  const excludedFamilies = [...new Set([args.evaluatedSportsbooks?.moneyline, args.evaluatedSportsbooks?.spread].filter((x): x is string => !!x).map(canonical))].sort();
  const receipt: CfbTeamMarginReceipt = {
    release: CFB_TEAM_MARGIN_RELEASE, calibrationRelease: CFB_TEAM_MARGIN_CALIBRATION_RELEASE,
    artifactSha256: CFB_TEAM_MARGIN_ARTIFACT_SHA256, applied: false, disposition: "context_unavailable",
    providerGameId: args.forecast.providerGameId, asOf: args.asOf, homeId: args.homeId, awayId: args.awayId,
    excludedFamilies, originalMean: null, originalVariance: null, correction: null, parameterVariance: null,
    targetMean: null, targetVariance: null, stateSha256: null, stateKnownAt: null, observationCount: 0,
  };
  const preserve = (disposition: string) => ({ ...incumbent, teamMarginReceipt: { ...receipt, disposition } });
  if (args.locked) return preserve("locked_payload_preserved");
  const now = Date.parse(args.asOf), context = args.context;
  if (!Number.isFinite(now) || !Number.isFinite(Date.parse(args.kickoffAt)) || now >= Date.parse(args.kickoffAt) || args.forecast.gameStartsAt !== args.kickoffAt || args.independentForecast.gameStartsAt !== args.kickoffAt || args.forecast.providerGameId !== args.independentForecast.providerGameId || args.forecast.homeTeam !== args.independentForecast.homeTeam || args.forecast.awayTeam !== args.independentForecast.awayTeam) return preserve("pregame_identity_clock");
  if (!context || !Number.isFinite(Date.parse(context.asOf)) || Date.parse(context.asOf) > now || !(Date.parse(context.knownAt) < now)) return preserve("context_unavailable");
  const { asOf: _asOf, stateSha256, ...state } = context;
  void _asOf;
  if (cfbTeamMarginStateHash(state) !== stateSha256) return preserve("state_identity_mismatch");
  const input = structuredClone(args);
  // targetExcludedFamilies is the capture's ALLOWED non-target family list.
  // Exclude BOTH executing Margin families throughout both source trails.
  const observations = [input.currentObservation, ...input.histories.map(row => row.payload.contextualEvidenceCapture)].filter(x => !!x);
  for (const observation of observations) for (const market of ["moneyline", "spread"] as const) {
    const captured = observation!.markets[market];
    captured.targetExcludedFamilies = captured.targetExcludedFamilies.filter(family => !excludedFamilies.includes(canonical(family)));
  }
  const excludeSplit = (row: NonNullable<typeof input.currentObservation>["sharpApiSplits"][number]) =>
    excludedFamilies.includes(canonical(row.sportsbook)) ? { ...row, moneyline: null, spread: null } : row;
  if (input.currentObservation) input.currentObservation.sharpApiSplits = input.currentObservation.sharpApiSplits.map(excludeSplit);
  for (const history of input.histories) if (history.payload.market.sharpApiSplits) history.payload.market.sharpApiSplits = history.payload.market.sharpApiSplits.map(excludeSplit);
  const reader = applyCfbCompleteMarketReader(input);
  const original = reconcileCfbNearTiePmfWinnerCoherence(reader.forecast).forecast;
  const originalMean = original.pmf.reduce((sum, c) => sum + (c.home - c.away) * c.probability, 0);
  const originalVariance = original.pmf.reduce((sum, c) => sum + (c.home - c.away - originalMean) ** 2 * c.probability, 0);
  const target = cfbTeamMarginTarget(context, args.homeId, args.awayId, originalMean, originalVariance);
  if (!target) return preserve("unsupported_team_state");
  const projected = projectCfbTeamMargin(original, target.mean, target.variance);
  if (!projected) return preserve("native_moments_unattainable");
  const applied: CfbTeamMarginReceipt = {
    ...receipt, applied: true, disposition: "applied", originalMean, originalVariance,
    correction: target.correction, parameterVariance: target.parameterVariance,
    targetMean: target.mean, targetVariance: target.variance, stateSha256, stateKnownAt: context.knownAt,
    observationCount: context.consumedGameIds.length,
  };
  return { ...reader, forecast: { ...projected, teamMarginReceipt: applied }, teamMarginReceipt: applied };
}
