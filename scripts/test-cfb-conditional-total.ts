import { buildCfbTotalLearningContext } from "../lib/services/football/cfbTotalSequentialLearning";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCfbConditionalTotal, CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE, CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256 } from "../lib/services/football/cfbConditionalTotal";
import { summarizePmf } from "../lib/services/football/cfbMarketSharpAwareShadow";
import { buildCfbV1DecisionBundle, cfbV1LineProbabilities, CFB_V1_CALIBRATION_RELEASE, type CfbV1Forecast } from "../lib/services/football/cfbV1Decision";
import type { NcaafBookOdds } from "../lib/services/football/balldontlieNcaafSlate";
const asOf="2026-12-20T10:00:00Z", kickoff="2026-12-22T20:00:00Z";
const pmf=[{home:28,away:14,probability:.15},{home:35,away:21,probability:.2},{home:42,away:28,probability:.15},{home:14,away:21,probability:.1},{home:21,away:28,probability:.2},{home:28,away:35,probability:.2}];
const forecast:CfbV1Forecast={providerGameId:"fixture-1",awayTeam:"A",homeTeam:"H",gameStartsAt:kickoff,...summarizePmf(pmf),pmf};
const book=(sportsbook:string,line=49,overPrice=-110,underPrice=-110):NcaafBookOdds=>({provider:"balldontlie",providerGameId:"fixture-1",sportsbook,observedAt:asOf,total:{line,overPrice,underPrice},spread:{homeLine:-3.5,awayLine:3.5,homePrice:-110,awayPrice:-110},moneyline:{homePrice:-130,awayPrice:110}});
const learningContext=buildCfbTotalLearningContext({asOf,observations:[]})!;
const args={learningContext,incumbent:forecast,independentWeather:forecast,rawIndependent:forecast,books:[book("execution"),book("circa"),book("fanduel")],evaluatedSportsbook:"execution",line:49,asOf};
const original=JSON.stringify(args),result=applyCfbConditionalTotal(args);assert(result.receipt.applied);assert.equal(result.receipt.families.length,2);assert.equal(result.receipt.families.find(x=>x.family==="fanduel")?.sourceClass,"retail");assert.equal(result.receipt.executionExcluded,"execution");assert.equal(JSON.stringify(args),original);
assert.equal(CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256,"0107205895430db6a8d8d828de229a6f09c185bb5ec410da76c2830ab305639c");
const mass=(f:CfbV1Forecast)=>{const m=new Map<number,number>();for(const c of f.pmf)m.set(c.home-c.away,(m.get(c.home-c.away)??0)+c.probability);return m;};
for(const [k,v]of mass(forecast))assert(Math.abs(mass(result.forecast).get(k)!-v)<1e-12);
assert.deepEqual(result.forecast.pmf.map(c=>[c.home,c.away]),forecast.pmf.map(c=>[c.home,c.away]));assert(Math.abs(result.forecast.pmf.reduce((s,c)=>s+c.probability,0)-1)<1e-12);
for(const line of [-14,-7,-3.5,0,3.5,7,14]){const before=cfbV1LineProbabilities({forecast,homeSpread:line,totalLine:49}),after=cfbV1LineProbabilities({forecast:result.forecast,homeSpread:line,totalLine:49});for(const k of ["home","away"] as const)assert(Math.abs(before.moneyline[k]-after.moneyline[k])<1e-12);for(const k of ["home","away","push"] as const)assert(Math.abs(before.spread[k]-after.spread[k])<1e-12);}
const p=result.forecast.pmf.reduce((s,c)=>s+(c.home+c.away>49?c.probability:0),0),loss=result.forecast.pmf.reduce((s,c)=>s+(c.home+c.away<49?c.probability:0),0),push=1-p-loss;assert(push>0);assert(Math.abs(p/(p+loss)-result.receipt.targetConditionalOver!)<1e-10);assert(Math.abs((p+.5*push)-result.receipt.targetConditionalOver!)>1e-5);
const priced=buildCfbV1DecisionBundle({providerGameId:forecast.providerGameId,awayTeam:"A",homeTeam:"H",gameStartsAt:kickoff,comparableCurrentBooks:args.books,evaluatedAt:asOf,forecast:{...result.forecast,conditionalTotalReceipt:result.receipt}});for(const d of priced.evaluatedBets)assert.equal(d.calibrationRelease,d.market==="total"?CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE:CFB_V1_CALIBRATION_RELEASE);
const preserve=(overrides:Partial<Parameters<typeof applyCfbConditionalTotal>[0]>,reason?:string)=>{const next=applyCfbConditionalTotal({...args,...overrides});assert.equal(next.forecast,forecast);assert.equal(next.receipt.applied,false);if(reason)assert.equal(next.receipt.disposition,reason);};
assert.equal(applyCfbConditionalTotal({...args,locked:true}).forecast,forecast);
preserve({line:null},"missing_priced_contract");preserve({evaluatedSportsbook:null});preserve({asOf:kickoff},"invalid_pregame_clock");preserve({asOf:"bad"});preserve({independentWeather:{...forecast,providerGameId:"wrong"}},"independent_identity_mismatch");preserve({independentWeather:{...forecast,pmf:forecast.pmf.slice(1)}},"invalid_native_support");
for(const invalid of [
 {...book("circa"),observedAt:"2026-12-20T10:00:01Z"},
 {...book("circa"),observedAt:"2026-12-20T08:59:59Z"},
 {...book("circa"),marketObservedAt:{total:"2026-12-20T08:59:59Z"}},
 {...book("circa"),providerGameId:"other"},
 {...book("circa"),marketReadingEligible:false},
 {...book("circa"),marketSelection:{total:"coherent_paired_alternate" as const}},
 book("circa",49,120,120),book("circa",49,-400,-400),book("kalshi"),book("Execution!"),book("circa",49,0,-110),
])preserve({books:[invalid]},"missing_nonexecuting_reference");
preserve({books:[book("circa"),book("CIRCA",50)]},"missing_nonexecuting_reference");
const duplicate=applyCfbConditionalTotal({...args,books:[book("circa"),book("CIRCA")]});assert(duplicate.receipt.applied);assert.equal(duplicate.receipt.families.length,1);
const atBoundary=applyCfbConditionalTotal({...args,books:[{...book("circa"),observedAt:"2026-12-20T09:00:00Z"}]});assert(atBoundary.receipt.applied);
const directions=new Set<string>();for(const [overPrice,underPrice] of [[-200,170],[170,-200]]){const r=applyCfbConditionalTotal({...args,books:[book("circa",49,overPrice,underPrice)]});assert(r.receipt.applied);directions.add(r.receipt.targetConditionalOver!>.5?"over":"under");}assert.deepEqual([...directions].sort(),["over","under"]);
const reflected={...forecast,awayTeam:"H",homeTeam:"A",pmf:forecast.pmf.map(c=>({home:c.away,away:c.home,probability:c.probability})),...summarizePmf(forecast.pmf.map(c=>({home:c.away,away:c.home,probability:c.probability})))};const reflect=applyCfbConditionalTotal({...args,incumbent:reflected,independentWeather:reflected,rawIndependent:reflected});assert(reflect.receipt.applied);assert(Math.abs(reflect.forecast.expectedTotal-result.forecast.expectedTotal)<1e-10);
const writer=readFileSync(new URL("../lib/services/football/cfbForwardEvidenceWriter.ts",import.meta.url),"utf8");assert(writer.indexOf("const coherentMarketReader")<writer.indexOf("const conditionalTotal = buildCfbConditionalTotalDecision"));assert(writer.includes("comparableCurrentBooks: currentBooks"));assert(writer.includes("conditionalTotalReceipt: finalTotalReceipt"));assert(!writer.includes("forecast: finalWinnerCoordinator.forecast"));
console.log("CFB conditional Total: native contract/push, Margin invariance, retail provenance, target/clock/pair guards, both directions, immutable fallback and final calibration binding passed.");
