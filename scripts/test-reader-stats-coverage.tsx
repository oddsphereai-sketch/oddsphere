import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {loadSiteReaderData} from "../app/dev/reader-design-review/site/siteData";
import {siteReviewSample} from "../app/dev/reader-design-review/site/siteSample";
import {isRecordedFinal} from "../app/dev/reader-design-review/site/statSupplements";
import {storedHistory,readerMatchupStats} from "../app/dev/reader-design-review/contracts";
import {nflPlayerPropsSettlementTeamKey as teamKey} from "../lib/services/football/nflPlayerPropsSettlementIdentity";
import {cfbStatsGames} from "../app/dev/reader-design-review/cfbStats";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const hash=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};};
async function main(){
 Object.assign(process.env,{NODE_ENV:"development"});
 const {StatsPanel}=await import("../app/dev/reader-design-review/ReaderDesignReview");
 assert(["final","STATUS_FINAL","OFF","completed"].every(isRecordedFinal));
 assert(["STATUS_SCHEDULED","live","postponed","canceled"].every(s=>!isRecordedFinal(s)));
 const audit=[];let views=0;
 for(const sport of ["nfl","cfb","nba","cbb","nhl","soccer","ucl","mlb","wnba"]){
  const data=await loadSiteReaderData(sport),before=hash(data.snapshot);
  let histories=0,availability=0,advanced=0,metrics=0,recentCovered=0;const dates:string[]=[];
  for(const g of data.snapshot.games){
   const sample=siteReviewSample(data,g.id),rows=(["away","home"] as const).map(s=>storedHistory(sample,s));
   if(rows.every(r=>r.length))histories++;
   const hasAdvanced=!!(sample.cfbContext && ["away","home"].every(side=>cfbStatsGames(sample,sample.cfbContext!,side as "away"|"home",5).length));
   const nflGames=sample.nflContext?.games.filter(row=>row.gameId!==String(g.external_id)&&Date.parse(row.scheduledStart)<Math.min(Date.parse(sample.asOf),Date.parse(g.gameStartAt??sample.asOf),Date.parse(g.lockedAt??sample.asOf)));
   const hasNfl=!!(nflGames && [g.awayTeam,g.homeTeam].every(team=>nflGames.some(row=>[row.awayTeam,row.homeTeam].some(t=>teamKey(t)===teamKey(team)))));
   if(rows.every(r=>r.length)||hasAdvanced||hasNfl)recentCovered++;
   if(hasNfl)dates.push(...nflGames!.map(r=>r.scheduledStart));
   if(sample.availability)availability++;
   if(sample.cfbContext&&["away","home"].every(side=>cfbStatsGames(sample,sample.cfbContext!,side as "away"|"home",5).length))advanced++;
   if(readerMatchupStats(g,data.reviewSport,"moneyline").length)metrics++;
   const cutoff=Math.min(Date.parse(sample.asOf),Date.parse(g.gameStartAt??sample.asOf),Date.parse(g.lockedAt??sample.asOf));
   for(const side of rows)for(const row of side){assert(Date.parse(row.date!)<cutoff);assert.equal(row.totalRuns,row.runsFor+row.runsAgainst);dates.push(row.date!)}
   for(const marketKey of [...(["moneyline","total","first_inning"] as const),...(g.soccerDoubleChanceMarket?["double_chance" as const]:[])]){
    const html=renderToStaticMarkup(<StatsPanel sample={sample} sport={data.reviewSport} marketKey={marketKey}/>);views++;
    assert(!html.includes(">—<"),`${g.id}: missing optional facts must not reserve placeholder rows`);
    assert(!/Report not attached|No verified report|not attached to this capture|not available for this matchup/.test(html),`${g.id}: no unsupported feature panels`);
    if(["nba","cbb","nhl","soccer","ucl"].includes(sport)){
     assert(rows.every(r=>r.length),`${g.id}: both teams need actual pre-cutoff results`);
     assert(!html.includes("No verified pregame history attached"),`${g.id}: no empty game-log shells`);
     assert(!html.includes("Recent completed-game results are not available"));
    }
   }
   if(data.statsByGame?.[g.id]){
    const supplement=data.statsByGame[g.id];assert.equal(supplement.originalGameSha256,hash(g));
    if(g.lockState==="locked"&&Object.values(supplement.history).some(r=>r.length))assert(sample.historyNotice?.includes("not frozen at lock"),"Separate later lookups cannot impersonate locked evidence");
   }
  }
  assert.equal(hash(data.snapshot),before,"Stats readers cannot change stored scores, probabilities, inputs, prices or grades");
  audit.push({sport,games:data.snapshot.games.length,bothRecentHistories:histories,readersWithRecentResults:recentCovered,nativeMatchupMetrics:metrics,availability,eligibleCfbAdvanced:advanced,latestCompletedGame:dates.sort().at(-1)??null,sourceGeneratedAt:data.sourceGeneratedAt});
 }
 // Exact source rows independently verify every supplemental result, including
 // final status and the original team's home/away orientation.
 for(const sport of ["nba","nhl","soccer","ucl","cfb"]){
  const capture=JSON.parse(readFileSync(dir+`site-${sport}-stats.json`,"utf8"));
  const source=JSON.parse(readFileSync(dir+`site-${sport}-stats-source.json`,"utf8"));
  const data=await loadSiteReaderData(sport);
  for(const g of data.snapshot.games){
   const item=capture.byGame[g.id];
   if(!Object.keys(item.history).length)continue;
   const offset=sport==="soccer"?20_000_000:sport==="ucl"?30_000_000:0;
   const event=source.current.find((s:{external_id:number;game_date:string})=>s.external_id===g.external_id+offset&&Date.parse(s.game_date)===Date.parse(g.gameStartAt!));
   assert(event,"Supplement requires the exact original event and scheduled time");
   for(const side of ["away","home"] as const)for(const row of item.history[g[`${side}Team`]]??[]){
    const teamId=event[`${side}_team_id`];
    assert(source.rows.some((s:{id:number;status:string;game_date:string;home_score:number;away_score:number;home_team_id:number;away_team_id:number})=>s.id!==event.id&&isRecordedFinal(s.status)&&s.game_date===row.date&&((s.home_team_id===teamId&&s.home_score===row.runsFor&&s.away_score===row.runsAgainst)||(s.away_team_id===teamId&&s.away_score===row.runsFor&&s.home_score===row.runsAgainst))),"Original team foreign key, final status, timestamp and exact score orientation required");
   }
  }
 }
 writeFileSync(dir+"stats-coverage-verification.json",JSON.stringify({checkedAt:new Date().toISOString(),views,audit},null,2));
 console.log(`PASS stats coverage: ${views} sport/category views, original DTO immutability, pre-cutoff completed results, separate lock provenance and full populated basketball/hockey/club-soccer histories.`);
 console.log(JSON.stringify(audit));
}
main().catch(e=>{console.error(e);process.exitCode=1});
