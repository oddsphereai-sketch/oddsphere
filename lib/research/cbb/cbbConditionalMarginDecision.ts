/** Inactive C18 Spread-only decision adapter. Original ML/Total decisions are
 * retained by the caller; no public row, timer or writer exists in this module. */
import { cbbContextualExecutionProof, gradeCbbContextualForecastSide, CBB_INTERPRETED_GRADE_POLICY } from "../../cbb/contextualInterpretedDecision";
import { assessConfidenceLeanPrice } from "../../services/dailyEdge/confidenceLeanPrice";
import { assessCbbMarketResistance } from "../../cbb/contextualMarketResistanceGrade";
import { cbbPathBookFamily } from "../../cbb/marketBehaviorPath";
import type { CbbQuote } from "../../cbb/types";
import type { CbbContextualFeatureInput } from "../../cbb/contextualForecastFeatures";
import type { CbbContextualMarketInterpretation } from "../../cbb/contextualMarketInterpretation";
import type { CbbRecommendationRiskContext } from "../../cbb/contextualRecommendationRisk";
import type { CbbScoreLawNumerics } from "../../cbb/contextualScoreLawResearch";
import { createCbbConditionalMarginLaw, type CbbConditionalMarginHead, type CbbConditionalNativeKernel } from "./cbbConditionalMarginLaw";
import { createCbbConditionalMarginRiskEvaluator } from "./cbbConditionalMarginRisk";
import { createCbbConditionalMarginReference } from "./cbbConditionalMarginReference";

export const CBB_CONDITIONAL_MARGIN_DECISION_RELEASE = "cbb_conditional_margin_decision_2026_11_30_r1_native_risk_price" as const;
type Quote = CbbQuote & { orientationVerified?: boolean };
const BOOKS = ["draftkings", "fanduel", "betmgm", "caesars"] as const;
const payout = (price: number) => price > 0 ? price / 100 : 100 / -price;

export function evaluateCbbConditionalMarginSpread(args: { input: CbbContextualFeatureInput;
  interpretation: CbbContextualMarketInterpretation; originalTarget: Quote; executionCandidates?: readonly Quote[];
  originalKernel: CbbConditionalNativeKernel; head: CbbConditionalMarginHead; riskContext: CbbRecommendationRiskContext;
  numerics?: CbbScoreLawNumerics }) {
  const { input, interpretation, originalTarget } = args;
  if (originalTarget.market !== "spread" || input.asOf !== interpretation.asOf || input.independent.gameId !== interpretation.gameId) {
    throw new Error("C18 requires the same original Spread fixture/input/interpretation");
  }
  const proof = cbbContextualExecutionProof(originalTarget, input, interpretation);
  if (proof.problem) throw new Error("C18 original execution pair refused: " + proof.problem);
  const law = createCbbConditionalMarginLaw(args.originalKernel, args.head), p = law.probabilitiesFast("spread", originalTarget.line);
  const selection = p.first >= p.second ? "first" as const : "second" as const;
  const selectedPrice = (q: Quote) => selection === "first" ? q.firstPrice : q.secondPrice;
  // Same existing deterministic same-contract price policy. Scope and source
  // fields remain actual; no fetchedAt is invented from an availability bound.
  const candidates: Quote[] = [...(args.executionCandidates ?? []), originalTarget];
  let unavailableConsumerReceipts = 0;
  for (const q of input.consumerCurrentQuotes ?? []) {
    if (!q.fetchedAt) { unavailableConsumerReceipts++; continue; }
    candidates.push({ ...q, fetchedAt: q.fetchedAt, phase: "current" });
  }
  let target = originalTarget;
  for (const book of BOOKS) {
    const choices = candidates.filter(q => cbbPathBookFamily(q.sportsbook) === book && q.gameId === originalTarget.gameId &&
      q.market === "spread" && q.line === originalTarget.line && payout(selectedPrice(q)) > payout(selectedPrice(target)))
      .sort((a, b) => payout(selectedPrice(b)) - payout(selectedPrice(a)) || JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const accepted = choices.find(q => !cbbContextualExecutionProof(q, input, interpretation).problem);
    if (accepted) target = accepted;
  }
  const finalProof = cbbContextualExecutionProof(target, input, interpretation);
  if (finalProof.problem) throw new Error("C18 selected execution pair refused: " + finalProof.problem);
  const price = selectedPrice(target), probability = selection === "first" ? p.first : p.second;
  const loseProbability = selection === "first" ? p.second : p.first;
  const opposingPrice = selection === "first" ? target.secondPrice : target.firstPrice;
  const error = p.omittedMassUpperBound + p.quadratureErrorEstimate + p.normalizerErrorEstimate + p.summationRoundoffUpperBound;
  const grading = gradeCbbContextualForecastSide({ winProbability: probability, loseProbability, price, opposingPrice, probabilityErrorEstimate: error });
  const confidencePrice = assessConfidenceLeanPrice({ winProbability: probability, loseProbability, price, opposingPrice,
    minimumWinProbability: CBB_INTERPRETED_GRADE_POLICY.confidenceLeanMinimumWinProbability, probabilityErrorEstimate: error });
  const evaluateRisk = createCbbConditionalMarginRiskEvaluator({ nominalLaw: law, originalKernel: args.originalKernel,
    baseLatent: args.originalKernel.latent, head: args.head, context: args.riskContext, numerics: args.numerics });
  const riskTarget = { line: target.line!, selection, price, expectedValue: grading.expectedValue,
    resolvedMass: probability + loseProbability, numericalValueErrorEstimate: grading.numericalValueErrorEstimate, probabilityErrorEstimate: error };
  const leanRisk = grading.valueSignResolvedPositive || confidencePrice.qualified ? evaluateRisk(riskTarget, "lean") : null;
  const confidenceSupported = confidencePrice.qualified && leanRisk?.confidence.supported === true;
  const bestRisk = leanRisk?.supported && grading.grade === "Best Angle" ? evaluateRisk(riskTarget, "best") : null;
  const riskWatch = grading.valueSignResolvedPositive && leanRisk && !leanRisk.supported;
  const bestToLean = bestRisk && !bestRisk.supported;
  const valueGrade = riskWatch ? leanRisk.priceCanSupportRecommendation ? "Watchlist" as const : "No Play" as const :
    bestToLean ? "Lean" as const : grading.grade;
  const confidenceLedLean = confidenceSupported && valueGrade !== "Lean" && valueGrade !== "Best Angle";
  const baseGrade = confidenceLedLean ? "Lean" as const : valueGrade;
  const references = createCbbConditionalMarginReference({ gameId: input.independent.gameId, asOf: input.asOf,
    baseLatent: args.originalKernel.latent, nativeLaw: law, numerics: args.numerics });
  const sourceEconomics = interpretation.streams.filter(s => s.role === "professional" && s.market === "spread" &&
    cbbPathBookFamily(s.book) !== cbbPathBookFamily(target.sportsbook) && s.currentQuote).flatMap(s => {
    const raw = s.currentQuote!.rawQuote;
    if (!("phase" in raw) || !raw.fetchedAt || Date.parse(input.asOf) - Date.parse(raw.providerObservedAt) > 3_600_000) return [];
    return [{ book: s.book, source: raw, reference: references.evaluate({ source: raw as Quote, target, selection,
      integerPushAssumption: "borrow_final_joint_push", targetOrientationProof: finalProof.columnProof }) }];
  });
  const resistance = assessCbbMarketResistance({ asOf: input.asOf, interpretation, target, selection, baseGrade, sourceEconomics });
  return { release: CBB_CONDITIONAL_MARGIN_DECISION_RELEASE, market: "spread" as const, target, selection,
    probability, loseProbability, pushProbability: p.push, price, expectedValue: grading.expectedValue, grade: resistance.grade, stake: 0,
    reason: resistance.applied ? resistance.reason : confidenceLedLean ? "outcome_confidence_with_native_conditional_parameter_risk" :
      riskWatch ? leanRisk.reason : bestToLean ? "native_conditional_best_stability_supports_lean" : grading.reason,
    recommendationBasis: confidenceLedLean ? "outcome_confidence" as const : "price_value" as const,
    recommendationRisk: leanRisk ? { ...leanRisk, bestAngleAssessment: bestRisk } : null,
    confidenceLeanAssessment: { price: confidencePrice, risk: leanRisk?.confidence ?? null, supported: confidenceSupported },
    gradingNumerics: grading, marketResistanceAssessment: resistance, sourceEconomics, probabilityNumerics: p,
    executionSelection: { newSide: selection, originalBook: originalTarget.sportsbook, selectedBook: target.sportsbook,
      originalSidePrice: selectedPrice(originalTarget), selectedPrice: price, unavailableConsumerReceipts,
      sameContract: target.line === originalTarget.line, policy: "existing_deterministic_same_contract_consumer_book_order" },
    finalScore: law.summary(), familyRelease: law.familyRelease, fitHeadSha256: law.fitHeadSha256 };
}
