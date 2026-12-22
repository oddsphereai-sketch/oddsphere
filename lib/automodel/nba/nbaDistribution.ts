import type { NbaJointEvidenceReceipt } from "./nbaJointEvidence";
import { createNbaTotalReliabilityLaw, assertNbaTotalReliabilityParent, type NbaTotalReliabilityReceipt } from "./nbaTotalReliability";
import {createNbaConditionalMarginLaw,type NbaConditionalMarginReceipt} from './nbaConditionalMargin';
import { nbaNormalCdf as normalCdf, nbaErf as erf } from './nbaNormalProbability';
import { createNbaCompleteNativeMarginLaw, type NbaCompleteNativeMarginReceipt } from './nbaCompleteNativeMargin';
import {createNbaNativeTotalLaw,type NbaNativeTotalReceipt}from'./nbaNativeTotal';
/**
 * Phase 7C — NBA v1 distribution layer.
 *
 * Pure functions. Takes a projected margin + projected total and the
 * current market spread/total, produces independent probabilities for
 * ML, spread cover, and total over/under. Margin supports a calibrated
 * symmetric two-normal residual mixture; Total retains a normal residual.
 *
 * Generic v1 callers may still supply the research-prior SD constants from
 * nbaFeatureWeights.ts. The professional artifact supplies its released
 * residual scale and, when present, the selected margin-mixture calibration.
 *
 * One margin law owns ML and Spread; the Total law owns Over/Under.
 * Markets are evaluated at their actual contract thresholds, never by
 * converting a grade or an ML probability into a second market's score.
 */

// ─────────────────────────────────────────────────────────────
// Normal CDF helper — Abramowitz & Stegun 26.2.17 approximation.
// Pure, no external dependency.
// ─────────────────────────────────────────────────────────────

function clamp01(p: number): number {
  if (Number.isNaN(p)) return 0.5;
  if (p < 0) return 0;
  if (p > 1) return 1;
  return p;
}

// ─────────────────────────────────────────────────────────────
// Probability outputs
// ─────────────────────────────────────────────────────────────

export type NbaMarketProbabilities = {
  joint_evidence_used?: NbaJointEvidenceReceipt;
  conditional_margin_used?:NbaConditionalMarginReceipt;
  native_margin_used?:NbaCompleteNativeMarginReceipt;
  native_total_reliability_used?:NbaTotalReliabilityReceipt;
  native_total_used?:NbaNativeTotalReceipt;
  /** P(home wins) — derived from projected home margin and margin SD. */
  ml_home_win_prob: number;
  /** P(away wins) = 1 - ml_home_win_prob. */
  ml_away_win_prob: number;
  /**
   * P(home covers the market spread). The market spread is HOME-perspective
   * (negative = home favored). Cover = (home_margin + market_spread_home) > 0.
   * If market_spread_home is null → null.
   */
  spread_home_cover_prob: number | null;
  spread_away_cover_prob: number | null;
  /** P(over the market total). Null when market_total is null. */
  total_over_prob: number | null;
  total_under_prob: number | null;
  /** Effective standard deviations used (audit). */
  margin_sd_used: number;
  total_sd_used: number;
  /** Full margin-distribution state required for exact-line recomputation. */
  margin_distribution_used: {
    family: "normal_residual" | "two_component_normal_mixture" | "winner_conditioned_normal_mixture" | "complete_native_model_mixture";
    core_sigma_multiplier: number;
    tail_weight: number;
    tail_sigma_multiplier: number;
  };
};

export type NbaDistributionInput = {
  conditional_margin?:NbaConditionalMarginReceipt;
  native_margin?:NbaCompleteNativeMarginReceipt;
  native_total_reliability?:NbaTotalReliabilityReceipt;
  native_total?:NbaNativeTotalReceipt;
  /** Projected home_score - away_score from the model. */
  projected_home_margin: number;
  /** Projected home_score + away_score from the model. */
  projected_total: number;
  /** Current market spread from the HOME perspective (negative = home favored). */
  market_spread_home: number | null;
  /** Current market total. */
  market_total: number | null;
  /** Base margin SD prior. */
  margin_sd_base: number;
  /** Base total SD prior. */
  total_sd_base: number;
  /** Optional calibrated heavy-tail margin residual distribution. */
  margin_residual_mixture?: {
    core_sigma_multiplier: number;
    tail_weight: number;
    tail_sigma_multiplier: number;
  };
  /** Optional SD inflations summed onto base (volatility adjustments). */
  sd_inflations?: {
    injury_unknown?: number;
    limited_books?: number;
  };
};

/**
 * Resolve a two-sided market without inventing a direction at an exact 50/50
 * coordinate. The retained side must come from the already-authored forecast,
 * never from a favorite label, quote, or arbitrary ordering of the outcomes.
 */
export function selectNbaSideFromProbability<T extends string>(args: {
  probability: number | null;
  above: T;
  below: T;
  tie: T | null;
}): T | null {
  if (args.probability === null) return null;
  if (args.probability > 0.5) return args.above;
  if (args.probability < 0.5) return args.below;
  return args.tie;
}

function marginResidualCdf(
  residual: number,
  marginSd: number,
  mixture: NbaDistributionInput["margin_residual_mixture"],
): number {
  if (!mixture) return normalCdf(residual / marginSd);
  const coreSigma = marginSd * mixture.core_sigma_multiplier;
  const tailSigma = marginSd * mixture.tail_sigma_multiplier;
  return (
    (1 - mixture.tail_weight) * normalCdf(residual / coreSigma) +
    mixture.tail_weight * normalCdf(residual / tailSigma)
  );
}

/**
 * Compute independent ML / spread / total probabilities from the v1
 * projection and the current market.
 */
export function computeNbaMarketProbabilities(
  input: NbaDistributionInput,
): NbaMarketProbabilities {
  const inflation =
    (input.sd_inflations?.injury_unknown ?? 0) +
    (input.sd_inflations?.limited_books ?? 0);
  const marginSd = input.margin_sd_base + inflation;
  const nativeBaseTotal=input.native_total?createNbaNativeTotalLaw(input.native_total):null;
  const reliableTotal=input.native_total_reliability?createNbaTotalReliabilityLaw(input.native_total_reliability):null;
  if(input.native_total_reliability){
    if(!input.native_total)throw Error("NBA reliability Total has no exact native parent");
    assertNbaTotalReliabilityParent(input.native_total_reliability,input.native_total);
  }
  const nativeTotal=reliableTotal??nativeBaseTotal;
  if(nativeTotal&&(Math.abs(nativeTotal.mean-input.projected_total)>1e-9||inflation!==0))throw Error('NBA native Total projection or uncertainty owner differs');
  const totalSd = nativeTotal?Math.sqrt(nativeTotal.variance):input.total_sd_base + inflation;
  if(input.native_margin&&input.conditional_margin)throw Error('NBA Margin has two competing native owners');
  const native=input.native_margin?createNbaCompleteNativeMarginLaw(input.native_margin):input.conditional_margin?createNbaConditionalMarginLaw(input.conditional_margin):null;
  if(native&&(Math.abs(native.mean-input.projected_home_margin)>1e-9||('meanWinnerCoherent'in native&&!native.meanWinnerCoherent)))throw Error('NBA conditional native projection differs from its complete law');

  // ML: P(home margin > 0) = 1 - F_margin(0 - projected).
  const mlHome = native?.survival(0) ?? clamp01(
    1 - marginResidualCdf(
      0 - input.projected_home_margin,
      marginSd,
      input.margin_residual_mixture,
    ),
  );
  const mlAway = clamp01(1 - mlHome);

  // Spread: P(home covers) = P(home_margin + home_line > 0).
  // A home -5 must win by more than five; a home +5 can lose by fewer than
  // five. The previous threshold used the signed sportsbook line directly
  // and therefore inverted this requirement away from pick'em.
  let spreadHomeCover: number | null = null;
  let spreadAwayCover: number | null = null;
  if (input.market_spread_home !== null) {
    spreadHomeCover = native?.survival(-input.market_spread_home) ?? clamp01(
      1 - marginResidualCdf(
        -input.market_spread_home - input.projected_home_margin,
        marginSd,
        input.margin_residual_mixture,
      ),
    );
    spreadAwayCover = clamp01(1 - spreadHomeCover);
  }

  // Total: P(total > market_total).
  let totalOver: number | null = null;
  let totalUnder: number | null = null;
  if (input.market_total !== null) {
    totalOver = nativeTotal?.survival(input.market_total)??clamp01(
      1 - normalCdf((input.market_total - input.projected_total) / totalSd),
    );
    totalUnder = clamp01(1 - totalOver);
  }

  return {
    ...(input.native_total_reliability?{native_total_reliability_used:input.native_total_reliability}:{}),
    ...(input.conditional_margin?{conditional_margin_used:{...input.conditional_margin}}:{}),
    ...(input.native_margin?{native_margin_used:(native as ReturnType<typeof createNbaCompleteNativeMarginLaw>).receipt}:{}),
    ...(nativeBaseTotal?{native_total_used:nativeBaseTotal.receipt}:{}),
    ml_home_win_prob: mlHome,
    ml_away_win_prob: mlAway,
    spread_home_cover_prob: spreadHomeCover,
    spread_away_cover_prob: spreadAwayCover,
    total_over_prob: totalOver,
    total_under_prob: totalUnder,
    margin_sd_used: marginSd,
    total_sd_used: totalSd,
    margin_distribution_used: input.native_margin?{family:"complete_native_model_mixture",core_sigma_multiplier:.85,tail_sigma_multiplier:2.5,tail_weight:.15}:input.conditional_margin?{family:"winner_conditioned_normal_mixture",core_sigma_multiplier:input.conditional_margin.coreSigmaMultiplier,tail_sigma_multiplier:input.conditional_margin.tailSigmaMultiplier,tail_weight:input.conditional_margin.tailWeight}:input.margin_residual_mixture === undefined
      ? {
          family: "normal_residual",
          core_sigma_multiplier: 1,
          tail_weight: 0,
          tail_sigma_multiplier: 1,
        }
      : {
          family: "two_component_normal_mixture",
          ...input.margin_residual_mixture,
        },
  };
}

// Re-exported for fixture tests.
export const __NBA_DISTRIBUTION_TEST__ = {
  normalCdf,
  marginResidualCdf,
  erf,
};
