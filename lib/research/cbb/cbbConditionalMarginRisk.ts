/** C18-only recommendation sensitivity; no new grade thresholds or writer.
 * The same conditional family is evaluated in every declared source scenario. */
import { createCbbContextualScoreLaw, type CbbContextualLatentGaussian, type CbbScoreLawNumerics } from "../../cbb/contextualScoreLawResearch";
import { CBB_CONTEXTUAL_RECOMMENDATION_RISK_POLICY, type CbbRecommendationRiskContext } from "../../cbb/contextualRecommendationRisk";
import { stableDownside } from "../../cbb/workingNormalDownside";
import { createCbbConditionalMarginLaw, type CbbConditionalMarginHead, type CbbConditionalNativeKernel } from "./cbbConditionalMarginLaw";

export const CBB_CONDITIONAL_MARGIN_RISK_RELEASE = "cbb_conditional_margin_risk_2026_11_30_r1_parameter_sensitivity" as const;
type NativeLaw = ReturnType<typeof createCbbConditionalMarginLaw>;
type Target = { line: number; selection: "first" | "second"; price: number; expectedValue: number;
  resolvedMass: number; numericalValueErrorEstimate: number; probabilityErrorEstimate: number };

export function createCbbConditionalMarginRiskEvaluator(args: {
  nominalLaw: NativeLaw;
  originalKernel: CbbConditionalNativeKernel;
  baseLatent: CbbContextualLatentGaussian;
  head: CbbConditionalMarginHead;
  context: CbbRecommendationRiskContext;
  numerics?: CbbScoreLawNumerics;
}) {
  const original = { ...args.context }, N = Math.min(original.calibrationGames, args.head.trainingGames);
  for (const key of ["marginMean", "totalMean", "marginSd", "totalSd", "correlation"] as const) {
    if (!Object.is(args.baseLatent[key], args.originalKernel.latent[key]) || !Object.is(args.baseLatent[key], args.nominalLaw.baseLatent[key])) {
      throw new Error("C18 risk must retain the same original native kernel coordinates");
    }
  }
  if (!Number.isSafeInteger(N) || N < 1 || ![original.marginLocationSd, original.totalLocationSd].every(x => Number.isFinite(x) && x >= 0)) {
    throw new Error("C18 requires actual original location SEs and calibration membership");
  }
  const scenarioCache = new Map<number, { marginShift: number; totalShift: number; law: NativeLaw }[]>();
  const scenarios = (radius: number) => {
    const cached = scenarioCache.get(radius); if (cached) return cached;
    const unique = new Map<string, [number, number]>();
    for (const [m, t] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const shift: [number, number] = [radius * m * original.marginLocationSd, radius * t * original.totalLocationSd];
      if (shift[0] !== 0 || shift[1] !== 0) unique.set(JSON.stringify(shift), shift);
    }
    const values = [...unique.values()].map(([marginShift, totalShift]) => ({ marginShift, totalShift,
      // These are NEW defined parameter-sensitivity scenarios, not claimed captures of G0.
      law: createCbbConditionalMarginLaw(createCbbContextualScoreLaw({ ...args.baseLatent,
        marginMean: args.baseLatent.marginMean + marginShift, totalMean: args.baseLatent.totalMean + totalShift }, args.numerics), args.head) }));
    scenarioCache.set(radius, values); return values;
  };
  return (target: Target, tier: "lean" | "best" = "lean") => {
    const profit = target.price > 0 ? target.price / 100 : 100 / -target.price;
    const maximumPossibleStressedValue = (N * profit - 1) / (N + 1);
    const priceCanSupportRecommendation = maximumPossibleStressedValue > 32 * Number.EPSILON * (profit + 1);
    const radius = CBB_CONTEXTUAL_RECOMMENDATION_RISK_POLICY.locationRadiiMarginalStandardErrors[tier];
    const parameterValue = args.nominalLaw.payoffSensitivity(target.line, target.selection, profit, -1);
    const parameterNet = args.nominalLaw.payoffSensitivity(target.line, target.selection, 1, -1);
    const parameterStress = args.nominalLaw.payoffSensitivity(target.line, target.selection, (N * profit - 1) / (N + 1), -1);
    const evaluate = (law: NativeLaw) => {
      const p = law.probabilitiesFast("spread", target.line);
      const winProbability = target.selection === "first" ? p.first : p.second;
      const loseProbability = target.selection === "first" ? p.second : p.first;
      const expectedValue = winProbability * profit - loseProbability, resolved = winProbability + loseProbability;
      const stressedExpectedValue = (N * expectedValue - resolved) / (N + 1);
      const error = p.omittedMassUpperBound + p.quadratureErrorEstimate + p.normalizerErrorEstimate + p.summationRoundoffUpperBound;
      const errorEstimate = ((N * (profit + 1) + 2) / (N + 1)) * error +
        32 * Number.EPSILON * (Math.abs(expectedValue) + Math.abs(stressedExpectedValue) + 1);
      const parameterStressedStandardError = law.payoffSensitivity(target.line, target.selection, (N * profit - 1) / (N + 1), -1).standardError;
      return { winProbability, loseProbability, pushProbability: p.push, expectedValue,
        conditionalExpectedValue: resolved > 0 ? expectedValue / resolved : null,
        stressedExpectedValue, errorEstimate, parameterStressedStandardError };
    };
    const observations = priceCanSupportRecommendation ? scenarios(radius).map(s => ({ marginShift: s.marginShift,
      totalShift: s.totalShift, ...evaluate(s.law) })) : [];
    const nominalStressed = (N * target.expectedValue - target.resolvedMass) / (N + 1);
    let minimumStressedValue = nominalStressed - parameterStress.standardError;
    let maximumError = (N * target.numericalValueErrorEstimate + 2 * target.probabilityErrorEstimate) / (N + 1) + 32 * Number.EPSILON;
    let minimumLocalValue = target.expectedValue;
    for (const s of observations) {
      minimumStressedValue = Math.min(minimumStressedValue, s.stressedExpectedValue - s.parameterStressedStandardError);
      minimumLocalValue = Math.min(minimumLocalValue, s.expectedValue); maximumError = Math.max(maximumError, s.errorEstimate);
    }
    const axis = (coordinate: "margin" | "total", sign: 1 | -1, net: boolean) => {
      const s = observations.find(s => coordinate === "margin" ? Math.sign(s.marginShift) === sign && s.totalShift === 0 :
        Math.sign(s.totalShift) === sign && s.marginShift === 0);
      if (s) return net ? s.winProbability - s.loseProbability : s.expectedValue;
      if (!net) return target.expectedValue;
      const p = args.nominalLaw.probabilitiesFast("spread", target.line);
      return target.selection === "first" ? p.first - p.second : p.second - p.first;
    };
    const marginValueSensitivity = (axis("margin", 1, false) - axis("margin", -1, false)) / 2;
    const totalValueSensitivity = (axis("total", 1, false) - axis("total", -1, false)) / 2;
    const sourceWorkingScale = Math.abs(marginValueSensitivity) + Math.abs(totalValueSensitivity);
    const workingValueSensitivityScale = sourceWorkingScale + parameterValue.standardError;
    const expectedDownsidePenalty = stableDownside(target.expectedValue, workingValueSensitivityScale);
    const riskAdjustedExpectedValue = target.expectedValue - expectedDownsidePenalty;
    const decisionRiskExpectedValue = tier === "lean" ? (N * riskAdjustedExpectedValue - target.resolvedMass) / (N + 1) : minimumStressedValue;
    const decisionNumericalErrorEstimate = 5 * maximumError;
    const supported = decisionRiskExpectedValue > decisionNumericalErrorEstimate;
    const nominal = args.nominalLaw.probabilitiesFast("spread", target.line);
    const net = target.selection === "first" ? nominal.first - nominal.second : nominal.second - nominal.first;
    const marginNetSensitivity = (axis("margin", 1, true) - axis("margin", -1, true)) / 2;
    const totalNetSensitivity = (axis("total", 1, true) - axis("total", -1, true)) / 2;
    const netWorkingScale = Math.abs(marginNetSensitivity) + Math.abs(totalNetSensitivity) + parameterNet.standardError;
    const netDownside = stableDownside(net, netWorkingScale), assessedNet = net - netDownside;
    const stressedNet = (N * assessedNet - (nominal.first + nominal.second)) / (N + 1);
    const confidenceNumericalError = 4 * decisionNumericalErrorEstimate;
    return { release: CBB_CONDITIONAL_MARGIN_RISK_RELEASE,
      policy: { ...CBB_CONTEXTUAL_RECOMMENDATION_RISK_POLICY, conditionalMarginRiskRelease: CBB_CONDITIONAL_MARGIN_RISK_RELEASE },
      context: { ...original, calibrationGames: N }, originalContext: original, shapeTrainingGames: args.head.trainingGames,
      assessmentTier: tier, radiusMarginalStandardErrors: radius, nominalExpectedValue: target.expectedValue,
      minimumLocalExpectedValue: minimumLocalValue, minimumStressedExpectedValue: minimumStressedValue,
      marginValueSensitivity, totalValueSensitivity, sourceWorkingScale, workingValueSensitivityScale,
      parameterValueSensitivity: parameterValue, parameterNetSensitivity: parameterNet,
      expectedDownsidePenalty, riskAdjustedExpectedValue, decisionRiskExpectedValue,
      numericalErrorEstimate: decisionNumericalErrorEstimate, maximumPossibleStressedValue, priceCanSupportRecommendation,
      supported, scenarios: observations,
      reason: supported ? "native_conditional_margin_risk_supported" : "native_conditional_margin_parameter_or_location_risk_unresolved",
      confidence: { nominalNetWinProbability: net, marginSensitivity: marginNetSensitivity, totalSensitivity: totalNetSensitivity,
        workingSensitivityScale: netWorkingScale, parameterSensitivityScale: parameterNet.standardError,
        expectedDownside: netDownside, assessedNetWinProbability: assessedNet, stressedNetWinProbability: stressedNet,
        numericalErrorEstimate: confidenceNumericalError,
        supported: priceCanSupportRecommendation && stressedNet > confidenceNumericalError,
        basis: "native_family_location_scenarios_plus_Laplace_delta_shape_parameter_working_sensitivity" as const },
      uncertaintyMeaning: "Product working sensitivity, including new fitted parameters; neither a posterior coverage guarantee nor a bound on nonlinear EV." };
  };
}
