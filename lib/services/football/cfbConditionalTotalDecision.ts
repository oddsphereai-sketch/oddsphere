import { buildCfbV1DecisionBundle, type CfbV1Forecast } from "./cfbV1Decision";
import { applyCfbConditionalTotal } from "./cfbConditionalTotal";
import type { CfbTotalLearningContext } from "./cfbTotalSequentialLearning";

/** Shared pure finalization boundary for the sole CFB writer and offline proofs. */
export function buildCfbConditionalTotalDecision(args: {
  decision: Parameters<typeof buildCfbV1DecisionBundle>[0] & { forecast: CfbV1Forecast };
  independentWeather: CfbV1Forecast;
  rawIndependent: CfbV1Forecast;
  learningContext?: CfbTotalLearningContext | null;
}) {
  const incumbent = buildCfbV1DecisionBundle(args.decision);
  const total = incumbent.evaluatedBets.find(decision => decision.market === "total");
  const result = applyCfbConditionalTotal({
    incumbent: args.decision.forecast,
    independentWeather: args.independentWeather,
    rawIndependent: args.rawIndependent,
    books: args.decision.comparableCurrentBooks,
    evaluatedSportsbook: total?.evaluatedQuote.sportsbook ?? null,
    line: total?.evaluatedQuote.line ?? null,
    asOf: args.decision.evaluatedAt ?? "",
    learningContext: args.learningContext,
  });
  const forecast = { ...result.forecast, conditionalTotalReceipt: result.receipt };
  const bundle = result.receipt.applied
    ? buildCfbV1DecisionBundle({ ...args.decision, forecast })
    : { ...incumbent, forecast };
  const finalTotal = bundle.evaluatedBets.find(decision => decision.market === "total");
  if (result.receipt.applied && finalTotal && finalTotal.evaluatedQuote.sportsbook.toLowerCase().replace(/[^a-z0-9]+/g, "") !== result.receipt.executionExcluded) {
    const receipt = { ...result.receipt, applied: false, disposition: "execution_family_changed",
      targetConditionalOver: null, lambdaTotal: null, totalShiftPoints: 0 };
    const original = { ...args.decision.forecast, conditionalTotalReceipt: receipt };
    return { forecast: original, bundle: { ...incumbent, forecast: original }, receipt };
  }
  return { forecast, bundle, receipt: result.receipt };
}
