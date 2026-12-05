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
 assert.deepEqual(orderCbbRefreshWork(rows,"2026-12-05",prior,d=>d.slice(0,10)).map(r=>r.game.id),[2,1,3],"today's oldest unfinished read goes first, not the same first game every cycle");
 const next=new Map(prior);next.set(2,{snapshot:{capturedAt:"2026-12-05T13:00:00Z"}});
 assert.deepEqual(orderCbbRefreshWork(rows,"2026-12-05",next,d=>d.slice(0,10)).map(r=>r.game.id),[1,2,3],"next ordinary run rotates to the remaining old read");
 assert.equal(JSON.stringify({rows,prior:[...prior]}),before);
 assert.equal(renderToStaticMarkup(<CbbRefreshStatus progress={undefined}/>),"");
 const html=renderToStaticMarkup(<CbbRefreshStatus progress={{release:CBB_REFRESH_PROGRESS_RELEASE,evaluated:40,deferred:81,retained:81}}/>);
 assert.match(html,/Board refresh in progress/);assert.match(html,/40 games updated/);assert.match(html,/81 keep their previous published predictions/);
 await assert.rejects(readDailyEdgeAuditResponse(Response.json({sport:"cbb",games:[],slateState:"no_data"},{status:503})),/reader unavailable/);
 assert.deepEqual(await readDailyEdgeAuditResponse(Response.json({sport:"mlb",games:[]})),{sport:"mlb",games:[]},"a legitimate successful offseason empty slate remains healthy");
 console.log("CBB publication progress: fair oldest-first current slate, exact input preservation, visible partial state and unavailable-reader health failure passed");
}
void main();
