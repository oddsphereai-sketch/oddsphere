import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {orderCbbRefreshWork,CBB_REFRESH_PROGRESS_RELEASE} from "../lib/services/cbb/cbbRefreshProgress";
import {readDailyEdgeAuditResponse} from "../lib/services/dailyEdgeAuditResponse";
import {CbbRefreshStatus} from "../app/lab/components/daily-edge/CbbRefreshStatus";
async function main(){
 const rows=[{game:{id:1,date:"2026-12-05T18:00:00Z"}},{game:{id:2,date:"2026-12-05T20:00:00Z"}},{game:{id:3,date:"2026-12-06T18:00:00Z"}}];
 const prior=new Map([[1,{snapshot:{capturedAt:"2026-12-05T12:00:00Z"}}],[2,{snapshot:{capturedAt:"2026-12-05T10:00:00Z"}}],[3,{snapshot:{capturedAt:"2026-12-04T00:00:00Z"}}]]);
 const before=JSON.stringify({rows,prior:[...prior]});
 assert.deepEqual(orderCbbRefreshWork(rows,"2026-12-05",prior,d=>d.slice(0,10)).map(r=>r.game.id),[3,2,1],"the oldest retained read goes first across all published slates");
 const next=new Map(prior);next.set(2,{snapshot:{capturedAt:"2026-12-05T13:00:00Z"}});
 assert.deepEqual(orderCbbRefreshWork(rows,"2026-12-05",next,d=>d.slice(0,10)).map(r=>r.game.id),[3,1,2],"a refreshed current-day read cannot starve older future reads");
 const equalAge=new Map(rows.map(row=>[row.game.id,{snapshot:{capturedAt:"2026-12-05T12:00:00Z"}}]));
 assert.deepEqual(orderCbbRefreshWork(rows,"2026-12-05",equalAge,d=>d.slice(0,10)).map(r=>r.game.id),[1,2,3],"current slate wins equal-age ties");
 const rolling=Array.from({length:257},(_,i)=>({game:{id:i+1,date:i<113?"2026-12-05T18:00:00Z":"2026-12-06T18:00:00Z"}}));
 const captures=new Map(rolling.map(row=>[row.game.id,{snapshot:{capturedAt:"2026-12-05T02:00:00Z"}}]));
 const visited=new Set<number>();
 for(let cycle=0;cycle<5;cycle++){
  const batch=orderCbbRefreshWork(rolling,"2026-12-05",captures,d=>d.slice(0,10)).slice(0,64);
  for(const row of batch){visited.add(row.game.id);captures.set(row.game.id,{snapshot:{capturedAt:new Date(Date.parse("2026-12-05T13:00:00Z")+cycle*15*60_000).toISOString()}});}
 }
 assert.equal(visited.size,257,"a slate larger than one allocation must not starve any rolling game");
 assert.equal(JSON.stringify({rows,prior:[...prior]}),before);
 assert.equal(renderToStaticMarkup(<CbbRefreshStatus progress={undefined}/>),"");
 const html=renderToStaticMarkup(<CbbRefreshStatus progress={{release:CBB_REFRESH_PROGRESS_RELEASE,evaluated:40,deferred:81,retained:81}}/>);
 assert.match(html,/Board refresh in progress/);assert.match(html,/40 games updated/);assert.match(html,/81 keep their previous published predictions/);
 await assert.rejects(readDailyEdgeAuditResponse(Response.json({sport:"cbb",games:[],slateState:"no_data"},{status:503})),/reader unavailable/);
 assert.deepEqual(await readDailyEdgeAuditResponse(Response.json({sport:"mlb",games:[]})),{sport:"mlb",games:[]},"a legitimate successful offseason empty slate remains healthy");
 console.log("CBB publication progress: fair oldest-first rolling slates, exact input preservation, visible partial state and unavailable-reader health failure passed");
}
void main();
