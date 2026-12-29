import type { MatchResultProbabilities } from "../soccer/soccerMarketProbabilities";

/** A probability-order projection can leave equal class masses a few ULPs
 * apart after summation. Preserve Draw on that numerical tie; an economic or
 * forecasting gap is never an eligibility threshold for this tie breaker. */
export function eplResultLeader(probabilities: MatchResultProbabilities): "home" | "draw" | "away" {
  const club = probabilities.home >= probabilities.away ? "home" : "away";
  const rounding = 8 * Number.EPSILON;
  return probabilities.draw >= probabilities[club] - rounding ? "draw" : club;
}
