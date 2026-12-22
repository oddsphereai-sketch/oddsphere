import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {loadSiteReaderData} from "../app/dev/reader-design-review/site/siteData";
import {siteReviewSample} from "../app/dev/reader-design-review/site/siteSample";
import {collegeSeasonStats,type CollegeSeasonCapture} from "../app/dev/reader-design-review/site/collegeSeasonStats";
import {collegeEspnAvailability,collegeOfficialAvailability} from "../app/dev/reader-design-review/site/collegeAvailability";
import {nbaSeasonStats} from "../app/dev/reader-design-review/site/nbaSeasonStats";
import {collegePassingStats,type CollegePassingCapture} from "../app/dev/reader-design-review/site/collegePassingStats";
import {readerMatchupStats,REVIEW_SPORTS} from "../app/dev/reader-design-review/contracts";
import {matchupDisplayValue,splitPercent} from "../app/dev/reader-design-review/statPresentation";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const read=(name:string)=>JSON.parse(readFileSync(dir+name+".json","utf8"));
const hash=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};};

async function main(){
 Object.assign(process.env,{NODE_ENV:"development"});
 const {StatsPanel,ModelPanel}=await import("../app/dev/reader-design-review/ReaderDesignReview");
 assert.equal(splitPercent(14.000000000000002),"14%");
 assert.equal(matchupDisplayValue("Rest (days)","3.0416666666666665"),"3.0");
 assert.equal(matchupDisplayValue("Original optional model field","3.0416666666666665"),"3.0416666666666665");
 const cbb=await loadSiteReaderData("cbb"),source=read("college-cbb-season-stats") as CollegeSeasonCapture;
 const game=cbb.snapshot.games.find(g=>collegeSeasonStats(g,source)?.rows.some(row=>row.away&&row.home))!;
 assert(game,"Actual paid season stats must match a populated original school pair");
 const supplement=collegeSeasonStats(game,source)!;
 assert(supplement.rows.some(row=>row.label==="3-point percentage"&&Number.parseFloat(row.away)>10&&Number.parseFloat(row.away)<70),"College percentages are already percentage units, unlike NBA fractions");
 assert.equal(collegeSeasonStats({...game,lockedAt:source.retrievedAt},source),undefined);
 assert.equal(collegeSeasonStats({...game,lockState:"locked"},source),undefined);
 assert.equal(collegeSeasonStats(game,{...source,season:2025}),undefined);
 assert.equal(collegeSeasonStats(game,{...source,retrievedAt:game.gameStartAt!}),undefined);
 assert.equal(collegeSeasonStats(game,{...source,complete:false}),undefined);
 const noSeasonGames=structuredClone(source);noSeasonGames.rows.forEach(row=>{row.games_played=0;});assert.equal(collegeSeasonStats(game,noSeasonGames),undefined,"A zero-game season does not provide observed averages");
 const duplicate=structuredClone(source);duplicate.rows.push(...structuredClone(source.rows));
 assert.equal(collegeSeasonStats(game,duplicate),undefined,"An ambiguous institution cannot be silently selected");
 const misleading=structuredClone(source);misleading.rows.forEach(row=>{row.team.full_name="Unrelated Panthers";row.team.college="Unrelated College";});
 assert.equal(collegeSeasonStats(game,misleading),undefined,"Abbreviations/mascots are not school identity");
 const nba=await loadSiteReaderData("nba"),nbaSource=read("nba-season-advanced-display"),nbaGame=nba.snapshot.games[0];
 assert.equal(nbaSeasonStats(nbaGame,{...nbaSource,season:2025}),undefined);
 assert.equal(nbaSeasonStats({...nbaGame,lockedAt:nbaSource.fetchedAt},nbaSource),undefined);
 const noNbaGames=structuredClone(nbaSource);noNbaGames.observations.forEach((row:{stats:Record<string,number>})=>{row.stats.gp=0;});assert.equal(nbaSeasonStats(nbaGame,noNbaGames),undefined);
 const negative=structuredClone(nbaSource);negative.observations.forEach((row:{stats:Record<string,number>})=>{row.stats.net_rating=-5.4;row.stats.ts_pct=0;});
 const negativeStats=nbaSeasonStats(nbaGame,negative)!;
 assert(negativeStats.additionalGroups?.some(group=>group.rows.some(row=>row.away==="-5.4")),"Signed observed net ratings remain signed");
 assert(negativeStats.additionalGroups?.some(group=>group.rows.some(row=>row.label==="True shooting percentage"&&row.away==="0.0%")),"Real zero rates remain visible");
 // The live college ESPN response is currently empty or years stale. A fresh
 // envelope timestamp must not turn those old player statuses into current facts.
 const publicFeeds=read("college-public-injury-review");
 for(const sport of ["cfb","cbb"]){const data=await loadSiteReaderData(sport),feed=publicFeeds.captures.find((r:{source:string;sport:string})=>r.source==="ESPN"&&r.sport===sport);for(const g of data.snapshot.games)assert.equal(collegeEspnAvailability(g,{retrievedAt:publicFeeds.retrievedAt,body:feed.body}),null);}
 const valid={retrievedAt:source.retrievedAt,body:{season:{year:2027},injuries:[{displayName:game.awayTeamDisplayName!,injuries:[{status:"Questionable",date:source.retrievedAt,athlete:{displayName:"Synthetic eligibility fixture"}}]}]}};
 assert.equal(collegeEspnAvailability(game,valid)?.teams[0].players[0].status,"Questionable");
 assert.equal(collegeEspnAvailability({...game,lockState:"locked"},valid),null);
 assert.equal(collegeEspnAvailability(game,{...valid,body:{...valid.body,injuries:[]}}),null,"Empty lists never imply verified clearance");
 const stale=structuredClone(valid);stale.body.injuries[0].injuries[0].date="2020-11-21T18:31Z";assert.equal(collegeEspnAvailability(game,stale),null);
 const cfb=await loadSiteReaderData("cfb"),cfbGame=cfb.snapshot.games.find(g=>g.lockState==="open"&&Date.parse(g.gameStartAt!)>Date.parse(source.retrievedAt))!;
 const passingSource=read("college-cfb-player-season-stats") as CollegePassingCapture,passingHash=hash(passingSource);
 const passing=collegePassingStats(cfbGame,passingSource)!;
 assert.equal(passing.teams.length,2,"Both upcoming teams have actual source-resolved passing stats");
 const lead=passing.teams[0].passers[0],leadSource=passingSource.rows.find(row=>row.player.id===lead.playerId)!;
 assert.equal(lead.metrics.find(row=>row.label==="Passing yards · season")?.value,String(leadSource.passing_yards));
 assert.equal(lead.metrics.find(row=>row.label==="Completion")?.value,`${((leadSource.passing_completions as number)/(leadSource.passing_attempts as number)*100).toFixed(1)}%`);
 assert.equal(collegePassingStats({...cfbGame,lockState:"locked"},passingSource),undefined);
 assert.equal(collegePassingStats({...cfbGame,lockedAt:source.retrievedAt},passingSource),undefined);
 assert.equal(collegePassingStats(cfbGame,{...passingSource,retrievedAt:cfbGame.gameStartAt!}),undefined);
 assert.equal(collegePassingStats(cfbGame,{...passingSource,season:2025}),undefined);
 const noTeam=structuredClone(passingSource);noTeam.rows.forEach(row=>{delete (row as Partial<typeof row>).team;});assert.equal(collegePassingStats(cfbGame,noTeam),undefined,"Malformed identity is omitted instead of breaking the reader");
 const transferred=structuredClone(passingSource);transferred.rows.forEach(row=>{row.player.team.id=-1;});assert.equal(collegePassingStats(cfbGame,transferred),undefined,"Current roster team and stat team must agree");
 const duplicated=structuredClone(passingSource);duplicated.rows.push(...structuredClone(passingSource.rows));assert.equal(collegePassingStats(cfbGame,duplicated),undefined);
 const rushing=structuredClone(passingSource);rushing.rows.forEach(row=>{row.rushing_yards_per_game=-1.5;});assert(collegePassingStats(cfbGame,rushing)?.teams[0].passers[0].metrics.some(row=>row.value==="-1.5"),"Negative observed rushing yards remain valid");
 assert.equal(hash(passingSource),passingHash,"Passing leaders cannot mutate the original provider records");
 const report={eventId:String(cfbGame.external_id),awayTeam:cfbGame.awayTeam,homeTeam:cfbGame.homeTeam,source:"Conference",sourceLabel:"Test fixture",sourceUrl:null,reportUpdatedAt:source.retrievedAt,teams:[{abbreviation:cfbGame.awayTeam,teamName:cfbGame.awayTeam,players:[]},{abbreviation:cfbGame.homeTeam,teamName:cfbGame.homeTeam,players:[]}],verifiedClear:true};
 const capture={retrievedAt:source.retrievedAt,result:{reportsByGame:{[report.eventId]:report}}};
 assert.equal(collegeOfficialAvailability(cfbGame,capture),report,"Explicit exact-game clear reports remain distinct from missing reports");
 assert.equal(collegeOfficialAvailability({...cfbGame,lockState:"locked"},capture),null);
 assert.equal(collegeOfficialAvailability(cfbGame,{...capture,result:{reportsByGame:{[report.eventId]:{...report,eventId:"other-event"}}}}),null);

 const audit=[];let views=0;
 for(const sport of REVIEW_SPORTS){
  const data=await loadSiteReaderData(sport),before=hash(data.snapshot);let seasonGames=0,injuries=0,goalies=0,advancedFootball=0,passingGames=0;
  const nativeLabels=new Set<string>(),seasonLabels=new Set<string>();
  for(const g of data.snapshot.games){
   const sample=siteReviewSample(data,g.id);
   if(sample.seasonTeamStats){seasonGames++;for(const row of [...sample.seasonTeamStats.rows,...(sample.seasonTeamStats.additionalGroups??[]).flatMap(group=>group.rows)])seasonLabels.add(row.label);}
   if(sample.nhlReaderContext?.goalies.length)goalies++;
   if(sample.cfbPassingContext?.teams.length)passingGames++;
   if((sample.nhlReaderContext?.availability??sample.availability)?.teams.some(team=>team.players.length))injuries++;
   for(const key of ["moneyline","total","first_inning",...(g.soccerDoubleChanceMarket?["double_chance"]:[])] as const){
    const html=renderToStaticMarkup(<StatsPanel sample={sample} sport={sport} marketKey={key as "moneyline"|"total"|"first_inning"|"double_chance"}/>);views++;
    assert(!html.includes(">—<"),`${g.id}: no missing-value layout gaps`);
    for(const {stat} of readerMatchupStats(g,sport,key as "moneyline"|"total"|"first_inning"|"double_chance")){
     if(sample.nhlReaderContext?.goalies.length&&/^Goalie xGSAA/.test(stat.label))continue;
     nativeLabels.add(stat.label);assert(html.includes(stat.label.replaceAll("&","&amp;")),`${sport}: source metric omitted: ${stat.label}`);
    }
    if(key==="moneyline"&&html.includes("More football stats"))advancedFootball++;
    if(g.lockState==="locked")assert(!sample.seasonTeamStats&&!sample.nhlReaderContext&&!sample.cfbPassingContext,"Current facts cannot replace locked context");
    const model=renderToStaticMarkup(<ModelPanel sample={sample} sport={sport} marketKey={key as "moneyline"|"total"|"first_inning"|"double_chance"}/>);
    assert(model.includes("Model evidence")||model.includes("Model &amp; trust"));
   }
  }
  assert.equal(hash(data.snapshot),before,"Source DTOs and locked predictions stay byte-authoritative");
  audit.push({sport,games:data.snapshot.games.length,seasonGames,nativeLabels:[...nativeLabels],seasonLabels:[...seasonLabels],readersWithInjuries:injuries,readersWithGoalies:goalies,readersWithSeasonPassing:passingGames,readersWithDetailedFootball:advancedFootball,currentPopulatedValidation:data.snapshot.games.length>0});
 }
 writeFileSync(dir+"reader-provider-use-audit.json",JSON.stringify({checkedAt:new Date().toISOString(),views,audit,productionChanged:false},null,2));
 console.log(`PASS ${views} source-to-render sport/category views; exact school identities, percentage units, stale-injury rejection, original locks and provider DTO immutability.`);
 console.log(JSON.stringify(audit.map(({nativeLabels,seasonLabels,...row})=>({...row,nativeMetrics:nativeLabels.length,seasonMetrics:seasonLabels.length}))));
}
main().catch(error=>{console.error(error);process.exitCode=1});
