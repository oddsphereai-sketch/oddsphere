import {readFileSync} from 'node:fs';
import {syntheticNbaNativeMember} from './nativeMarginMemberR1';
import {decodeNbaNativeFrozen} from '../../../lib/automodel/nba/nbaNativeMarginCodec';
import marginSeed from '../../../lib/automodel/nba/modelArtifacts/nbaNativeMarginLocationBootstrapR2.json';
import totalSeed from '../../../lib/automodel/nba/modelArtifacts/nbaNativeTotalBootstrapR6.json';
import {decodeNbaNativeLocationState,buildNbaNativeLocationReceipt,createNbaNativeLocationLaw,NBA_NATIVE_MARGIN_LOCATION_HEAD,type NbaEncodedNativeLocationState} from '../../../lib/automodel/nba/nbaNativeMarginLocation';
import {decodeNbaNativeTotalState,buildNbaNativeTotalReceipt,createNbaNativeTotalLaw,NBA_NATIVE_TOTAL_HEAD,type NbaEncodedNativeTotalState,type NbaNativeTotalParent} from '../../../lib/automodel/nba/nbaNativeTotal';
import {predictNbaPaceOvertimeTotal} from '../../../lib/automodel/nba/nbaPaceOvertimeTotal';
import {NBA_PACE_OVERTIME_TOTAL_HEAD} from '../../../lib/services/nba/nbaPaceOvertimeTotalFeedback';
import {nbaNativeMarginFeedback,type NbaNativeMarginReceipt} from '../../../lib/automodel/nba/nbaNativeMarginEnsemble';

/** Synthetic authoring at genuinely eligible clocks. Never a historical record. */
export function syntheticCompleteNativeMember(index=0,evaluatedAtOverride?:string){
 const game=syntheticNbaNativeMember(index),at=evaluatedAtOverride??new Date(Date.parse(NBA_NATIVE_MARGIN_LOCATION_HEAD.availableBy)+60000).toISOString(),tip=new Date(Date.parse(at)+86400000).toISOString();
 const ms=decodeNbaNativeFrozen<{locationState:NbaEncodedNativeLocationState}>(marginSeed);
 const ts=decodeNbaNativeFrozen<{state:NbaEncodedNativeTotalState;parentCheckpoint:{state:Parameters<typeof predictNbaPaceOvertimeTotal>[0]['state']}}>(totalSeed);
 const ingredients=(JSON.parse(readFileSync('scripts/fixtures/nba-native-total-r6.json','utf8'))as{syntheticExampleIngredients:{parent:NbaNativeTotalParent;independent:{margin_home:number;total:number}}}).syntheticExampleIngredients;
 const independent={margin:ingredients.independent.margin_home,total:ingredients.independent.total,totalSigma:NBA_NATIVE_TOTAL_HEAD.independentTotalSigma};
 const old=ingredients.parent,source={...old.source,gameId:game.game_external_id,featureCutoff:tip};
 const parent={...predictNbaPaceOvertimeTotal({head:NBA_PACE_OVERTIME_TOTAL_HEAD,state:ts.parentCheckpoint.state,baseTotal:old.baseTotal,referenceMean:old.referenceMean,referenceFairOver:old.reference.fairOver,evaluatedAt:at,source}),baseReaderTotal:old.baseTotal,reference:old.reference}as NbaNativeTotalParent;
 const totalReceipt=buildNbaNativeTotalReceipt({state:decodeNbaNativeTotalState(ts.state),parent,independent,eventId:game.game_external_id,tip,line:(old.reference as typeof old.reference & {line:number}).line,evaluatedAt:at}),total=createNbaNativeTotalLaw(totalReceipt);
 const base=structuredClone((game.grounding_audit!.native_margin_ensemble as{receipt:NbaNativeMarginReceipt}).receipt);base.evaluatedAt=at;base.total=total.mean;
 const marginReceipt=buildNbaNativeLocationReceipt({state:decodeNbaNativeLocationState(ms.locationState),sourceEpoch:NBA_NATIVE_MARGIN_LOCATION_HEAD.contextEpoch,base,independent}),margin=createNbaNativeLocationLaw(marginReceipt);
 game.tip_iso_utc=tip;game.projection={total:total.mean,home_score:(total.mean+margin.mean)/2,away_score:(total.mean-margin.mean)/2,spread_home:margin.mean};
 const audit=game.grounding_audit!;
 Object.assign(audit.margin_calibration!,{evaluatedAt:at,baseReaderRelease:NBA_NATIVE_MARGIN_LOCATION_HEAD.contextEpoch});
 Object.assign(audit.conditional_margin_calibration!,{evaluatedAt:at});
 audit.independent_projection={margin_home:independent.margin,total:independent.total};
 audit.market_reader_knowledge_state={independentInput:{margin:independent.margin,total:independent.total,totalSigma:independent.totalSigma}};
 const homeLine=-3.5;
 audit.native_margin_ensemble={status:'applied',release:marginReceipt.release,headHash:marginReceipt.headHash,evaluatedAt:at,receipt:marginReceipt,mean:margin.mean,variance:margin.variance,baseFeedback:nbaNativeMarginFeedback(marginReceipt.base,homeLine)};
 audit.total_calibration={status:'applied',release:totalReceipt.release,headHash:totalReceipt.headHash,evaluatedAt:at,stateAvailableAt:totalReceipt.stateAvailableAt,receipt:totalReceipt,parent:totalReceipt.parent,mean:total.mean,variance:total.variance,sigma:Math.sqrt(total.variance),readerTotalContribution:0};
 for(const market of ['ml','spread']as const){const p=margin.survival(market==='ml'?0:-homeLine),row=game.intelligence[market];row.pick_side=p>=.5?'home':'away';row.model_prob_on_pick=Math.max(p,1-p);row.consensus_line=market==='ml'?null:p>=.5?homeLine:-homeLine;}
 const row=game.intelligence.total,p=total.survival(totalReceipt.evaluatedLine);row.pick_side=p>=.5?'over':'under';row.model_prob_on_pick=Math.max(p,1-p);row.consensus_line=totalReceipt.evaluatedLine;
 return game;
}
