import fs from "node:fs";import {gunzipSync,gzipSync}from "node:zlib";import {createHash}from "node:crypto";
import {scoreSourceRelativeTotal,sourceRelativeHash,type SourceRelativeRow,type SourceRelativeHead}from "../../../lib/research/nba/nbaSourceRelativeTotal";
const[input,frozenPath,output]=process.argv.slice(2);if(!output||fs.existsSync(output))throw Error("usage INPUT HEAD NEW_RESULT");
const bytes=fs.readFileSync(input),s=JSON.parse(gunzipSync(bytes).toString()),f=JSON.parse(fs.readFileSync(frozenPath,"utf8")),head=f.head as SourceRelativeHead;
if(head.inputSha256!==createHash("sha256").update(bytes).digest("hex"))throw Error("changed_source_input");
const before=sourceRelativeHash(s),evaluations=(s.rows as SourceRelativeRow[]).filter(r=>r.release.includes("r38_")||r.release.includes("r39_")).map(r=>{
 const c=scoreSourceRelativeTotal(head,r),line=(s.receipts.find((p:{id:number})=>p.id===r.id)?.source?.threshold??null) as number|null;
 return{...r,candidateTotal:c.total,candidateMargin:c.margin,applied:c.applied,predictiveSd:c.predictiveSd,referenceLine:line};
});
type E=typeof evaluations[number];const mean=(a:number[])=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
function metrics(rows:E[]){return{games:rows.length,eligible:rows.filter(r=>r.applied).length,
 maePublished:mean(rows.map(r=>Math.abs(r.publishedTotal-r.actualTotal))),maeCandidate:mean(rows.map(r=>Math.abs(r.candidateTotal-r.actualTotal))),
 maeGain:mean(rows.map(r=>Math.abs(r.publishedTotal-r.actualTotal)-Math.abs(r.candidateTotal-r.actualTotal))),
 biasPublished:mean(rows.map(r=>r.publishedTotal-r.actualTotal)),biasCandidate:mean(rows.map(r=>r.candidateTotal-r.actualTotal)),
 rmsePublished:Math.sqrt(mean(rows.map(r=>(r.publishedTotal-r.actualTotal)**2))!),rmseCandidate:Math.sqrt(mean(rows.map(r=>(r.candidateTotal-r.actualTotal)**2))!),
 marginChanges:rows.filter(r=>r.candidateMargin!==r.publishedMargin).length};}
const dev=evaluations.filter(r=>r.release.includes("r38_")),rep=evaluations.filter(r=>r.release.includes("r39_")),development=metrics(dev),replication=metrics(rep);
const day=(iso:string)=>{const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(iso));const val=(k:string)=>Number(parts.find(p=>p.type===k)!.value);return Date.UTC(val("year"),val("month")-1,val("day"))/86400000;};
const grouped=new Map<number,E[]>();for(const r of dev){const d=day(r.startAt),monday=d-((d+3)%7);grouped.set(monday,[...(grouped.get(monday)??[]),r]);}
const weeks=[...grouped].sort(([a],[b])=>a-b).map(([week,rows])=>({week,...metrics(rows)}));let seed=20261129;const draws:number[]=[];
for(let i=0;i<1000;i++){let sum=0,n=0;for(let j=0;j<weeks.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const w=weeks[Math.floor(seed/4294967296*weeks.length)];sum+=w.maeGain!*w.games;n+=w.games;}draws.push(sum/n);}draws.sort((a,b)=>a-b);const ci=[draws[24],draws[974]];
if(sourceRelativeHash(s)!==before)throw Error("source_mutation");
const developmentGatePassed=development.maeGain!>=.1&&ci[0]>0&&development.marginChanges===0,replicationGatePassed=replication.maeGain!>0&&replication.marginChanges===0;
const report={createdAt:new Date().toISOString(),release:head.release,headHash:head.hash,frozenAt:f.frozenAt,inputSha256:head.inputSha256,
 labels:{development:"opened_R38_original_locks",replication:"opened_R39_original_locks",untouched:false,pointForecastsOnly:true,pricedWagersEvaluated:false},development,replication,
 weekBootstrap:{seed:20261129,draws:1000,independentDevelopmentWeeks:weeks.length,maeGain95CI:ci},developmentGatePassed,replicationGatePassed,
 mayAdvanceToNextValidationStage:developmentGatePassed&&replicationGatePassed,productionPromotionEligible:false,sourceHashBefore:before,sourceHashAfter:sourceRelativeHash(s),
 providerRequests:0,productionWrites:0,evaluations};
fs.writeFileSync(output,gzipSync(JSON.stringify(report)),{flag:"wx",mode:0o600});const summary={...report,evaluations:undefined};fs.writeFileSync(output+".summary.json",JSON.stringify(summary,null,2),{flag:"wx",mode:0o600});console.log(JSON.stringify(summary));
