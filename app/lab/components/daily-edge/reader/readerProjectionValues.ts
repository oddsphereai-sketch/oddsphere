import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import type {ReviewSample,ReviewMarketKey} from "./contracts";
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
/** Display-only. Original locked scores win; no fallback can replace a stored value. */
export function getProjection(game:DailyEdgeGameDto,sample?:ReviewSample,key:ReviewMarketKey="moneyline"){
 const original=sample?.archiveMlbRecords?.[key==="double_chance"?"moneyline":key]?.snapshot_json.predicted_scores_at_lock as {away?:unknown;home?:unknown}|undefined;
 if(!original&&!game.footballProjection&&Object.values(game.markets).every(m=>m.modelProb===null)&&game.projected.away===0&&game.projected.home===0)return null;
 const score=original??(game.lockState==="locked"?game.projected:game.footballProjection?{away:game.footballProjection.expectedAwayPoints,home:game.footballProjection.expectedHomePoints}:game.projected);
 return finite(score.away)&&finite(score.home)?{away:score.away,home:score.home}:null;
}
export function categoryProjection(sample:ReviewSample,key:ReviewMarketKey){
 const g=sample.game,m=key==="double_chance"?g.soccerDoubleChanceMarket!:g.markets[key],score=getProjection(g,sample,key);
 const unit=g.sport==="mlb"?"runs":g.sport==="nhl"||g.sport==="soccer"||g.sport==="ucl"?"goals":"points";
 if(key==="total"){
  if(finite(m.modelTotal))return {label:"Projected total",value:`${m.modelTotal.toFixed(1)} ${unit}`,note:"Stored model total"};
  if(score)return {label:"Score-implied total",value:`${(score.away+score.home).toFixed(1)} ${unit}`,note:"From the projected score"};
 }
 if(key==="first_inning"&&!["mlb","soccer","ucl"].includes(g.sport)&&score){
  const margin=score.away-score.home;
  return {label:"Score-implied margin",value:margin===0?"Even":`${margin>0?g.awayTeam:g.homeTeam} by ${Math.abs(margin).toFixed(1)}`,note:"From the projected score · separate from the market line"};
 }
 return {label:key==="first_inning"?g.sport==="mlb"?"First-inning probability":"BTTS probability":key==="double_chance"?"Double-chance probability":"Win probability",value:finite(m.modelProb)?`${(m.modelProb*100).toFixed(1)}%`:"Not stored",note:"Stored selected-outcome probability"};
}
