import {MARKETING_PREVIEW_BY_SPORT} from "@/app/lab/components/daily-edge/DailyEdgeShell";
import type {ReviewSample,ReviewHistoryPoint,ReviewMarketKey} from "./contracts";
import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";

type Rows=Array<[string,string,string]>;
export type DemoSport=keyof typeof MARKETING_PREVIEW_BY_SPORT|"cbb";
/** Authored public examples only. No member snapshots, providers or credentials. */
const basketball:Rows=[["Offensive rating","118.2","114.8"],["Defensive rating","110.2","112.4"],["Net rating","8.0","2.4"],["Pace · possessions / 48 minutes","100.3","98.7"],["Effective field goal percentage","56.1%","53.8%"],["Turnover percentage","12.4%","14.2%"]];
const football:Rows=[["Yards / play","6.2","5.8"],["Points / game","27.4","24.1"],["Points allowed / game","20.1","22.4"],["Third-down conversion","44.0%","40.0%"],["Turnovers / game","1.0","1.4"],["Takeaways / game","1.6","1.2"]];
const rows:Record<DemoSport,Rows>={
 nfl:football,cfb:football,
 nba:basketball,
 cbb:[["Adjusted offensive efficiency","116.4","110.8"],["Adjusted defensive efficiency","96.2","99.4"],["Tempo · possessions per 40 minutes","68.1","70.3"],["Effective field goal percentage","55.2%","52.1%"],["Turnover percentage","14.2%","17.1%"],["Offensive rebound percentage","32.8%","29.1%"]],
 wnba:[["Offensive rating","109.4","105.1"],["Defensive rating","101.2","106.7"],["Pace · possessions / 40 minutes","80.1","78.6"],["Effective field goal percentage","53.2%","50.4%"],["Turnover percentage","13.2%","15.1%"],["Assists / game","22.1","19.4"]],
 nhl:[["Goals scored / game","3.2","2.8"],["Goals allowed / game","2.6","3.1"],["Shots for / game","31.2","28.1"],["Shots against / game","27.4","30.2"],["Power-play conversion","22.0%","18.0%"],["Penalty-kill success","83.1%","79.2%"]],
 mlb:[["Starter ERA","3.40","4.10"],["Starter WHIP","1.18","1.32"],["Bullpen ERA","3.65","4.02"],["Lineup OPS",".781",".742"],["Runs scored / game","4.8","4.3"],["Starter innings / start","6.1","5.4"]],
 soccer:[["Expected goals / match","1.8","1.2"],["Expected goals conceded / match","1.1","1.5"],["Shots / match","14.2","11.6"],["Avg big chances","2.8","1.9"],["Clean sheets","4/10","2/10"],["Won or drew","8/10","6/10"]],
};
const extra:Record<DemoSport,Array<{title:string;rows:Rows}>>={
 nfl:[{title:"Quarterback matchup · fictional players",rows:[["Quarterback","Jordan Ellis","Cameron Reed"],["Pass yards / game","278.4","251.2"],["Completion percentage","68.4%","64.8%"],["Yards / attempt","7.9","7.1"]]},{title:"Defensive matchup",rows:[["Yards / play allowed","5.1","5.7"],["Rush yards allowed / game","96.2","118.4"],["Net pass yards allowed / game","202.1","228.6"],["Third-down rate allowed","35.2%","41.1%"]]}],
 cfb:[{title:"Quarterback matchup · fictional players",rows:[["Quarterback","Alex Morgan","Casey Bennett"],["Pass yards / game","298.3","261.7"],["Completion percentage","69.2%","64.1%"],["Yards / attempt","8.7","7.6"]]},{title:"Defense & possession",rows:[["Yards / play allowed","4.9","5.6"],["Rush yards allowed / game","112.4","137.1"],["Third-down rate allowed","33.4%","39.2%"]]}],
 nba:[{title:"Shooting & rebounding",rows:[["3-point percentage","38.2%","35.4%"],["Free throw percentage","82.1%","77.9%"],["Offensive rebound percentage","31.2%","28.1%"],["Defensive rebound percentage","74.2%","71.8%"]]},{title:"Possession detail",rows:[["Assists / game","27.4","24.2"],["Steals / game","8.2","7.1"],["Blocks / game","5.8","4.2"],["Season games","28","29"]]}],
 cbb:[{title:"Shooting & possession",rows:[["3-point percentage","37.1%","33.8%"],["Free throw percentage","78.4%","72.6%"],["Defensive rebound percentage","73.1%","70.4%"],["Assists / turnover","1.6","1.2"]]}],
 wnba:[{title:"Shooting & rebounding",rows:[["3-point percentage","37.4%","33.2%"],["Free throw percentage","83.0%","78.2%"],["Offensive rebounds / game","10.1","8.6"],["Turnovers / game","12.3","14.7"]]}],
 nhl:[{title:"Goalie matchup · fictional players",rows:[["Projected goalie","Rowan Parker","Drew Carter"],["Save percentage","92.1%","90.4%"],["Goals against average","2.31","2.88"],["Goals saved above expected / 60","0.41","-0.12"]]},{title:"Chance quality",rows:[["Expected goal share (xG%)","54.2%","48.9%"],["xG for / 60","3.21","2.64"],["xG against / 60","2.42","2.96"]]}],
 mlb:[{title:"Starting pitchers · fictional players",rows:[["Starter","Alex Mercer","Taylor Brooks"],["Starter ERA","3.40","4.10"],["Starter WHIP","1.18","1.32"],["Starter innings / start","6.1","5.4"]]},{title:"Offense & bullpen",rows:[["Lineup OPS",".781",".742"],["Top-of-order OPS",".831",".764"],["Bullpen ERA","3.65","4.02"]]}],
 soccer:[{title:"Attack & defensive form",rows:[["Team scored","9/10","7/10"],["Clean sheets","4/10","2/10"],["Recent xG created","1.9","1.3"],["Recent xG allowed","0.9","1.4"]]}],
};
export function marketingDemoPreview(sport:DemoSport){
 const base=structuredClone(MARKETING_PREVIEW_BY_SPORT[sport==="cbb"?"nba":sport]);
 if(sport==="cbb"){
  base.snapshot.sport="cbb";
  base.snapshot.games=base.snapshot.games.slice(0,1).map(g=>{
   const game:DailyEdgeGameDto={...g,id:"marketing-cbb-example",sport:"cbb",gameStartAt:`${base.snapshot.date}T23:00:00.000Z`,gameTime:"7:00 PM",awayTeam:"DUKE",homeTeam:"UNC",awayTeamDisplayName:"Duke Blue Devils",homeTeamDisplayName:"North Carolina Tar Heels",awayTeamLogo:"https://a.espncdn.com/i/teamlogos/ncaa/500/150.png",homeTeamLogo:"https://a.espncdn.com/i/teamlogos/ncaa/500/153.png",awayTeamPrimaryColor:"#003087",homeTeamPrimaryColor:"#7BAFD4",projected:{away:78.4,home:73.1}};
   game.markets.moneyline={...g.markets.moneyline,pick:"DUKE",keyStats:[]};
   game.markets.total={...g.markets.total,pick:"Over",line:148.5,modelTotal:151.5,marketTotal:148.5,keyStats:[]};
   game.markets.first_inning={...g.markets.first_inning,pick:"DUKE -3.5",line:-3.5,keyStats:[]};
   for(const [key,market] of Object.entries(game.markets)){
    const total=key==="total",line=total?148.5:key==="first_inning"?-3.5:null;
    market.oddsTrail=market.oddsTrail?.map(stop=>({...stop,line}));market.lineTrail=market.lineTrail?.map(stop=>({...stop,line}));
    if(market.opposingOddsTrail)market.opposingOddsTrail={...market.opposingOddsTrail,label:total?"Under 148.5":key==="first_inning"?"UNC +3.5":"UNC",stops:market.opposingOddsTrail.stops.map(stop=>({...stop,line:total?line:line===null?null:-line}))};
    market.whyLine="Fictional example: compare the model forecast with the evaluated price and market context.";
    market.guidedGuide=market.whyLine;market.displayReason=market.whyLine;
    delete market.recommendationDecision;
    for(const row of market.publicSplits)row.label=total?(row.side==="over"?"Over":"Under"):row.side==="away"?"DUKE":"UNC";
   }
   return game;
  });
 }
 // Illustrative source cards use authored figures; nothing here reads a member feed.
 for(const game of base.snapshot.games){
  if(sport==="mlb"){
   if(game.awayStarter)game.awayStarter={...game.awayStarter,name:"Alex Mercer"};
   if(game.homeStarter)game.homeStarter={...game.homeStarter,name:"Taylor Brooks"};
  }
  for(const market of Object.values(game.markets)){
   const supplied=market.sportsbookSplits??market.recommendationDecision?.sharpBookSplits;
   if(!supplied&&market.publicSplits.length)market.sportsbookSplits={label:"Sharp Book Splits",rows:market.publicSplits.map((row,i)=>({...row,moneyPct:market.publicSplits.length===2?(i?28:72):[58,18,24][i],betsPct:market.publicSplits.length===2?(i?57:43):[40,25,35][i]})),signal:null,lastUpdated:base.snapshot.as_of};
  }
 }
 return {...base,disclosure:"Fictional product example. Availability varies by sport and source."};
}
export const MARKETING_DEMO_SPORTS:DemoSport[]=["nfl","cfb","nba","cbb","nhl","mlb","soccer","wnba"];
export function marketingDemoSample(game:DailyEdgeGameDto,sport:DemoSport,asOf:string,marketKey:ReviewMarketKey):ReviewSample{
 const histories:ReviewSample["history"]={};
 for(const [side,index] of [["away",0],["home",1]] as const){
  const projected=game.projected[side],opponent=game.projected[side==="away"?"home":"away"];
  histories[game[`${side}Team`]]=Array.from({length:10},(_,i):ReviewHistoryPoint=>{
   const small=sport==="soccer"||sport==="nhl"||sport==="mlb",delta=small?1:6;
   const runsFor=Math.max(0,Math.round(projected+(i%3-1)*delta-index)),opponentScore=Math.max(0,Math.round(opponent+((i+1)%4-2)*delta));
   // Completed examples in these sports include their final tie-break resolution.
   const runsAgainst=opponentScore+(sport!=="soccer"&&sport!=="nfl"&&opponentScore===runsFor?1:0);
   return {date:new Date(Date.parse(asOf)-(i+2)*86400000).toISOString(),opponent:`Example ${String.fromCharCode(65+i)}`,runsFor,runsAgainst,totalRuns:runsFor+runsAgainst,firstInningRuns:i%3===0?0:1,won:runsFor>runsAgainst};
  });
 }
 const opening:Rows=[["Starter first-inning ERA","1.90","2.40"],["Starter first-inning WHIP","0.90","1.10"],["Scoreless first innings","7/10","6/10"],["Top-of-order OPS",".831",".764"]];
 const displayGame=sport==="cbb"?{...game,cbbTeamHistory:{release:"illustrative-only",sourceUpdatedAt:asOf,awayTeamId:150,homeTeamId:153,away:histories[game.awayTeam].map(h=>({...h,date:h.date!,firstInningRuns:null})),home:histories[game.homeTeam].map(h=>({...h,date:h.date!,firstInningRuns:null}))}}:game;
 return {id:game.id,label:"Fictional product demo",game:displayGame,asOf,sourceKey:"Authored public example",sourceGeneratedAt:asOf,payloadSha256:"",history:histories,illustrative:true,historyNotice:"Fictional matchup and sample history. Member games and forecasts require sign-in.",availability:{eventId:game.id,awayTeam:game.awayTeam,homeTeam:game.homeTeam,source:"Illustrative",sourceLabel:"Illustrative player availability · fictional players",sourceUrl:null,reportUpdatedAt:asOf,teams:(["away","home"] as const).map((side,i)=>({abbreviation:game[`${side}Team`],teamName:game[`${side}Team`],players:[{name:i?"Morgan Avery":"Jamie Collins",status:i?"out":"questionable",detail:i?"Ankle · fictional example":"Knee · fictional example",position:null,reportedAt:asOf}]}))},seasonTeamStats:{source:"Illustrative demo data · not actual team statistics",retrievedAt:asOf,season:2026,seasonLabel:"Example matchup metrics",rows:(sport==="mlb"&&marketKey==="first_inning"?opening:rows[sport]).map(([label,away,home])=>({label,away,home})),additionalGroups:(sport==="mlb"&&marketKey==="first_inning"?[{title:"Opening-frame pitching & hitters",rows:opening}]:extra[sport]).map(group=>({title:group.title,rows:group.rows.map(([label,away,home])=>({label,away,home}))}))}};
}
