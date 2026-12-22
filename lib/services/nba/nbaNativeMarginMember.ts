import { assertNbaJointEvidenceMember } from "./nbaJointEvidenceMember";
import type { NbaDailyEdgeGameDto } from './buildNbaDailyEdgeDto';
import { computeNbaMarketProbabilities } from '../../automodel/nba/nbaDistribution';
import { createNbaNativeMarginEnsembleLaw, nbaNativeMarginFeedback, type NbaNativeMarginAudit } from '../../automodel/nba/nbaNativeMarginEnsemble';
import { NBA_NATIVE_MARGIN_HEAD, validateNbaNativeGateFeedback } from '../../automodel/nba/nbaNativeMarginState';
import { isSupportedNbaMarginParent } from '../../automodel/nba/nbaMarginReceiptLineage';
import { createNbaConditionalMarginLaw, type NbaConditionalMarginReceipt } from '../../automodel/nba/nbaConditionalMargin';
import{assertNbaNativeLocationMember}from'./nbaNativeLocationMember';
import{NBA_NATIVE_MARGIN_LOCATION_RELEASE}from'../../automodel/nba/nbaNativeMarginLocation';
import { createNbaTotalReliabilityLaw, assertNbaTotalReliabilityParent, nbaTotalReliabilityHash,
  type NbaTotalReliabilityAudit } from '../../automodel/nba/nbaTotalReliability';
import type { NbaNativeTotalAudit } from '../../automodel/nba/nbaNativeTotal';

/** New authoring only. Literal locked payload precedence runs before this. */
export function assertNbaNativeMarginMember(game: NbaDailyEdgeGameDto): boolean {
 if(game.grounding_audit?.joint_evidence)return assertNbaJointEvidenceMember(game,assertNbaNativeMarginMember);
  const reliability = game.grounding_audit?.total_reliability as NbaTotalReliabilityAudit | undefined;
  if (reliability) {
    const originalMargin = game.grounding_audit?.native_margin_ensemble as { receipt?: unknown } | undefined;
    const originalTotal = game.grounding_audit?.total_calibration as NbaNativeTotalAudit | undefined;
    if (reliability.status !== 'applied' || !originalMargin?.receipt || !originalTotal?.receipt ||
        reliability.parentMarginReceiptHash !== nbaTotalReliabilityHash(originalMargin.receipt) ||
        !reliability.parentProjection) throw Error('NBA Total overlay has no literal original Margin source');
    assertNbaTotalReliabilityParent(reliability.receipt, originalTotal.receipt);
    const law = createNbaTotalReliabilityLaw(reliability.receipt);
    const sourceAudit = { ...game.grounding_audit };
    delete sourceAudit.total_reliability;
    // This is the exact separately STORED source projection in the new R1
    // grammar. Never infer or replace a projection in a legacy locked payload.
    const source = { ...game, projection: reliability.parentProjection, grounding_audit: sourceAudit };
    if (!assertNbaNativeMarginMember(source)) throw Error('NBA Total overlay original native Margin is unavailable');
    const p = game.projection, margin = source.projection.spread_home;
    if (p.spread_home !== margin || Math.abs(p.total - law.mean) > 1e-9 ||
        Math.abs(p.home_score + p.away_score - law.mean) > 1e-9 ||
        Math.abs(p.home_score - p.away_score - margin) > 1e-9 || p.home_score <= 0 || p.away_score <= 0) {
      throw Error('NBA Total overlay changed the original Margin or lost score coherence');
    }
    return true;
  }
  const current=game.grounding_audit?.native_margin_ensemble as{release?:string;receipt?:{schema?:string}}|undefined;
  if(current?.release===NBA_NATIVE_MARGIN_LOCATION_RELEASE||current?.receipt?.schema==='nba-native-margin-location-r2')return assertNbaNativeLocationMember(game);
  const a = game.grounding_audit?.native_margin_ensemble as NbaNativeMarginAudit | undefined;
  if (a == null) return false;
  if (a.status !== 'applied') throw Error('NBA native Margin member status differs');
  const r = a.receipt, at = Date.parse(a.evaluatedAt), tip = Date.parse(game.tip_iso_utc ?? '');
  if (!r || !Number.isFinite(at) || !Number.isFinite(tip) || at >= tip || r.eventId !== game.game_external_id ||
      r.evaluatedAt !== a.evaluatedAt || a.release !== r.release || a.headHash !== r.headHash) throw Error('NBA native Margin member receipt/clock differs');
  const parent = game.grounding_audit?.margin_calibration as {
    status?: string; release?: string; headHash?: string; mean?: number; variance?: number; referenceMean?: number;
    sigmaBase?: number; evaluatedAt?: string; stateAvailableAt?: string;
  } | undefined;
  if (parent?.status !== 'applied' || !isSupportedNbaMarginParent(parent.release, parent.headHash, parent.evaluatedAt) ||
      parent.headHash !== NBA_NATIVE_MARGIN_HEAD.controlParentHeadHash || r.control.parentHeadHash !== parent.headHash ||
      parent.evaluatedAt !== r.evaluatedAt || parent.mean !== r.control.parentMean || parent.variance !== r.control.parentVariance ||
      parent.referenceMean !== r.control.referenceMean || !Number.isFinite(parent.sigmaBase) ||
      Date.parse(parent.stateAvailableAt??'') !== Date.parse(r.stateAvailableAt)) throw Error('NBA native Margin original parent binding differs');
  const conditional = game.grounding_audit?.conditional_margin_calibration as { status?: string;receipt?:NbaConditionalMarginReceipt;evaluatedAt?:string;parentHeadHash?:string;mean?:number;variance?:number } | undefined;
  if ((r.control.kind === 'winner_conditioned') !== (conditional?.status === 'applied')) throw Error('NBA native Margin control family differs');
  const total = game.projection.total, sourceMean = (total + parent.mean!) / 2 - (total - parent.mean!) / 2;
  const source = computeNbaMarketProbabilities({ projected_home_margin: sourceMean, projected_total: total,
    market_spread_home: null, market_total: null, margin_sd_base: parent.sigmaBase!, total_sd_base: 1,
    margin_residual_mixture: { core_sigma_multiplier: .85, tail_weight: .15, tail_sigma_multiplier: 2.5 } });
  const near = (x: number, y: number) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x-y) <= 1e-9;
  if (!near(r.control.homeWinProbability, source.ml_home_win_prob)) throw Error('NBA native Margin original winner mass differs');
  const law = createNbaNativeMarginEnsembleLaw(r), p = game.projection;
  if (r.control.kind === 'winner_conditioned') {
    const child=conditional?.receipt;
    if (!child || conditional!.evaluatedAt!==r.evaluatedAt || conditional!.parentHeadHash!==parent.headHash ||
        child.parentMean!==r.control.parentMean || child.parentVariance!==r.control.parentVariance ||
        child.referenceMean!==r.control.referenceMean || child.homeWinProbability!==r.control.homeWinProbability) throw Error('NBA native Margin conditional control binding differs');
    const control=createNbaConditionalMarginLaw(child);
    if(!near(control.mean,law.control.mean)||!near(control.variance,law.control.variance)||
       !near(conditional!.mean??NaN,control.mean)||!near(conditional!.variance??NaN,control.variance))throw Error('NBA native Margin conditional control moments differ');
  }
  if (r.total !== p.total || !(p.total > Math.abs(law.mean)) || !near(p.spread_home, law.mean) ||
      !near(p.home_score-p.away_score, law.mean) || !near(p.home_score+p.away_score, p.total) ||
      !near(a.mean, law.mean) || !near(a.variance, law.variance) || a.effectivePositiveWeight !== law.effectivePositiveWeight ||
      a.positiveConditionalApplied !== law.positiveConditionalApplied || a.wholeControlFallback !== law.wholeControlFallback) throw Error('NBA native Margin member moments differ');
  let homeLine: number | null = null;
  for (const market of ['ml','spread'] as const) {
    const row = game.intelligence[market];
    if (row.pick_side === null) continue;
    if (row.pick_side !== 'home' && row.pick_side !== 'away') throw Error('NBA native Margin member side differs');
    const line = row.consensus_line;
    if (market === 'spread') {
      if (line === null || !Number.isFinite(line)) throw Error('NBA native Margin member contract lacks a line');
      homeLine = row.pick_side === 'home' ? line : -line;
    }
    const home = law.survival(market === 'ml' ? 0 : -homeLine!), selected = row.pick_side === 'home' ? home : 1-home;
    if (selected < .5-1e-12 || row.model_prob_on_pick === null || !near(row.model_prob_on_pick, selected)) throw Error('NBA native Margin native contract probability differs');
  }
  validateNbaNativeGateFeedback(a.feedback);
  const expected = nbaNativeMarginFeedback(law.receipt, homeLine);
  if (a.feedback.sha256 !== expected.sha256) throw Error('NBA native Margin original feedback contract differs');
  return true;
}
