import fs from "node:fs";import {gunzipSync,gzipSync} from "node:zlib";import {createHash}from "node:crypto";
import {nbaResidualQuantile}from "../../../lib/services/nba/nbaPricedMarketMovement";
import artifact from "../../../lib/automodel/nba/modelArtifacts/nbaProfessionalR15.json";
import {sourceRelativeHash}from "../../../lib/research/nba/nbaSourceRelativeTotal";
const[censusPath,contextsPath,output]=process.argv.slice(2);if(!output||fs.existsSync(output))throw Error("usage INPUT CONTEXTS NEW_OUTPUT");
type MarginRow={id:number;gameId:number;release:string;slate:string;startAt:string;lockedAt:string;asOf:string;finalAvailableAt:string;independentMargin:number;publishedMargin:number;publishedTotal:number;actualMargin:number;sourceMargin:number|null;refusal:string|null;homeSpread:number};
type Grade={actual_home_score:number;actual_away_score:number;graded_at:string};
type Meta={id:number;game_id:number;sport:string;market:string;model_version:string;slate_date:string;game_date:string;locked_at:string;line_value:number|null;side:string;prediction_grades:Grade|Grade[]};
type Context={book:string;market:string;provider:string;threshold:number;fairAtBookContract:number;sourceAt:string;captureAt:string;conflicted:boolean};
type Capture={id:number;asOf:string;currentPrice?:{sportsbook:string};independent:{total:number;margin_home:number};contexts:Context[]|null;execution?:{excluded?:{total?:string[]};cycleMarkets?:string[]};finalTotal:number;finalMargin:number};
const cBytes=fs.readFileSync(censusPath),pBytes=fs.readFileSync(contextsPath),c=JSON.parse(gunzipSync(cBytes).toString()) as {rows:Meta[]},p=JSON.parse(gunzipSync(pBytes).toString()) as {rows:Capture[]};
const metadata=new Map<number,Meta>(c.rows.map(r=>[r.id,r])),before=sourceRelativeHash(p.rows),receipts:Record<string,unknown>[]=[],rows:MarginRow[]=[];
const canon=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
for(const r of p.rows){const m=metadata.get(r.id);if(!m||m.sport!=="nba"||m.market!=="total"||!r.independent)throw Error("context_identity");
 const g=Array.isArray(m.prediction_grades)?m.prediction_grades[0]:m.prediction_grades;if(!g||![g.actual_home_score,g.actual_away_score].every(Number.isFinite))throw Error("missing_frozen_final");
 let refusal:string|null=null,sourceTotal:number|null=null,chosen:Context|null=null;
 const choices=(r.contexts??[]).filter(v=>v.book==="pinnacle"&&v.market==="spread");
 const target="original_moneyline_and_spread_exclusions",allExcluded=r.execution?.excluded as {moneyline?:string[];spread?:string[]}|undefined,excluded=[...(allExcluded?.moneyline??[]),...(allExcluded?.spread??[])].map(canon);
 if(!allExcluded?.moneyline?.length||!allExcluded?.spread?.length||excluded.includes("pinnacle")||r.execution?.cycleMarkets?.some(m=>m==="moneyline"||m==="spread"))refusal="unproved_target_free_source";
 else if(!choices.length)refusal="missing_original_pinnacle_context";
 else if(choices.some(v=>v.conflicted||![v.threshold,v.fairAtBookContract].every(Number.isFinite)||v.fairAtBookContract<=0||v.fairAtBookContract>=1||
  ![v.sourceAt,v.captureAt,r.asOf,m.locked_at,m.game_date].every(s=>typeof s==="string"&&Number.isFinite(Date.parse(s)))||
  Date.parse(v.sourceAt)>Date.parse(v.captureAt)||Date.parse(v.captureAt)>Date.parse(r.asOf)||Date.parse(r.asOf)>Date.parse(m.locked_at)||Date.parse(m.locked_at)>=Date.parse(m.game_date)))refusal="invalid_original_source_context";
 else{const latest=[...choices].sort((a,b)=>Date.parse(b.captureAt)-Date.parse(a.captureAt)||Number(b.provider==="owls")-Number(a.provider==="owls"));
  if(latest.some(v=>Date.parse(v.captureAt)===Date.parse(latest[0].captureAt)&&(v.threshold!==latest[0].threshold||v.fairAtBookContract!==latest[0].fairAtBookContract)))refusal="conflicting_original_source_providers";
  else{chosen=latest[0];sourceTotal=chosen.threshold+nbaResidualQuantile("spread",chosen.fairAtBookContract,{marginSigma:artifact.distribution.marginSigma,totalSigma:artifact.distribution.totalSigma,marginMixture:artifact.distribution.marginCalibration?{core_sigma_multiplier:artifact.distribution.marginCalibration.coreSigmaMultiplier,tail_weight:artifact.distribution.marginCalibration.tailWeight,tail_sigma_multiplier:artifact.distribution.marginCalibration.tailSigmaMultiplier}:undefined});}}
 const spread=c.rows.filter(a=>a.game_id===m.game_id&&a.model_version===m.model_version&&a.market==="spread");if(spread.length!==1||!Number.isFinite(spread[0].line_value))throw Error("missing_original_spread_contract");
 rows.push({id:m.id,gameId:m.game_id,release:m.model_version,slate:m.slate_date,startAt:m.game_date,lockedAt:m.locked_at,asOf:r.asOf,finalAvailableAt:g.graded_at,
  independentMargin:r.independent.margin_home,publishedTotal:r.finalTotal,publishedMargin:r.finalMargin,actualMargin:g.actual_home_score-g.actual_away_score,sourceMargin:sourceTotal,refusal,homeSpread:spread[0].side==="home"?spread[0].line_value!:-spread[0].line_value!});
 receipts.push({id:r.id,source:chosen,targetBook:target,excluded,execution:r.execution});
}
if(sourceRelativeHash(p.rows)!==before||new Set(rows.map(r=>r.gameId)).size!==rows.length||rows.length>256)throw Error("source_mutation_or_scope");
const out={createdAt:new Date().toISOString(),censusSha256:createHash("sha256").update(cBytes).digest("hex"),contextSha256:createHash("sha256").update(pBytes).digest("hex"),
 sourceRowsHashBefore:before,sourceRowsHashAfter:sourceRelativeHash(p.rows),sigma:artifact.distribution.marginSigma,rows,receipts,productionWrites:0,providerRequests:0};
const bytes=gzipSync(JSON.stringify(out));fs.writeFileSync(output,bytes,{flag:"wx",mode:0o600});console.log(JSON.stringify({rows:rows.length,eligible:rows.filter(r=>!r.refusal).length,
 training:rows.filter(r=>r.release.includes("r36_")&&!r.refusal).length,refusals:rows.filter(r=>r.refusal).map(r=>({id:r.id,reason:r.refusal})),inputSha256:createHash("sha256").update(bytes).digest("hex")}));
