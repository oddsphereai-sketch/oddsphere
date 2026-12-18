import type { NbaModelV1Output } from "../../automodel/nba/nbaAutoModelV2";
import type { NbaNativeTotalReceipt } from "../../automodel/nba/nbaNativeTotal";
import {
  buildNbaTotalReliabilityReceipt, createNbaTotalReliabilityLaw,
  NBA_TOTAL_RELIABILITY_HEAD_HASH, NBA_TOTAL_RELIABILITY_RELEASE,
  nbaTotalReliabilityHash,
  type NbaTotalReliabilityAudit, type NbaTotalReliabilityState,
} from "../../automodel/nba/nbaTotalReliability";
import { selectBestNbaExecutableOffer, type NbaLineRow } from "./nbaMarketIntelligence";
import type { NbaNamedBookPosture } from "./nbaNamedBookPosture";
import { nbaForecastTimestampKey as clock } from "../../automodel/nba/nbaForecastClock";

/** A missing or ambiguous offer keeps the full original source prediction. */
export class NbaTotalReliabilitySourceError extends Error {
  constructor(public readonly reason: "paired_offer_unavailable" | "execution_offer_unavailable" | "execution_book_cycle") {
    super(`NBA Total reliability source unavailable: ${reason}`);
  }
}

/** Total-only overlay AFTER the sole pipeline has resolved its complete native
 * Margin/ML/Spread family. Never called for a stored locked member payload. */
export function authorNbaTotalReliability(args: {
  prediction: NbaModelV1Output; parent: NbaNativeTotalReceipt;
  state: NbaTotalReliabilityState; lines: readonly NbaLineRow[];
  acceptedBooks: readonly string[]; initialSportsbook: string;
  resolvePosture: (side: "over" | "under") => NbaNamedBookPosture;
}): { prediction: NbaModelV1Output; audit: NbaTotalReliabilityAudit } {
  const line = args.parent.evaluatedLine, seen = new Set<string>();
  let book = args.initialSportsbook, receipt: ReturnType<typeof buildNbaTotalReliabilityReceipt> | undefined;
  for (let iteration = 0; iteration < 5; iteration++) {
    const rows = args.lines.filter(r => r.market_type === "total" && r.sportsbook === book && r.line_value === line &&
      r.odds_american !== null && r.fetched_at !== null && clock(r.fetched_at) <= clock(args.parent.evaluatedAt));
    const pairs = rows.filter(r => r.side === "over").flatMap(over => rows.filter(under => under.side === "under" &&
      under.fetched_at === over.fetched_at).map(under => ({ over, under })));
    if (pairs.length !== 1) throw new NbaTotalReliabilitySourceError("paired_offer_unavailable");
    const { over, under } = pairs[0];
    receipt = buildNbaTotalReliabilityReceipt({ parent: args.parent, state: args.state,
      sportsbook: book, parentExecutionSportsbook: args.initialSportsbook, sourceMargin: args.prediction.predicted_spread_home,
      quoteCapturedAt: over.fetched_at!, overPrice: over.odds_american!, underPrice: under.odds_american! });
    const law = createNbaTotalReliabilityLaw(receipt), side = law.calibratedOver >= .5 ? "over" : "under";
    const offer = selectBestNbaExecutableOffer({ lines: args.lines, market: "total", pickSide: side,
      acceptedBooks: [...args.acceptedBooks], consensusPickLine: line,
      modelProbabilityAtPickLine: threshold => side === "over" ? law.survival(threshold) : 1 - law.survival(threshold) });
    if (!offer || offer.pick.line_value !== line) throw new NbaTotalReliabilitySourceError("execution_offer_unavailable");
    if (offer.pick.sportsbook === book) break;
    if (seen.has(offer.pick.sportsbook)) throw new NbaTotalReliabilitySourceError("execution_book_cycle");
    seen.add(book);
    book = offer.pick.sportsbook;
    receipt = undefined;
  }
  if (!receipt) throw new NbaTotalReliabilitySourceError("execution_book_cycle");
  const law = createNbaTotalReliabilityLaw(receipt), pred = args.prediction;
  const total = law.mean, margin = pred.predicted_spread_home;
  if (total <= Math.abs(margin)) throw Error("NBA reliability would create a nonpositive team score");
  const side = law.calibratedOver >= .5 ? "over" as const : "under" as const;
  const confidence = Math.round(Math.max(law.calibratedOver, 1 - law.calibratedOver) * 1000) / 10;
  const home = (total + margin) / 2, away = (total - margin) / 2;
  const gradeContext = pred.audit.professional_grade_context;
  if (!gradeContext || !pred.v1_probabilities.native_margin_used) throw Error("NBA reliability requires the authoritative grade and native Margin context");
  const prediction: NbaModelV1Output = { ...pred,
    predicted_home_score: home, predicted_away_score: away, predicted_total: total,
    predicted_total_side: side, total_confidence: confidence,
    audit: { ...pred.audit, posterior_home_score: home, posterior_away_score: away,
      posterior_total: total, total_pick: side, total_confidence: confidence,
      professional_grade_context: { ...gradeContext, namedBookPostures: {
        ...gradeContext.namedBookPostures, total: args.resolvePosture(side),
      } },
    },
    v1_probabilities: { ...pred.v1_probabilities,
      native_total_reliability_used: receipt, total_over_prob: law.calibratedOver,
      total_under_prob: 1 - law.calibratedOver, total_sd_used: Math.sqrt(law.variance),
    },
  };
  return { prediction, audit: { status: "applied", release: NBA_TOTAL_RELIABILITY_RELEASE,
    headHash: NBA_TOTAL_RELIABILITY_HEAD_HASH, evaluatedAt: receipt.evaluatedAt,
    stateAvailableAt: receipt.stateAvailableAt, mean: law.mean, variance: law.variance, receipt,
    parentProjection: { home_score: pred.predicted_home_score, away_score: pred.predicted_away_score,
      total: pred.predicted_total, spread_home: pred.predicted_spread_home },
    parentMarginReceiptHash: nbaTotalReliabilityHash(pred.v1_probabilities.native_margin_used),
  } };
}
