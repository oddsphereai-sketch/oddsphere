import assert from "node:assert/strict";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {compareStatValues,statDirection} from "../app/lab/components/daily-edge/reader/statComparison";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=module=>{module.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};

for(const [label,own,other] of [
 ["Adjusted offensive efficiency","118.2","114.8"], ["Adjusted defensive efficiency","110.2","112.4"],
 ["Adjusted net rating","-1.2","−3.8"], ["Points allowed per game · recent D1","62.1","71.4"],
 ["Opponent EPA / play","-0.21","0.12"], ["Rushing stuff rate","12.0%","17.1%"],
 ["Turnovers / game","0","1.2"], ["Yards / attempt","8.1","7.2"],
 ["Save percentage","92.1%","89.4%"], ["Goals against average","2.1","2.8"],
 ["Goalie xGSAA / 60","-0.1","-0.6"], ["Avg xG allowed · recent sample","0.8","1.4"],
 ["Starter 1st-inning WHIP",".90","1.20"], ["Starter ERA","3.40","4.10"], ["Lineup OPS",".831",".764"],
 ["Won or drew","3/4","5/10"], ["Clean sheets","2 / 5","1/5"],
]){
 assert.equal(compareStatValues(label,own,other).status,"better",label);
 assert.equal(compareStatValues(label,other,own).status,"worse",label);
}
for(const label of ["Pace · possessions / 48 min","Tempo · possessions per 40 minutes","Rest (days)","Season games","Provider stat sample","Average completed-game total","Above / below / equal 213.5","Both teams scored","Scoreless first innings","Pass attempts · season","Pass yards allowed · season","Passing touchdowns · season","Points from recent form","Unknown provider metric"]){
 assert.equal(statDirection(label),null,label);
 assert.equal(compareStatValues(label,"90","80").status,"neutral",label);
}
for(const [a,b] of [["—","1"],["0",""],["not reported","4"],["20%",".20"],["0/0","1/2"],["3/2","1/2"],["110%","99%"],["-1%","1%"],["NaN","1"],["118.2 points / 100","114.8"],["4–1","3–2"]]) assert.equal(compareStatValues("Effective field goal percentage",a,b).status,"neutral");
assert.equal(compareStatValues("Goals allowed / game","0","0.0").status,"equal");
assert.equal(compareStatValues("Completion","50.0%","50%").status,"equal");
assert.equal(compareStatValues("Won or drew","2/4","5/10").status,"equal");

async function main(){
 const {ComparisonRows}=await import("../app/lab/components/daily-edge/reader/ReaderPanels");
 const game=Object.freeze({awayTeam:"BOS",homeTeam:"NYK"}) as DailyEdgeGameDto;
 const rows=Object.freeze([
  Object.freeze({label:"Adjusted offensive efficiency",away:"118.2",home:"114.8"}),
  Object.freeze({label:"Adjusted defensive efficiency",away:"110.2",home:"112.4"}),
  Object.freeze({label:"Pace · possessions / 48 min",away:"100.3",home:"98.7"}),
  Object.freeze({label:"Season games",away:"20",home:"20"}),
  Object.freeze({label:"Starter ERA",away:"3.4",home:""}),
 ]);
 const before=JSON.stringify({game,rows});
 const html=renderToStaticMarkup(<ComparisonRows game={game} rows={[...rows]}/>);
 assert.equal((html.match(/data-stat-comparison="better"/g)??[]).length,2);
 assert.equal((html.match(/data-stat-comparison="worse"/g)??[]).length,2);
 assert.equal((html.match(/aria-hidden="true">✓/g)??[]).length,2,"The favorable value has a non-color cue");
 assert(html.includes("Lower is better")&&html.includes("Higher is better"));
 assert(html.includes('aria-colspan="2">3.4'),"A one-sided stat cannot acquire a comparison cue");
 assert.equal(JSON.stringify({game,rows}),before,"Values and original payloads are never rewritten by comparison styling");
 console.log("PASS metric comparisons: offensive/defensive direction, negative/zero values, rate denominators, goalie/pitcher efficiency, neutral context, ties, missing/mixed units, accessible cues and immutable values.");
}
main().catch(error=>{console.error(error);process.exitCode=1});
