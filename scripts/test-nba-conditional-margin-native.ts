import assert from 'node:assert/strict';
import fixture from './fixtures/nba-conditional-margin-native-parity.json';
import {createNbaConditionalMarginLaw as create,NBA_CONDITIONAL_MARGIN_RELEASE as release,NBA_CONDITIONAL_MARGIN_OBJECT_SHA256 as objectSha256} from '../lib/automodel/nba/nbaConditionalMargin';
import {computeNbaMarketProbabilities} from '../lib/automodel/nba/nbaDistribution';
import {assertNbaConditionalMarginMember} from '../lib/services/nba/nbaConditionalMarginMember';
import type {NbaDailyEdgeGameDto} from '../lib/services/nba/buildNbaDailyEdgeDto';
const near=(a:number,b:number,e=1e-9)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
for(const r of fixture.rows){
 const receipt={release,objectSha256,parentMean:r.parentMean,parentVariance:r.parentVariance,referenceMean:r.referenceMean,homeWinProbability:r.homeWinProbability,coreSigmaMultiplier:.85,tailSigmaMultiplier:2.5,tailWeight:.15};
 const source=JSON.stringify(receipt),law=create(receipt);assert.equal(law.components.length,6);near(law.mean,r.mean);near(law.variance,r.variance);assert.equal(law.survival(0),r.homeWinProbability);
 let last=1;for(let t=-150;t<=150;t+=.5){const p=law.survival(t);assert(p<=last+1e-14&&p>=0&&p<=1);last=p;}
 for(const c of r.contracts)near(law.survival(c.threshold),c.survival,1e-11);
 const norm=.85*.85**2+.15*2.5**2;
 for(const line of[-10,-3.5,0,4,12.5]){
  const p=computeNbaMarketProbabilities({projected_home_margin:law.mean,projected_total:230,market_spread_home:line,market_total:229.5,margin_sd_base:Math.sqrt(law.variance/norm),total_sd_base:18,margin_residual_mixture:{core_sigma_multiplier:.85,tail_weight:.15,tail_sigma_multiplier:2.5},conditional_margin:receipt});
  assert.equal(p.margin_distribution_used.family,'winner_conditioned_normal_mixture');assert.equal(p.ml_home_win_prob,r.homeWinProbability);near(p.spread_home_cover_prob!,law.survival(-line));
  const originalTotal=computeNbaMarketProbabilities({projected_home_margin:r.parentMean,projected_total:230,market_spread_home:line,market_total:229.5,margin_sd_base:10,total_sd_base:18});assert.equal(p.total_over_prob,originalTotal.total_over_prob);
 }
 const normMember=.85*.85**2+.15*2.5**2,sigmaBase=Math.sqrt(r.parentVariance/normMember),total=230,sourceMean=(total+r.parentMean)/2-(total-r.parentMean)/2;
 const parent=computeNbaMarketProbabilities({projected_home_margin:sourceMean,projected_total:total,market_spread_home:null,market_total:null,margin_sd_base:sigmaBase,total_sd_base:18,margin_residual_mixture:{core_sigma_multiplier:.85,tail_weight:.15,tail_sigma_multiplier:2.5}});
 const memberReceipt={...receipt,homeWinProbability:parent.ml_home_win_prob},memberLaw=create(memberReceipt),line=-3.5,home=memberLaw.survival(-line),side=home>.5?'home':'away';
 const game={tip_iso_utc:'2026-12-05T00:00:00Z',projection:{home_score:(230+memberLaw.mean)/2,away_score:(230-memberLaw.mean)/2,total:230,spread_home:memberLaw.mean},intelligence:{ml:{pick_side:parent.ml_home_win_prob>.5?'home':'away',model_prob_on_pick:Math.max(parent.ml_home_win_prob,1-parent.ml_home_win_prob),consensus_line:null},spread:{pick_side:side,model_prob_on_pick:side==='home'?home:1-home,consensus_line:side==='home'?line:-line}},grounding_audit:{margin_calibration:{status:'applied',release:'nba_market_relative_margin_2026_12_02_r2_reference_strength',headHash:'918b7bf29cd88963895d29fdb0e6730afb1870f32dc10df945f17fbd374f2a5d',mean:r.parentMean,variance:r.parentVariance,referenceMean:r.referenceMean,sigmaBase,evaluatedAt:'2026-12-04T20:00:00Z'},conditional_margin_calibration:{status:'applied',release,receipt:memberReceipt,mean:memberLaw.mean,variance:memberLaw.variance,evaluatedAt:'2026-12-04T20:00:00Z',parentHeadHash:'918b7bf29cd88963895d29fdb0e6730afb1870f32dc10df945f17fbd374f2a5d'}}}as unknown as NbaDailyEdgeGameDto;
 assert(assertNbaConditionalMarginMember(game));const original=JSON.stringify(game);
 const wrong=structuredClone(game);wrong.intelligence.spread.model_prob_on_pick!+=.01;assert.throws(()=>assertNbaConditionalMarginMember(wrong),/probability/);
 const wrongScore=structuredClone(game);wrongScore.projection.home_score+=1;assert.throws(()=>assertNbaConditionalMarginMember(wrongScore),/moments/);
 const early=structuredClone(game);(early.grounding_audit!.conditional_margin_calibration as {evaluatedAt:string}).evaluatedAt='2026-12-03T20:00:00Z';assert.throws(()=>assertNbaConditionalMarginMember(early),/clock/);
 assert.equal(JSON.stringify(game),original);assert.equal(JSON.stringify(receipt),source);
 assert.throws(()=>create({...receipt,objectSha256:'unknown'}),/receipt/);assert.throws(()=>create({...receipt,parentVariance:-1}),/receipt/);assert.throws(()=>create({...receipt,tailWeight:.2}),/receipt/);
}
assert.equal(assertNbaConditionalMarginMember({grounding_audit:{}}as NbaDailyEdgeGameDto),false,'legacy payloads acquire no new semantics');
console.log('PASS synthetic SciPy native Margin parity, six-component covariance, complete CDF/moments, exact winner and Total, exact-line reader, clock/receipt and member binding; originals untouched');
