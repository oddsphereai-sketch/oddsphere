import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import type {DailyEdgeGameDto,DailyEdgeResponse,MarketEdgeDto,OddsTrailStopDto} from "@/app/lab/lib/labTypes";
import {formatKeyStats} from "@/lib/services/keyStatsFormatter";
import type {ReviewDataset,ReviewSample} from "../contracts";
import type {SiteReaderData} from "./siteData";
import {isRecordedFinal} from "./statSupplements";

export type OriginalArchiveRecord={id:number;game_id:number;market:string;pick:string|null;side:string|null;line_value:number|null;odds_american:number|null;model_probability:number|null;market_probability:number|null;edge:number|null;play_grade:string|null;no_bet:boolean|null;no_bet_reason:string|null;confidence:number|null;locked_at:string;snapshot_json:Record<string,unknown>};
type GameRow={id:number;external_id:number;game_date:string;slate_date:string;season:number;season_type:string;status:string;away_team_id:number;home_team_id:number;away_pitcher_id:number|null;home_pitcher_id:number|null;away_score:number|null;home_score:number|null;first_inning_runs:number|null;inning_scores:{away:number[];home:number[]}|null};
type TeamRow={id:number;abbreviation:string;name:string;logo_url:string|null};
type HistoryCapture={retrievedAt:string;rows:GameRow[]};
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const num=(v:unknown):number|null=>typeof v==="number"&&Number.isFinite(v)?v:null;
const str=(v:unknown):string|null=>typeof v==="string"&&v.trim()?v:null;
const hash=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const marketKeys=["moneyline","total","first_inning"] as const;
export function archiveHistory(g:GameRow,cutoff:string,capture:HistoryCapture,teams:TeamRow[]):ReviewSample["history"]{
 const result:ReviewSample["history"]={};
 for(const side of ["away","home"] as const){const teamId=g[`${side}_team_id`],team=teams.find(t=>t.id===teamId);if(!team)throw Error("Original archive team identity missing");
 result[team.abbreviation]=capture.rows.filter(r=>r.id!==g.id&&r.external_id!==g.external_id&&r.season===g.season&&isRecordedFinal(r.status)&&Number.isFinite(Date.parse(r.game_date))&&Date.parse(r.game_date)<Math.min(Date.parse(cutoff),Date.parse(g.game_date))&&(r.away_team_id===teamId||r.home_team_id===teamId)&&num(r.away_score)!==null&&num(r.home_score)!==null).sort((a,b)=>Date.parse(b.game_date)-Date.parse(a.game_date)).slice(0,10).map(r=>{const home=r.home_team_id===teamId,pf=(home?r.home_score:r.away_score)!,pa=(home?r.away_score:r.home_score)!;return {date:r.game_date,opponent:teams.find(t=>t.id===(home?r.away_team_id:r.home_team_id))?.abbreviation??"Recorded opponent",runsFor:pf,runsAgainst:pa,totalRuns:pf+pa,firstInningRuns:num(r.first_inning_runs),won:pf>pa};});}
 return result;
}
/** Literal stored member labels take precedence. CSS keys are neutral for
 * legacy labels; no old market_aligned grade is promoted into a modern Lean. */
function originalVerdict(row:OriginalArchiveRecord):MarketEdgeDto["verdict"]{
 const member=obj(row.snapshot_json.member_facing_at_lock),raw=str(member.grade)??row.play_grade;
 const key=raw==="best_angle"?"best_angle":raw==="lean"?"lean":raw==="caution"?"caution":raw==="no_play"||raw==="no_bet"||raw==="held"?"no_play":"watchlist";
 return {key,label:raw?raw.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase()):"Grade not stored"};
}
function literalMlbMarket(row:OriginalArchiveRecord,away:string,home:string,externalId:number):MarketEdgeDto{
 const s=row.snapshot_json,member=obj(s.member_facing_at_lock),fi=obj(s.fi_v2_audit),rawPick=str(member.pick)??row.pick;
 const pick=rawPick==="away"?away:rawPick==="home"?home:rawPick==="over"?"Over":rawPick==="under"?"Under":rawPick;
 const price=Object.hasOwn(member,"odds_american")?num(member.odds_american):row.odds_american;
 const line=Object.hasOwn(member,"line_value")?num(member.line_value):row.line_value;
 const label=(side:string)=>side==="away"?away:side==="home"?home:side==="over"?"Over":"Under";
 const type=row.market==="first_inning"?"first_inning_total":row.market;
 const quotes=(Array.isArray(s.lines_at_lock)?s.lines_at_lock:[]).map(obj).filter(q=>q.market_type===type&&num(q.odds_american)!==null&&str(q.fetched_at)&&Date.parse(String(q.fetched_at))<=Date.parse(row.locked_at)&&str(q.sportsbook));
 const books=[...new Set(quotes.map(q=>String(q.sportsbook)))].sort();
 const book=row.market==="first_inning"?str(fi.market_evaluation_sportsbook):books.find(book=>["moneyline","total"].includes(row.market)&&quotes.filter(q=>q.sportsbook===book).some(q=>q.side===row.side)&&quotes.filter(q=>q.sportsbook===book).some(q=>q.side!==row.side));
 const stops=(side:string):OddsTrailStopDto[]=>quotes.filter(q=>q.sportsbook===book&&q.side===side).map(q=>({american:Number(q.odds_american),line:num(q.line_value),observedAt:String(q.fetched_at),sportsbook:String(q.sportsbook),source:"locked_snapshot",label:"locked"}));
 const side=row.side??"",other=side==="away"?"home":side==="home"?"away":side==="over"?"under":"over";
 const market:MarketEdgeDto={pick,confidence:(num(member.confidence)??row.confidence)===null?null:(num(member.confidence)??row.confidence)!/100,grade:null,signalType:null,marketSignal:null,sharpStatus:"mixed",held:member.held===true||s.held===true,verdict:originalVerdict(row),guidedGuide:row.no_bet_reason??"Original locked market record.",guidedWatchOut:"Original stored selection, confidence and price; no current model reevaluation.",whyLine:row.no_bet_reason??"Original locked market record.",riskLine:"Original stored record; historical results remain separate.",modelProb:row.model_probability,marketFairProb:row.market_probability,pinnacleEvPct:null,moneyPct:null,betsPct:null,publicSplits:[],priceAmerican:price,gradePriceAmerican:price,currentPriceAmerican:null,currentPriceSportsbook:null,lineOpenAmerican:null,modelTotal:null,marketTotal:row.market==="total"?line:null,line,keyStats:formatKeyStats(obj(s.auto_factors),row.market as typeof marketKeys[number]),modelTrustPct:null,marketImpliedPct:null,modelMarketGapPct:null,marketSource:"Original locked prediction record",marketDataQuality:"unavailable",reviewFlags:[],reviewActionSummary:"keep",oddsTrail:stops(side),opposingOddsTrail:{side:other,label:label(other),stops:stops(other)}};
 const frozen=(Array.isArray(s.source_aware_split_rows_at_lock)?s.source_aware_split_rows_at_lock:[]).map(obj).filter(split=>split.market_type===row.market&&String(split.canonical_event_id)===String(externalId)&&split.source_book==="consensus"&&split.source_type==="multi_book_consensus"&&str(split.fetched_at)&&Date.parse(String(split.fetched_at))<=Date.parse(row.locked_at));
 const percent=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1?v*100:null;
 market.publicSplits=frozen.flatMap(split=>{const side=str(split.selection_key)?.split(":").at(-1);return side&&["away","home","over","under"].includes(side)?[{side:side as "away"|"home"|"over"|"under",label:label(side),moneyPct:percent(split.money_pct),betsPct:percent(split.bets_pct),observedAt:String(split.fetched_at)}]:[];});
 if(row.market==="first_inning")market.fiMarketBoard={line:row.line_value,nrfiAmerican:num(fi.market_nrfi_odds_american),yrfiAmerican:num(fi.market_yrfi_odds_american),source:book??null};
 return market;
}

export async function loadOffseasonSiteData(sport:"mlb"|"wnba",base:SiteReaderData,dataset:ReviewDataset,requestedDate?:string):Promise<SiteReaderData>{
 if(process.env.NODE_ENV!=="development")throw Error("Offseason reader review is development-only");
 const load=async(name:string)=>JSON.parse(await readFile(join(process.cwd(),"ops-local/learning-lab/reader-design-review-20261220",name+".json"),"utf8"));
 const [records,gameRows,teams,history]=await Promise.all([load(`offseason-${sport}-records`),load(`offseason-${sport}-games`),load(`offseason-${sport}-teams`),load(`offseason-${sport}-history-source`)]) as [OriginalArchiveRecord[],GameRow[],TeamRow[],HistoryCapture];
 const sourceBefore=hash({records,gameRows,teams,history});
 const dates=sport==="mlb"?[...new Set(gameRows.map(g=>g.slate_date))].sort():["2026-10-31"],date=dates.includes(requestedDate??"")?requestedDate!:dates[0];
 let snapshot:DailyEdgeResponse,samples:ReviewSample[];
 if(sport==="wnba"){
  const native=await load("wnba-native-archive");snapshot=native.payload;
  samples=snapshot.games.map(game=>{
   const stored=gameRows.find(row=>row.external_id===game.external_id);if(!stored)throw Error("Original WNBA archive game missing");
   const rows=records.filter(row=>row.game_id===stored.id);if(rows.length!==3)throw Error("Original WNBA markets incomplete");
   for(const row of rows){const key=row.market==="spread"?"first_inning":row.market as typeof marketKeys[number],tuple=obj(row.snapshot_json.decision_tuple),score=obj(row.snapshot_json.projected_score),m=game.markets[key];if(tuple.model_probability!==m.modelProb||tuple.evaluated_price_american!==m.gradePriceAmerican||tuple.bet_grade!==m.verdict.label||tuple.line!==m.line||row.locked_at!==game.lockedAt||score.away!==game.projected.away||score.home!==game.projected.home)throw Error("WNBA original lock differs from native archive");}
   return {...dataset.sports.find(s=>s.sport==="wnba")!.samples.find(s=>s.game.id===game.id)!,id:game.id,label:"Stored completed WNBA game",game,asOf:native.retrievedAt,sourceKey:"Original WNBA archived reader and locked records",sourceGeneratedAt:game.lockedAt!,payloadSha256:hash(game),availability:null,archivedFinalScore:num(stored.away_score)!==null&&num(stored.home_score)!==null?{away:stored.away_score!,home:stored.home_score!}:undefined,history:archiveHistory(stored,game.lockedAt!,history,teams),historyNotice:`Historical results lookup from stored finals · retrieved ${history.retrievedAt.slice(0,10)}. Excludes this game and all results after the original lock. Original forecast is unchanged.`,originalRecords:rows};
  });
 }else{
  const pitchers=await load("offseason-mlb-pitchers");
  samples=gameRows.filter(stored=>stored.slate_date===date).map(stored=>{
   const rows=records.filter(row=>row.game_id===stored.id),away=teams.find(t=>t.id===stored.away_team_id),home=teams.find(t=>t.id===stored.home_team_id);if(!away||!home||rows.length!==3)throw Error("Original MLB archive identity/markets incomplete");
   const ml=rows.find(row=>row.market==="moneyline")!,score=obj(ml.snapshot_json.predicted_scores_at_lock);if(num(score.away)===null||num(score.home)===null)throw Error("Original MLB score missing; do not reconstruct");
   const markets=Object.fromEntries(marketKeys.map(key=>{const row=rows.find(row=>row.market===key);if(!row)throw Error("Original MLB market missing");return [key,literalMlbMarket(row,away.abbreviation,home.abbreviation,stored.external_id)];})) as DailyEdgeGameDto["markets"];
   const game:DailyEdgeGameDto={id:`mlb-${stored.external_id}`,sport:"mlb",external_id:stored.external_id,awayTeam:away.abbreviation,homeTeam:home.abbreviation,awayTeamDisplayName:away.name,homeTeamDisplayName:home.name,awayTeamLogo:away.logo_url,homeTeamLogo:home.logo_url,gameTime:new Date(stored.game_date).toLocaleTimeString("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit"}),gameStartAt:stored.game_date,gameStartMinutes:0,scheduledLockAt:ml.locked_at,lockState:"locked",lockedAt:ml.locked_at,generatedAt:ml.locked_at,updatedAt:ml.locked_at,holdReason:null,awayStarter:null,homeStarter:null,markets,predictions:{ml:markets.moneyline,total:markets.total,nrfi:markets.first_inning},projected:{away:Number(score.away),home:Number(score.home)},decisionLine:"Original locked record",sharpSignals:[],status:{lineupConfirmed:ml.snapshot_json.lineup_confirmed===true,linesLocked:true,sharpSignalPending:false,marketDataLimited:true},result:null,breakdown:{verdict:markets.moneyline.verdict,sharpRead:{key:"no_data",sentence:"Original locked market evidence."},modelBreakdown:null}};
   const profiles=(["away","home"] as const).flatMap(side=>{const id=stored[`${side}_pitcher_id`],teamId=stored[`${side}_team_id`],person=pitchers.rows.find((p:{id:number})=>p.id===id);if(!id||!person)return [];const appearances=history.rows.filter(r=>r.id!==stored.id&&r.season===stored.season&&isRecordedFinal(r.status)&&Date.parse(r.game_date)<Date.parse(ml.locked_at)&&((r.home_pitcher_id===id&&r.home_team_id===teamId)||(r.away_pitcher_id===id&&r.away_team_id===teamId))).sort((a,b)=>Date.parse(b.game_date)-Date.parse(a.game_date));return [{team:game[`${side}Team`],name:person.full_name,playerId:id,games:appearances.map(r=>{const home=r.home_team_id===teamId;return {date:r.game_date,opponent:teams.find(t=>t.id===(home?r.away_team_id:r.home_team_id))?.abbreviation??"Recorded opponent",runsAllowed:num((home?r.inning_scores?.away:r.inning_scores?.home)?.[0])};})}];});
   return {id:game.id,label:"Stored completed MLB game",game,asOf:history.retrievedAt,sourceKey:"Original MLB locked prediction records",sourceGeneratedAt:ml.locked_at,payloadSha256:hash(rows),history:archiveHistory(stored,ml.locked_at,history,teams),availability:null,originalRecords:rows,archiveMlbRecords:Object.fromEntries(rows.map(row=>[row.market,row])) as ReviewSample["archiveMlbRecords"],archivePitchers:profiles,archivedFinalScore:num(stored.away_score)!==null&&num(stored.home_score)!==null?{away:stored.away_score!,home:stored.home_score!}:undefined,historyNotice:`Historical game-log lookup · retrieved ${history.retrievedAt.slice(0,10)}. Previous finals only; original locked inputs and each market's exact forecast remain unchanged.`};
  });
  snapshot={as_of:history.retrievedAt,sport,date,requested_date:date,fallback_used:false,slateState:"today_published",slate_status:"published",last_slate_update_at:records.map(r=>r.locked_at).sort().at(-1)!,games:samples.map(s=>s.game)};
 }
 if(hash({records,gameRows,teams,history})!==sourceBefore)throw Error("Original offseason source mutated");
 return {...base,snapshot,samples,history:Object.assign({},...samples.map(s=>s.history)),originalHistory:undefined,originalAvailability:undefined,statsByGame:undefined,chartsByGame:{},archive:{label:`Stored ${sport.toUpperCase()} game · ${date}`,sourceSha256:sourceBefore,providerRequests:0,dates,date},sourceKey:`offseason-original-${sport}`,sourceGeneratedAt:samples[0].sourceGeneratedAt,payloadSha256:hash(snapshot)};
}
