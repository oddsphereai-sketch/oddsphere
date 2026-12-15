import vectors from '../nba-native-margin-ensemble-r1.json';
import { createNbaNativeMarginEnsembleLaw, nbaNativeMarginFeedback, type NbaNativeMarginReceipt } from '../../../lib/automodel/nba/nbaNativeMarginEnsemble';
import { NBA_MARGIN_CALIBRATION_HEAD } from '../../../lib/services/nba/nbaMarginResidualFeedback';
import type { NbaDailyEdgeGameDto } from '../../../lib/services/nba/buildNbaDailyEdgeDto';
import {createNbaConditionalMarginLaw,NBA_CONDITIONAL_MARGIN_RELEASE,NBA_CONDITIONAL_MARGIN_OBJECT_SHA256} from '../../../lib/automodel/nba/nbaConditionalMargin';

/** Synthetic arithmetic clocks; these are never stored historical records. */
export function syntheticNbaNativeMember(index=0): NbaDailyEdgeGameDto {
  const r=structuredClone(vectors.rows[index].receipt) as NbaNativeMarginReceipt, law=createNbaNativeMarginEnsembleLaw(r);
  const line=-3.5, ml=law.survival(0), sp=law.survival(-line);
  const child={release:NBA_CONDITIONAL_MARGIN_RELEASE,objectSha256:NBA_CONDITIONAL_MARGIN_OBJECT_SHA256,
    ...r.control,coreSigmaMultiplier:.85,tailSigmaMultiplier:2.5,tailWeight:.15};
  const conditional=createNbaConditionalMarginLaw(child);
  const intel=(p:number,l:number|null)=>({pick_side:p>=.5?'home':'away',pick_label:p>=.5?'ATL':'BOS',
    consensus_line:l===null?null:p>=.5?l:-l,model_prob_on_pick:Math.max(p,1-p),grade:'lean',
    current_price:{sportsbook:'fanduel',odds_american:-110},effective_confidence:56,market_no_vig_prob_pick:.5,
    opp_ev_percentage_pick:3,rationale:[],fair_reference_books:[],fair_reference_mode:'paired'});
  return {game_external_id:r.eventId,matchup:'BOS @ ATL',home_abbr:'ATL',away_abbr:'BOS',tip_iso_utc:new Date(Date.parse(r.evaluatedAt)+3*3600000).toISOString(),
    projection:{total:r.total,home_score:(r.total+law.mean)/2,away_score:(r.total-law.mean)/2,spread_home:law.mean},
    intelligence:{sources:{has_lines:true,has_splits:false,has_opportunities:false,limited_book_coverage:false,book_count:3},
      ml:intel(ml,null),spread:intel(sp,line),total:{...intel(.6,r.total+3.5),pick_side:'under'}},
    grounding_audit:{margin_calibration:{status:'applied',release:NBA_MARGIN_CALIBRATION_HEAD.release,headHash:NBA_MARGIN_CALIBRATION_HEAD.hash,
      mean:r.control.parentMean,variance:r.control.parentVariance,referenceMean:r.control.referenceMean,
      sigmaBase:Math.sqrt(r.control.parentVariance/(.85*.85**2+.15*2.5**2)),evaluatedAt:r.evaluatedAt,stateAvailableAt:r.stateAvailableAt},
      conditional_margin_calibration:{status:r.control.kind==='winner_conditioned'?'applied':'incumbent',receipt:child,
        evaluatedAt:r.evaluatedAt,parentHeadHash:r.control.parentHeadHash,mean:conditional.mean,variance:conditional.variance},
      native_margin_ensemble:{status:'applied',release:r.release,headHash:r.headHash,evaluatedAt:r.evaluatedAt,receipt:r,
        feedback:nbaNativeMarginFeedback(law.receipt,line),mean:law.mean,variance:law.variance,effectivePositiveWeight:law.effectivePositiveWeight,
        positiveConditionalApplied:law.positiveConditionalApplied,wholeControlFallback:law.wholeControlFallback}}} as unknown as NbaDailyEdgeGameDto;
}
