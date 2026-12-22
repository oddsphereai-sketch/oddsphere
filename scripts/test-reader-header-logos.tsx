import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import type {Sport} from "../lib/types/domain/Sport";
import {readerTeamLogo} from "../app/lab/components/daily-edge/reader/readerTeamColors";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=module=>{module.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
async function main(){
 const {ReaderHeader}=await import("../app/dev/experience-preview/ActualDailyEdgePreview");
 const cases=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/card-baseline-before-simplify.json","utf8")) as Array<{sport:Sport;game:DailyEdgeGameDto}>;
 const cfb=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/cfb-stored.json","utf8"));
 cases.push({sport:"cfb",game:(cfb.payload.fixture?.snapshot??cfb.payload).games[0]});
 const before=JSON.stringify(cases);
 for(const {sport,game} of cases){
  const props={game,sport,market:game.markets.moneyline,index:0,total:1};
  const original=renderToStaticMarkup(<ReaderHeader {...props}/>);
  assert.equal(renderToStaticMarkup(<ReaderHeader {...props} brandedTeams={false}/>),original);
  const branded=renderToStaticMarkup(<ReaderHeader {...props} brandedTeams/>);
  assert.equal((branded.match(/<img /g)??[]).length,2,`${sport}: both team marks appear at the top`);
  assert(branded.includes(game.awayTeam)&&branded.includes(game.homeTeam));
  if(sport!=="ucl"&&sport!=="cbb")assert(branded.includes("h-7 w-7"),"Reader header marks keep the existing compact size");
 }
 assert.equal(JSON.stringify(cases),before,"Header identity cannot mutate locked projections/grades/evidence");
 const known={awayTeam:"MIA",awayTeamDisplayName:"Miami (OH) RedHawks",awayTeamLogo:null} as DailyEdgeGameDto;
 assert.equal(readerTeamLogo(known,"cbb","away"),"https://a.espncdn.com/i/teamlogos/ncaa/500/193.png");
 assert.equal(readerTeamLogo({...known,awayTeamDisplayName:undefined},"cbb","away"),null,"A colliding abbreviation alone never supplies a guessed college logo");
 console.log(`PASS reader header logos: ${cases.length} sport profiles, both compact team marks, unchanged opt-out markup and original evidence, exact college identity/fallback.`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
