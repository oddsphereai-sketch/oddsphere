export const CFB_TEAM_MARGIN_RELEASE = "cfb_team_margin_2026_12_21_r1_empirical_team_discrepancy" as const;
export const CFB_TEAM_MARGIN_CALIBRATION_RELEASE = "cfb_margin_calibration_2026_12_21_r1_empirical_team_discrepancy" as const;
/** Matching-head originals survive later unrelated composite releases. */
export const CFB_TEAM_MARGIN_FIRST_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_12_21_r66_team_margin" as const;
export const CFB_TEAM_MARGIN_SCIENTIFIC_ARTIFACT_SHA256 = "6b0550a93329bf248778eef51a521f2383814b1868efaa8fb53683a786e8a776" as const;
export const CFB_TEAM_MARGIN_ARTIFACT_SHA256 = "4c24cb74ed8c19cb997df99182fbf58db5ae88751e656a921f08a7b7760e388e" as const;

/** Source identity only; never re-fit a legacy record with current parameters. */
export function assertCfbTeamMarginSourceIdentity(payload: {
  capturedAt: string;
  game: { providerGameId: string; home: { id: number }; away: { id: number } };
  authoritativeForecast?: { teamMarginReceipt?: { applied: boolean; providerGameId: string; asOf: string; homeId: number; awayId: number; release: string; calibrationRelease: string; artifactSha256: string; originalMean: number | null; originalVariance: number | null; correction: number | null; parameterVariance: number | null; targetMean: number | null; targetVariance: number | null } } | null;
}, requireCurrent = false) {
  const receipt = payload.authoritativeForecast?.teamMarginReceipt;
  if (receipt?.applied && (receipt.providerGameId !== payload.game.providerGameId || receipt.homeId !== payload.game.home.id || receipt.awayId !== payload.game.away.id || Date.parse(receipt.asOf) !== Date.parse(payload.capturedAt))) throw new Error("CFB team Margin original source identity");
  if (requireCurrent && receipt?.applied && (receipt.release !== CFB_TEAM_MARGIN_RELEASE || receipt.calibrationRelease !== CFB_TEAM_MARGIN_CALIBRATION_RELEASE || receipt.artifactSha256 !== CFB_TEAM_MARGIN_ARTIFACT_SHA256 || [receipt.originalMean, receipt.originalVariance, receipt.correction, receipt.parameterVariance, receipt.targetMean, receipt.targetVariance].some(x => typeof x !== "number" || !Number.isFinite(x)) || !(receipt.originalVariance! > 0) || !(receipt.parameterVariance! > 0) || !(receipt.targetVariance! > receipt.parameterVariance!) || Math.abs(receipt.originalMean! + receipt.correction! - receipt.targetMean!) > 1e-8)) throw new Error("CFB team Margin current native source contract");
}
