import { buildNbaMarketConsensus, type NbaBookLine } from "../../automodel/nba/nbaMarketConsensus";
import {createNbaConditionalMarginLaw,NBA_CONDITIONAL_MARGIN_RELEASE,NBA_CONDITIONAL_MARGIN_OBJECT_SHA256,NBA_CONDITIONAL_MARGIN_HEAD,type NbaConditionalMarginReceipt} from '../../automodel/nba/nbaConditionalMargin';
import { computeNbaMarketProbabilities, selectNbaSideFromProbability } from "../../automodel/nba/nbaDistribution";
import {
  scoreNbaPortableModel,
  type NbaPortableFeatureRow,
  type NbaPortableModelArtifact,
  type NbaPortableScore,
} from "../../automodel/nba/nbaPortableScoreModel";
import { buildNbaUnifiedFinalProjection } from "../../automodel/nba/nbaUnifiedFinalProjection";
import type { NbaModelV1Output } from "../../automodel/nba/nbaAutoModelV2";
import type { NbaLineRow } from "./nbaMarketIntelligence";
import {
  selectNbaConsensusOpeningSpread,
  type NbaMovementHistoryRow,
} from "./nbaSameBookMovement";
import type { NbaProfessionalMarketReader } from "./nbaProfessionalMarketReader";
import { resolveNbaNamedBookPosture, resolveNbaConsequencePosture } from "./nbaNamedBookPosture";
import { readNbaPricedMarketMovement, type NbaPriceCoordinateLaw } from "./nbaPricedMarketMovement";
import { NBA_MARKET_CONSEQUENCE_RELEASE, reconcileNbaMarketConsequence, type NbaMarketConsequenceContext } from "./nbaMarketConsequence";
import { predictNbaCalibratedTotal, type NbaTotalCalibrationHead, type NbaTotalResidualState } from "../../automodel/nba/nbaTotalResidualState";
import { predictNbaPriceAwareTotal, type NbaPriceAwareTotalHead, type NbaPriceAwareTotalState } from "../../automodel/nba/nbaPriceAwareTotal";
import { predictNbaPaceOvertimeTotal, NBA_PACE_OVERTIME_TOTAL_RELEASE, type NbaPaceOvertimeTotalHead } from "../../automodel/nba/nbaPaceOvertimeTotal";
import type { NbaPaceOvertimeSourceReceipt } from "../../automodel/nba/nbaPaceOvertimeSource";
import type { NbaTotalCalibrationReference } from "./nbaTotalCalibrationReference";
import { predictNbaCalibratedMargin, nbaMarginIndependentDeviationSlope, type NbaMarginCalibrationHead, type NbaMarginResidualState } from "../../automodel/nba/nbaMarginResidualState";
import type { NbaMarginCalibrationReference } from "./nbaMarginCalibrationReference";
import { buildNbaNativeMarginEnsembleReceipt, createNbaNativeMarginEnsembleLaw, nbaNativeMarginFeedback, type NbaNativeMarginAudit } from "../../automodel/nba/nbaNativeMarginEnsemble";
import { NBA_NATIVE_MARGIN_HEAD, NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE, type NbaNativeMarginState } from "../../automodel/nba/nbaNativeMarginState";
import{buildNbaNativeTotalReceipt,createNbaNativeTotalLaw,NBA_NATIVE_TOTAL_RELEASE,NBA_NATIVE_TOTAL_HEAD,type NbaNativeTotalState,type NbaNativeTotalAudit,type NbaNativeTotalParent,type NbaNativeTotalReceipt}from"../../automodel/nba/nbaNativeTotal";
import{buildNbaNativeLocationReceipt,createNbaNativeLocationLaw,NBA_NATIVE_MARGIN_LOCATION_RELEASE,NBA_NATIVE_MARGIN_LOCATION_HEAD,type NbaNativeLocationState,type NbaNativeLocationAudit}from"../../automodel/nba/nbaNativeMarginLocation";

function episodeIncludesSource(episode: { authority: string; selectedSource: string | null; equivalentSources?: readonly string[] } | undefined, book: string) {
  return episode?.authority === "causal_authority" && (episode.selectedSource === book || episode.equivalentSources?.includes(book) === true);
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/**
 * Convert the categorical reader into the one bounded point-projection input.
 * Two persistent same-direction number trails, including a named book, must
 * each clear the historically selected two-point threshold. Price-only or
 * split-only evidence can never move the score.
 */
export function selectNbaQualifiedSpreadRead(
  reader: NbaProfessionalMarketReader | null | undefined,
  priceLaw?: NbaPriceCoordinateLaw,
): { side: "home" | "away"; magnitudePoints: number } | null {
  const read = reader?.reads.spread;
  if (
    !reader || reader.evidenceStatus === "unavailable" ||
    read?.status !== "qualified" ||
    (read.side !== "home" && read.side !== "away")
  ) return null;
  const supporting = read.trails.filter((trail) =>
    trail.direction === read.side &&
    trail.numberDirection === read.side &&
    trail.numberDelta !== null &&
    Math.abs(trail.numberDelta) >= 2 &&
    trail.persistenceTimeShare >= 2 / 3 &&
    (priceLaw === undefined || readNbaPricedMarketMovement({ market: "spread", trail, law: priceLaw }).economicSide === read.side)
  );
  if (supporting.length < 2 || !supporting.some((trail) => trail.sourceClass === "named")) return null;
  const magnitudePoints = median(supporting.map((trail) => Math.abs(trail.numberDelta!)));
  return magnitudePoints === null ? null : { side: read.side, magnitudePoints };
}

/**
 * Promote only the historical Total failure mode that repeated across both
 * seasons: two persistent named-book number trails, each five points or more.
 * A smaller move, a retail trail, price-only evidence, or incomplete reader
 * state remains observational and cannot alter the score.
 */
export function selectNbaQualifiedTotalRead(
  reader: NbaProfessionalMarketReader | null | undefined,
  priceLaw?: NbaPriceCoordinateLaw,
): { side: "over" | "under"; magnitudePoints: number } | null {
  const read = reader?.reads.total;
  if (
    !reader || reader.evidenceStatus === "unavailable" ||
    read?.status !== "qualified" ||
    (read.side !== "over" && read.side !== "under")
  ) return null;
  const supporting = read.trails.filter((trail) =>
    trail.sourceClass === "named" &&
    trail.direction === read.side &&
    trail.numberDirection === read.side &&
    trail.numberDelta !== null &&
    Math.abs(trail.numberDelta) >= 5 &&
    trail.persistenceTimeShare >= 2 / 3 &&
    (priceLaw === undefined || readNbaPricedMarketMovement({ market: "total", trail, law: priceLaw }).economicSide === read.side)
  );
  if (supporting.length < 2) return null;
  const magnitudePoints = median(supporting.map((trail) => Math.abs(trail.numberDelta!)));
  return magnitudePoints === null ? null : { side: read.side, magnitudePoints };
}

/**
 * Pure assembly of the professional NBA candidate. One final margin/total pair
 * owns the representative score and all three market directions.
 */
export function buildNbaProfessionalCandidate(args: {
  artifact: NbaPortableModelArtifact;
  featureRow: NbaPortableFeatureRow;
  lines: readonly NbaLineRow[];
  history: readonly NbaMovementHistoryRow[];
  externalGameId: number;
  marketReader?: NbaProfessionalMarketReader | null;
  independentOverride?: NbaPortableScore;
  marketContext?: NbaMarketConsequenceContext;
  totalCalibration?: {
    head: NbaTotalCalibrationHead; state: NbaTotalResidualState;
    evaluatedAt: string; reference: NbaTotalCalibrationReference;
  } | {
    head: NbaPriceAwareTotalHead; state: NbaPriceAwareTotalState;
    evaluatedAt: string; reference: NbaTotalCalibrationReference;
  } | {
    head: NbaPaceOvertimeTotalHead; state: NbaPriceAwareTotalState;
    evaluatedAt: string; reference: NbaTotalCalibrationReference; source: NbaPaceOvertimeSourceReceipt;
  };
  marginCalibration?: {
    head: NbaMarginCalibrationHead; state: NbaMarginResidualState;
    evaluatedAt: string; reference: NbaMarginCalibrationReference;
    homeTeam: string; awayTeam: string;
  };
  /** The same leased Margin context; omitted only for explicit incumbent comparisons. */
  nativeMarginState?: NbaNativeMarginState;
  nativeMarginLocationState?: NbaNativeLocationState;
  nativeTotalState?: NbaNativeTotalState;
  /** Offline incumbent contrast ONLY. The sole production writer never sets this. */
  retainLegacyScoreReconciliation?: boolean;
  /** The sole pipeline authors future rows; shadow_past is offline only. */
  conditionalMarginMode?:'future'|'shadow_past';
}) {
  if (!args.artifact.distribution) {
    throw new Error("NBA professional candidate requires calibrated residual distribution state.");
  }
  const independent = args.independentOverride ?? scoreNbaPortableModel(args.artifact, args.featureRow);
  const consensus = buildNbaMarketConsensus(args.lines
    .filter((line) => line.side !== null && ["moneyline", "spread", "total"].includes(line.market_type))
    .map((line): NbaBookLine => ({
      sportsbook: line.sportsbook,
      market_type: line.market_type as NbaBookLine["market_type"],
      side: line.side!,
      line_value: line.line_value,
      odds_american: line.odds_american,
    })));
  const currentObservedAt = args.lines
    .map((line) => line.fetched_at)
    .filter((value): value is string => value !== null)
    .sort()
    .at(-1) ?? null;
  const openingSpread = selectNbaConsensusOpeningSpread({
    rows: args.history,
    externalGameId: args.externalGameId,
    acceptedSportsbooks: consensus.spreadAcceptedBooks,
    currentObservedAt,
  });
  const priceLaw: NbaPriceCoordinateLaw = { marginSigma: args.artifact.distribution.marginSigma,
    totalSigma: args.artifact.distribution.totalSigma,
    marginMixture: args.artifact.distribution.marginCalibration === undefined ? undefined : {
      core_sigma_multiplier: args.artifact.distribution.marginCalibration.coreSigmaMultiplier,
      tail_weight: args.artifact.distribution.marginCalibration.tailWeight,
      tail_sigma_multiplier: args.artifact.distribution.marginCalibration.tailSigmaMultiplier } };
  const qualifiedSpreadRead = args.retainLegacyScoreReconciliation ? selectNbaQualifiedSpreadRead(args.marketReader, priceLaw) : null;
  const qualifiedTotalRead = args.retainLegacyScoreReconciliation ? selectNbaQualifiedTotalRead(args.marketReader, priceLaw) : null;
  const baselineFinal = args.retainLegacyScoreReconciliation ? buildNbaUnifiedFinalProjection({
    independentHomeScore: independent.homeScore,
    independentAwayScore: independent.awayScore,
    currentSpreadHome: consensus.spreadHome,
    currentTotal: consensus.totalLine,
    openingSpreadHome: openingSpread?.spreadHome ?? null,
    qualifiedSpreadRead,
    qualifiedTotalRead,
  }) : {
    release: NBA_MARKET_CONSEQUENCE_RELEASE,
    homeScore: independent.homeScore, awayScore: independent.awayScore, marginHome: independent.marginHome, total: independent.total,
    spreadResidual: consensus.spreadHome === null ? null : independent.marginHome + consensus.spreadHome,
    totalResidual: consensus.totalLine === null ? null : independent.total - consensus.totalLine,
    movementQualified: false, movementApplied: false, totalMovementQualified: false, totalMovementApplied: false,
    marketApplied: { margin: false, total: false },
    audit: { independentMarginHome: independent.marginHome, independentTotal: independent.total,
      marketMarginHome: consensus.spreadHome === null ? null : -consensus.spreadHome, marketTotal: consensus.totalLine,
      spreadMovementHomeSupport: openingSpread === null || consensus.spreadHome === null ? null : openingSpread.spreadHome - consensus.spreadHome },
  };
  const consequence = args.marketContext ? reconcileNbaMarketConsequence({ independentMargin: independent.marginHome,
    independentTotal: independent.total, law: priceLaw, context: args.marketContext,
    spreadHome: consensus.spreadHome, totalLine: consensus.totalLine }) : null;
  const spreadEvidence = consequence?.books.filter(b => episodeIncludesSource(consequence.arbitration.margin, b.book) && b.jointStatus !== "joint_conflict" && !b.ignoredMarkets?.includes("spread"))
    .flatMap(b => b.proposals.filter(p => p.market === "spread" && Math.abs(p.observedLocationDelta) > 1e-9)) ?? [];
  const totalEvidence = consequence?.books.filter(b => episodeIncludesSource(consequence.arbitration.total, b.book))
    .flatMap(b => b.proposals.filter(p => p.market === "total" && Math.abs(p.observedLocationDelta) > 1e-9)) ?? [];
  const baseFinal = consequence ? { ...baselineFinal, release: consequence.release,
    homeScore: consequence.homeScore, awayScore: consequence.awayScore, marginHome: consequence.margin, total: consequence.total,
    spreadResidual: consensus.spreadHome === null ? null : consequence.margin + consensus.spreadHome,
    totalResidual: consensus.totalLine === null ? null : consequence.total - consensus.totalLine,
    movementQualified: spreadEvidence.length > 0, movementApplied: consequence.marginApplied,
    totalMovementQualified: totalEvidence.length > 0, totalMovementApplied: consequence.totalApplied,
    marketApplied: { margin: consequence.marginApplied, total: consequence.totalApplied } } : baselineFinal;
  const totalInput = args.totalCalibration;
  const jointTotal = totalInput !== undefined && "family" in totalInput.head;
  const sourceTotal = totalInput !== undefined && totalInput.head.release === NBA_PACE_OVERTIME_TOTAL_RELEASE;
  const totalProjection = totalInput === undefined ? null : sourceTotal
    ? predictNbaPaceOvertimeTotal({head:totalInput.head as NbaPaceOvertimeTotalHead,state:totalInput.state as NbaPriceAwareTotalState,
        baseTotal:baseFinal.total,referenceMean:totalInput.reference.mean,referenceFairOver:totalInput.reference.fairOver,
        evaluatedAt:totalInput.evaluatedAt,source:(totalInput as {source:NbaPaceOvertimeSourceReceipt}).source,
        mode:args.conditionalMarginMode === "shadow_past" ? "shadow_past" : "future"})
    : jointTotal
    ? predictNbaPriceAwareTotal({head:totalInput.head as NbaPriceAwareTotalHead,state:totalInput.state as NbaPriceAwareTotalState,
        baseTotal:baseFinal.total,referenceMean:totalInput.reference.mean,referenceFairOver:totalInput.reference.fairOver,evaluatedAt:totalInput.evaluatedAt,
        mode:args.conditionalMarginMode === "shadow_past" ? "shadow_past" : "future"})
    : predictNbaCalibratedTotal({head:totalInput.head as NbaTotalCalibrationHead,state:totalInput.state as NbaTotalResidualState,
        baseTotal:baseFinal.total,referenceMean:totalInput.reference.mean,evaluatedAt:totalInput.evaluatedAt});
  const totalSlope = totalProjection !== null && "independentDeviationSlope" in totalProjection
    ? totalProjection.independentDeviationSlope : totalInput === undefined ? 0 : (totalInput.head as NbaTotalCalibrationHead).beta;
  const legacyTotalCalibration = totalProjection === null ? null : {
    ...totalProjection,
    reference: totalInput!.reference,
    baseReaderRelease: baseFinal.release,
    baseReaderTotal: baseFinal.total,
    readerTotalContribution: totalSlope * (baseFinal.total - independent.total),
  };
  let totalCalibration:typeof legacyTotalCalibration|NbaNativeTotalAudit=legacyTotalCalibration;
  let nativeTotalReceipt:NbaNativeTotalReceipt|undefined;
  if(args.nativeTotalState&&sourceTotal&&legacyTotalCalibration&&consensus.totalLine!==null){
    const parent=legacyTotalCalibration as NbaNativeTotalParent;
    nativeTotalReceipt=buildNbaNativeTotalReceipt({state:args.nativeTotalState,parent,
      independent:{margin:independent.marginHome,total:independent.total,totalSigma:args.artifact.distribution.totalSigma},
      eventId:args.externalGameId,tip:parent.source.featureCutoff,line:consensus.totalLine,evaluatedAt:parent.evaluatedAt});
    const law=createNbaNativeTotalLaw(nativeTotalReceipt),w=nativeTotalReceipt.weights;
    totalCalibration={status:"applied",release:NBA_NATIVE_TOTAL_RELEASE,headHash:NBA_NATIVE_TOTAL_HEAD.hash,evaluatedAt:nativeTotalReceipt.evaluatedAt,
      stateAvailableAt:nativeTotalReceipt.stateAvailableAt,mean:law.mean,variance:law.variance,sigma:Math.sqrt(law.variance),receipt:law.receipt,parent:law.receipt.parent,
      readerTotalContribution:(w[0]*totalSlope+w[2])*(baseFinal.total-independent.total)};
  }
  const marginCalibration = args.marginCalibration === undefined ? null : {
    ...predictNbaCalibratedMargin({ head: args.marginCalibration.head, state: args.marginCalibration.state,
      homeTeam: args.marginCalibration.homeTeam, awayTeam: args.marginCalibration.awayTeam,
      baseMargin: baseFinal.marginHome, referenceMean: args.marginCalibration.reference.mean,
      evaluatedAt: args.marginCalibration.evaluatedAt }), reference: args.marginCalibration.reference,
    baseReaderRelease: baseFinal.release,
    readerMarginContribution: nbaMarginIndependentDeviationSlope(args.marginCalibration.head, args.marginCalibration.reference.mean) *
      (baseFinal.marginHome - independent.marginHome),
  };
  const total = totalCalibration?.mean ?? baseFinal.total, margin = marginCalibration?.mean ?? baseFinal.marginHome;
  if (marginCalibration !== null && Math.abs(margin) >= total) throw new Error("NBA calibrated Margin exceeds the Total");
  let final = totalCalibration === null && marginCalibration === null ? baseFinal : { ...baseFinal,
    total, marginHome: margin, homeScore: (total + margin) / 2, awayScore: (total - margin) / 2,
    spreadResidual: consensus.spreadHome === null ? null : margin + consensus.spreadHome,
    totalResidual: consensus.totalLine === null ? null : total - consensus.totalLine };
  let probabilities = computeNbaMarketProbabilities({
    projected_home_margin: final.marginHome,
    projected_total: final.total,
    native_total:nativeTotalReceipt,
    market_spread_home: consensus.spreadHome,
    market_total: consensus.totalLine,
    margin_sd_base: marginCalibration?.sigmaBase ?? args.artifact.distribution.marginSigma * (consequence?.marginScale ?? 1),
    total_sd_base: totalCalibration?.sigma ?? args.artifact.distribution.totalSigma,
    margin_residual_mixture: args.artifact.distribution.marginCalibration === undefined
      ? undefined
      : {
          core_sigma_multiplier: args.artifact.distribution.marginCalibration.coreSigmaMultiplier,
          tail_weight: args.artifact.distribution.marginCalibration.tailWeight,
          tail_sigma_multiplier: args.artifact.distribution.marginCalibration.tailSigmaMultiplier,
        },
  });
  let conditionalMargin:{status:'applied'|'incumbent';release:typeof NBA_CONDITIONAL_MARGIN_RELEASE;reason:string;receipt?:NbaConditionalMarginReceipt;mean?:number;variance?:number;evaluatedAt?:string;parentHeadHash?:string}|null=null;
  if(args.conditionalMarginMode){
    let reason=marginCalibration===null?'parent_reference_unavailable':args.marginCalibration!.head.candidateHeadHash!==NBA_CONDITIONAL_MARGIN_HEAD.parentHeadSha256?'parent_head_differs':
      args.conditionalMarginMode==='future'&&Date.parse(marginCalibration.evaluatedAt)<Date.parse(NBA_CONDITIONAL_MARGIN_HEAD.availableBy)?'head_not_available':null;
    const mixture=args.artifact.distribution.marginCalibration;
    if(!mixture||mixture.coreSigmaMultiplier!==.85||mixture.tailSigmaMultiplier!==2.5||mixture.tailWeight!==.15)reason='parent_native_mixture_unavailable';
    if(reason===null&&marginCalibration&&mixture){
      // The existing exact-line member reader derives its original Margin
      // from the two authored team scores. Preserve that literal ML mass,
      // including its floating-point subtraction, before changing the mean.
      const parentReader=computeNbaMarketProbabilities({projected_home_margin:final.homeScore-final.awayScore,projected_total:total,market_spread_home:null,market_total:null,
        margin_sd_base:probabilities.margin_sd_used,total_sd_base:probabilities.total_sd_used,margin_residual_mixture:{core_sigma_multiplier:mixture.coreSigmaMultiplier,tail_sigma_multiplier:mixture.tailSigmaMultiplier,tail_weight:mixture.tailWeight}});
      const receipt:NbaConditionalMarginReceipt={release:NBA_CONDITIONAL_MARGIN_RELEASE,objectSha256:NBA_CONDITIONAL_MARGIN_OBJECT_SHA256,parentMean:marginCalibration.mean,parentVariance:marginCalibration.variance,referenceMean:marginCalibration.referenceMean,
        homeWinProbability:parentReader.ml_home_win_prob,coreSigmaMultiplier:mixture.coreSigmaMultiplier,tailSigmaMultiplier:mixture.tailSigmaMultiplier,tailWeight:mixture.tailWeight};
      if(!(receipt.homeWinProbability>0&&receipt.homeWinProbability<1))reason="unresolved_parent_winner_mass";
      else{
      const law=createNbaConditionalMarginLaw(receipt);
      if(!law.meanWinnerCoherent||Math.abs(law.mean)>=total)reason='whole_native_mean_coherence_fallback';
      else{
        final={...final,marginHome:law.mean,homeScore:(total+law.mean)/2,awayScore:(total-law.mean)/2,spreadResidual:consensus.spreadHome===null?null:law.mean+consensus.spreadHome};
        const norm=(1-mixture.tailWeight)*mixture.coreSigmaMultiplier**2+mixture.tailWeight*mixture.tailSigmaMultiplier**2;
        probabilities=computeNbaMarketProbabilities({projected_home_margin:law.mean,projected_total:total,market_spread_home:consensus.spreadHome,market_total:consensus.totalLine,
          margin_sd_base:Math.sqrt(law.variance/norm),total_sd_base:probabilities.total_sd_used,native_total:nativeTotalReceipt,margin_residual_mixture:{core_sigma_multiplier:mixture.coreSigmaMultiplier,tail_sigma_multiplier:mixture.tailSigmaMultiplier,tail_weight:mixture.tailWeight},conditional_margin:receipt});
        conditionalMargin={status:'applied',release:NBA_CONDITIONAL_MARGIN_RELEASE,reason:'complete_native_conditional_source_disagreement',receipt,mean:law.mean,variance:law.variance,evaluatedAt:marginCalibration.evaluatedAt,parentHeadHash:marginCalibration.headHash};
      }
      }
    }
    if(reason!==null)conditionalMargin={status:'incumbent',release:NBA_CONDITIONAL_MARGIN_RELEASE,reason};
  }
  let nativeMarginEnsemble: NbaNativeMarginAudit | null = null;
  if (args.nativeMarginState && args.marginCalibration && marginCalibration && args.conditionalMarginMode) {
    const m = marginCalibration;
    const receipt = buildNbaNativeMarginEnsembleReceipt({ state: args.nativeMarginState, evaluatedAt: args.marginCalibration.evaluatedAt,
      homeTeam: m.homeTeam, awayTeam: m.awayTeam, baseMargin: m.baseMargin, referenceMean: m.referenceMean,
      total: final.total, eventId: args.externalGameId,
      control: { kind: conditionalMargin?.status === "applied" ? "winner_conditioned" : "two_normal",
        parentHeadHash: m.headHash, parentMean: m.mean, parentVariance: m.variance, referenceMean: m.referenceMean,
        homeWinProbability: probabilities.ml_home_win_prob } });
    const law = createNbaNativeMarginEnsembleLaw(receipt);
    final = { ...final, marginHome: law.mean, homeScore: (final.total + law.mean) / 2, awayScore: (final.total - law.mean) / 2,
      spreadResidual: consensus.spreadHome === null ? null : law.mean + consensus.spreadHome };
    probabilities = computeNbaMarketProbabilities({ projected_home_margin: law.mean, projected_total: final.total,
      market_spread_home: consensus.spreadHome, market_total: consensus.totalLine,
      margin_sd_base: Math.sqrt(law.variance / (.85 * .85 ** 2 + .15 * 2.5 ** 2)), total_sd_base: probabilities.total_sd_used,
      native_margin: law.receipt,native_total:nativeTotalReceipt });
    nativeMarginEnsemble = { status: "applied", release: NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE, headHash: NBA_NATIVE_MARGIN_HEAD.hash,
      evaluatedAt: args.marginCalibration.evaluatedAt, receipt: law.receipt, feedback: nbaNativeMarginFeedback(law.receipt, consensus.spreadHome),
      mean: law.mean, variance: law.variance, effectivePositiveWeight: law.effectivePositiveWeight,
      positiveConditionalApplied: law.positiveConditionalApplied, wholeControlFallback: law.wholeControlFallback };
  }
  let nativeMarginLocation:NbaNativeLocationAudit|null=null;
  if(args.nativeMarginLocationState&&nativeMarginEnsemble){
    const receipt=buildNbaNativeLocationReceipt({state:args.nativeMarginLocationState,sourceEpoch:consequence?.release??NBA_MARKET_CONSEQUENCE_RELEASE,
      base:nativeMarginEnsemble.receipt,independent:{margin:independent.marginHome,total:independent.total}}),law=createNbaNativeLocationLaw(receipt);
    final={...final,marginHome:law.mean,homeScore:(total+law.mean)/2,awayScore:(total-law.mean)/2,spreadResidual:consensus.spreadHome===null?null:law.mean+consensus.spreadHome};
    probabilities=computeNbaMarketProbabilities({projected_home_margin:law.mean,projected_total:total,market_spread_home:consensus.spreadHome,market_total:consensus.totalLine,
      margin_sd_base:Math.sqrt(law.variance/(.85*.85**2+.15*2.5**2)),total_sd_base:probabilities.total_sd_used,native_margin:law.receipt,native_total:nativeTotalReceipt});
    nativeMarginLocation={status:"applied",release:NBA_NATIVE_MARGIN_LOCATION_RELEASE,headHash:NBA_NATIVE_MARGIN_LOCATION_HEAD.hash,evaluatedAt:law.receipt.evaluatedAt,receipt:law.receipt,mean:law.mean,variance:law.variance};
  }
  const independentPicks = {
    moneyline: independent.marginHome >= 0 ? "home" as const : "away" as const,
    spread: consensus.spreadHome === null
      ? null
      : independent.marginHome + consensus.spreadHome >= 0 ? "home" as const : "away" as const,
    total: consensus.totalLine === null
      ? null
      : independent.total - consensus.totalLine >= 0 ? "over" as const : "under" as const,
  };
  const picks = {
    moneyline: selectNbaSideFromProbability({
      probability: probabilities.ml_home_win_prob,
      above: "home" as const,
      below: "away" as const,
      tie: independentPicks.moneyline,
    })!,
    spread: selectNbaSideFromProbability({
      probability: probabilities.spread_home_cover_prob,
      above: "home" as const,
      below: "away" as const,
      tie: independentPicks.spread,
    }),
    total: selectNbaSideFromProbability({
      probability: probabilities.total_over_prob,
      above: "over" as const,
      below: "under" as const,
      tie: independentPicks.total,
    }),
  };
  return {
    modelRelease: args.artifact.release,
    probabilityCalibration: args.artifact.distribution.marginCalibration ?? {
      release: "legacy_normal_residual",
      family: "normal_residual" as const,
    },
    independent,
    ...(totalCalibration === null ? {} : { totalCalibration }),
    ...(marginCalibration === null ? {} : { marginCalibration }),
    ...(conditionalMargin===null?{}:{conditionalMargin}),
    ...(nativeMarginEnsemble===null?{}:{nativeMarginEnsemble}),
    ...(nativeMarginLocation===null?{}:{nativeMarginLocation}),
    consensus,
    openingSpread,
    marketReader: args.marketReader ?? null,
    priceLaw,
    marketConsequence: consequence,
    continuousMarketDecision: !args.retainLegacyScoreReconciliation,
    final,
    probabilities,
    picks,
    readerDecisionAudit: {
      pricedContractChecks: {
        spread: (args.marketReader?.reads.spread.trails ?? []).map(trail => readNbaPricedMarketMovement({ market: "spread", trail, law: priceLaw })),
        total: (args.marketReader?.reads.total.trails ?? []).map(trail => readNbaPricedMarketMovement({ market: "total", trail, law: priceLaw })),
      },
      independentPicks,
      finalPicks: picks,
      spreadReadQualified: final.movementQualified,
      spreadCorrectionApplied: final.movementApplied && (consequence === null || spreadEvidence.length > 0),
      totalReadQualified: final.totalMovementQualified,
      totalCorrectionApplied: final.totalMovementApplied,
      spreadMagnitudePoints: marginCalibration !== null ? Math.abs(marginCalibration.readerMarginContribution)
        : consequence ? Math.abs(final.marginHome - independent.marginHome) : qualifiedSpreadRead?.magnitudePoints ?? null,
      totalMagnitudePoints: totalCalibration !== null ? Math.abs(totalCalibration.readerTotalContribution)
        : consequence ? Math.abs(final.total - independent.total) : qualifiedTotalRead?.magnitudePoints ?? null,
      effects: consequence ? {
        moneyline: marginCalibration !== null ? "calibrated_after_market_reader" as const
          : independentPicks.moneyline !== picks.moneyline ? "flipped_by_causal_market_episode" as const : consequence.actions.margin,
        spread: marginCalibration !== null ? "calibrated_after_market_reader" as const
          : independentPicks.spread !== picks.spread ? "flipped_by_causal_market_episode" as const : consequence.actions.margin,
        total: totalCalibration !== null ? "calibrated_after_market_reader" as const
          : independentPicks.total !== picks.total ? "flipped_by_causal_market_episode" as const : consequence.actions.total,
      } : {
        moneyline: marginCalibration !== null ? "calibrated_after_market_reader" as const : independentPicks.moneyline !== picks.moneyline
          ? "flipped_by_validated_spread_score" as const
          : "unchanged_no_direct_moneyline_authority" as const,
        spread: marginCalibration !== null ? "calibrated_after_market_reader" as const : independentPicks.spread !== picks.spread
          ? "flipped_by_validated_spread_read" as const
          : final.movementQualified
            ? "confirmed_by_validated_spread_read" as const
            : "unchanged_no_qualified_spread_read" as const,
        total: independentPicks.total !== picks.total
          ? "flipped_by_validated_total_read" as const
          : final.totalMovementQualified
            ? "confirmed_by_validated_total_read" as const
            : "unchanged_no_qualified_total_read" as const,
      },
    },
  };
}

function pickConfidence(probability: number): number {
  return Math.round(Math.max(probability, 1 - probability) * 1_000) / 10;
}

/**
 * Translate the coherent candidate into the existing DTO prediction contract.
 * Downstream price selection and grades therefore consume the exact same final
 * score and calibrated residual distribution instead of the legacy formula.
 */
export function applyNbaProfessionalCandidate(args: {
  baseline: NbaModelV1Output;
  candidate: ReturnType<typeof buildNbaProfessionalCandidate>;
  /** Same-input audit hook for the superseded count-only injury cap. */
  retainLegacyInjuryCap?: boolean;
}): NbaModelV1Output {
  const { baseline, candidate, retainLegacyInjuryCap = false } = args;
  // The professional model cannot treat every listed player as the same
  // basketball impact. Keep exact availability evidence, but retire the
  // legacy count-only cap. Missing-source risk still flows through the
  // model's data-quality tier; price/coverage caps remain untouched.
  const professionalCaps = retainLegacyInjuryCap
    ? baseline.v1_breakdown.applied_caps
    : baseline.v1_breakdown.applied_caps.filter((entry) => entry.source !== "injury");
  const professionalAvailabilityReasons = retainLegacyInjuryCap ? [] : [
    baseline.v1_breakdown.injury_review.major_out_count > 0
      ? `${baseline.v1_breakdown.injury_review.major_out_count} verified OUT player(s); no count-only professional confidence cap applied.`
      : null,
    baseline.v1_breakdown.injury_review.major_unknown_count > 0
      ? `${baseline.v1_breakdown.injury_review.major_unknown_count} unresolved player status(es); availability remains explicit data-quality context.`
      : null,
  ].filter((reason): reason is string => reason !== null);
  const nonLegacyCapNotes = retainLegacyInjuryCap
    ? baseline.audit.model_integrity_notes
    : baseline.audit.model_integrity_notes.filter((note) => !note.includes("confidence capped"));
  const mlHome = candidate.probabilities.ml_home_win_prob;
  const spreadHome = candidate.probabilities.spread_home_cover_prob;
  const totalOver = candidate.probabilities.total_over_prob;
  const mlPick = candidate.picks.moneyline;
  const spreadPick = candidate.picks.spread ?? baseline.predicted_spread_side;
  const totalPick = candidate.picks.total ?? baseline.predicted_total_side;
  const consequenceSide = (market: "moneyline" | "spread") => {
    const decision = candidate.marketConsequence?.arbitration.margin;
    const signs = new Set((candidate.marketConsequence?.books ?? []).filter(b => episodeIncludesSource(decision, b.book) && b.jointStatus !== "joint_conflict" && !b.ignoredMarkets?.includes(market))
      .flatMap(b => b.proposals.filter(p => p.market === market && Math.abs(p.observedLocationDelta) > 1e-9).map(p => Math.sign(p.observedLocationDelta))));
    return signs.size === 1 ? signs.has(1) ? "home" as const : "away" as const : null;
  };
  const directSide = consequenceSide("moneyline"), spreadSide = consequenceSide("spread");
  return {
    ...baseline,
    predicted_home_score: candidate.final.homeScore,
    predicted_away_score: candidate.final.awayScore,
    predicted_total: candidate.final.total,
    predicted_spread_home: candidate.final.marginHome,
    predicted_ml_winner: mlPick,
    ml_confidence: pickConfidence(mlHome),
    predicted_spread_side: spreadPick,
    spread_confidence: spreadHome === null ? baseline.spread_confidence : pickConfidence(spreadHome),
    predicted_total_side: totalPick,
    total_confidence: totalOver === null ? baseline.total_confidence : pickConfidence(totalOver),
    audit: {
      ...baseline.audit,
      independent_home_score: candidate.independent.homeScore,
      independent_away_score: candidate.independent.awayScore,
      independent_home_sd: candidate.probabilities.margin_sd_used,
      independent_away_sd: candidate.probabilities.margin_sd_used,
      market_total: candidate.consensus.totalLine,
      market_spread_home: candidate.consensus.spreadHome,
      market_home_ml_no_vig: candidate.consensus.mlHomeNoVig,
      market_away_ml_no_vig: candidate.consensus.mlHomeNoVig === null
        ? null
        : 1 - candidate.consensus.mlHomeNoVig,
      market_baseline_valid: candidate.consensus.spreadHome !== null ||
        candidate.consensus.totalLine !== null || candidate.consensus.mlHomeNoVig !== null,
      posterior_home_score: candidate.final.homeScore,
      posterior_away_score: candidate.final.awayScore,
      posterior_total: candidate.final.total,
      posterior_spread_home: candidate.final.marginHome,
      trust_independent: 1,
      ml_pick: mlPick,
      ml_confidence: pickConfidence(mlHome),
      spread_pick: spreadPick,
      spread_confidence: spreadHome === null ? baseline.spread_confidence : pickConfidence(spreadHome),
      total_pick: totalPick,
      total_confidence: totalOver === null ? baseline.total_confidence : pickConfidence(totalOver),
      professional_grade_context: {
        continuousMarketDecision: candidate.continuousMarketDecision,
        namedBookPostures: {
          moneyline: candidate.marketConsequence ? resolveNbaConsequencePosture({ consequence: candidate.marketConsequence, market: "moneyline", pickedSide: mlPick })
            : resolveNbaNamedBookPosture({ reader: candidate.marketReader, market: "moneyline", pickedSide: mlPick, priceLaw: candidate.priceLaw }),
          spread: candidate.marketConsequence ? resolveNbaConsequencePosture({ consequence: candidate.marketConsequence, market: "spread", pickedSide: spreadPick })
            : resolveNbaNamedBookPosture({ reader: candidate.marketReader, market: "spread", pickedSide: spreadPick, priceLaw: candidate.priceLaw }),
          total: candidate.marketConsequence ? resolveNbaConsequencePosture({ consequence: candidate.marketConsequence, market: "total", pickedSide: totalPick })
            : resolveNbaNamedBookPosture({ reader: candidate.marketReader, market: "total", pickedSide: totalPick, priceLaw: candidate.priceLaw }),
        },
        moneyline: {
          directReadQualified: candidate.marketConsequence ? directSide !== null : candidate.marketReader?.reads.moneyline.status === "qualified",
          directReadSide:
            candidate.marketConsequence ? directSide : candidate.marketReader?.reads.moneyline.side === "home" ||
            candidate.marketReader?.reads.moneyline.side === "away"
              ? candidate.marketReader.reads.moneyline.side
              : null,
          spreadReadQualified: candidate.marketConsequence ? spreadSide !== null : candidate.marketReader?.reads.spread.status === "qualified",
          spreadReadSide:
            candidate.marketConsequence ? spreadSide : candidate.marketReader?.reads.spread.side === "home" ||
            candidate.marketReader?.reads.spread.side === "away"
              ? candidate.marketReader.reads.spread.side
              : null,
          spreadCorrectionApplied: candidate.readerDecisionAudit.spreadCorrectionApplied,
          spreadSideFlipped: candidate.readerDecisionAudit.independentPicks.moneyline !==
            candidate.readerDecisionAudit.finalPicks.moneyline,
          ...(candidate.marketConsequence ? { jointConflict: candidate.marketConsequence.books.some(b => b.jointStatus === "joint_conflict") ||
            candidate.marketConsequence.arbitration.margin.conflicts.length > 0 ||
            candidate.marketConsequence.reasons.some(r => r.includes("provider_economic_conflict")) } : {}),
        },
        spread: {
          readQualified: candidate.final.movementQualified,
          correctionApplied: candidate.readerDecisionAudit.spreadCorrectionApplied,
          magnitudePoints: candidate.readerDecisionAudit.spreadMagnitudePoints,
        },
        total: {
          readQualified: candidate.final.totalMovementQualified,
          correctionApplied: candidate.final.totalMovementApplied,
          magnitudePoints: candidate.readerDecisionAudit.totalMagnitudePoints,
        },
      },
      model_integrity_notes: [
        ...nonLegacyCapNotes,
        ...professionalAvailabilityReasons,
        `Professional independent release: ${candidate.modelRelease}.`,
        `Unified projection release: ${candidate.final.release}.`,
        ...(candidate.marketConsequence ? [
          `Continuous margin decision: ${candidate.marketConsequence.actions.margin}; Total: ${candidate.marketConsequence.actions.total}.`,
          `Market evidence epoch: ${candidate.marketConsequence.state.knowledgeAt}; numerical independent revisions preserve source knowledge; only attested coordinate-specific consumed information retires overlap.`,
          ...candidate.marketConsequence.reasons,
        ] : [candidate.final.movementApplied
          ? "Qualified target-excluded categorical Spread reader changed the final margin; no consensus weight was applied."
          : "Independent score remained authoritative; no categorical Spread correction was applied.",
        candidate.final.totalMovementApplied
          ? "Qualified target-excluded categorical Total disagreement changed the final total; no consensus weight was applied."
          : "Independent total remained authoritative; no categorical Total correction was applied."]),
      ],
    },
    v1_probabilities: candidate.probabilities,
    v1_breakdown: {
      ...baseline.v1_breakdown,
      injury_review: {
        ...baseline.v1_breakdown.injury_review,
        confidence_cap: retainLegacyInjuryCap
          ? baseline.v1_breakdown.injury_review.confidence_cap
          : null,
        reasons: retainLegacyInjuryCap
          ? baseline.v1_breakdown.injury_review.reasons
          : [
              ...baseline.v1_breakdown.injury_review.reasons.filter(
                (reason) => !reason.includes("confidence capped"),
              ),
              ...professionalAvailabilityReasons,
            ],
      },
      applied_caps: professionalCaps,
      notes: [
        ...(retainLegacyInjuryCap
          ? baseline.v1_breakdown.notes
          : [
              ...baseline.v1_breakdown.notes.filter((note) => !note.includes("confidence capped")),
              ...professionalAvailabilityReasons,
            ]),
        candidate.marketConsequence ? "Professional independent forecast and continuous causal market decision reconciled into one final score law."
          : "Professional point-in-time scorer applied without continuous market context.",
      ],
    },
  };
}
