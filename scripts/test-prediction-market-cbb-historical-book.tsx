import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import artifact from "../lib/cbb/artifacts/locked-book-history-2026-12-07-r1.json";
import {bindCbbApprovedHistoricalBook,cbbLockedBookHistory,hasApprovedCbbBookHistory} from "../lib/services/cbb/cbbLockedBookHistory";
import {cbbRecoveryPayloadSha256} from "../lib/services/cbb/cbbLockedMarketRecovery";
import type {CbbStoredMemberGame} from "../lib/services/cbb/cbbMemberGameStore";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import {publicMarketDisplayHistory} from "../app/lab/lib/publicMarketDisplayTrail";
import {CbbHistoricalBookChart} from "../app/lab/components/daily-edge/PredictionMarketPanel";

assert.equal(artifact.markets.length,5);assert.equal(hasApprovedCbbBookHistory(10884409,"total"),false);
for(const source of artifact.markets){
 const key=source.market==="spread"?"first_inning":"total";
 const game={sport:"cbb",external_id:source.gameId,gameStartAt:source.startsAt,lockedAt:source.lockedAt,lockState:"locked",awayTeam:source.away,homeTeam:source.home,
  projected:{away:69.8,home:70.8},markets:{[key]:{pick:source.label,line:source.line,currentPriceSportsbook:source.book,currentPriceAmerican:-112,probability:.504,grade:"NO PLAY",oddsTrail:[{american:-112}],lineTrail:[]}}} as unknown as DailyEdgeGameDto;
 const record={snapshot:{gameId:source.gameId,startsAt:source.startsAt,lockedAt:source.lockedAt},memberGame:game} as unknown as CbbStoredMemberGame;
 const a={...structuredClone(source),originalPayloadSha256:cbbRecoveryPayloadSha256(record)},before=JSON.stringify(record);
 const read=(approval=a,r=record,g=game)=>bindCbbApprovedHistoricalBook(approval,r,g,a.market,a.side,a.line);
 const context=read();assert.ok(context);assert.ok(context.book.marketHistory!.length>=50);assert.ok(context.book.points.length>=1);
 assert.equal(context.book.points.length,source.receipts.filter(r=>r.line===source.line).length,"different thresholds never become current-line price observations");
 assert.equal(context.book.opening,undefined);assert.ok(context.book.points.every(p=>p[0]<=context.through));assert.equal(context.retrievedAfterLock,true);
 assert.equal(JSON.stringify(record),before,"reader never edits original locked record, decisions or evidence");
 assert.equal(cbbLockedBookHistory(record,game,a.market,a.side,a.line),null,"runtime registry refuses synthetic original hash");
 assert.equal(read(a,{...record,memberGame:{...game,projected:{home:99,away:1}}}),null,"every original payload field is pinned");
 assert.equal(read(a,record,{...game,awayTeam:"OTHER"}),null);assert.equal(read(a,record,{...game,lockState:"open"} as DailyEdgeGameDto),null);
 for(const field of ["provider_event_id","canonical_event_id","market_type","selection_key","sportsbook","raw_payload_hash"] as const){const bad=structuredClone(a);bad.receipts[0][field]="wrong";assert.equal(read(bad),null,field);}
 for(const field of ["provider_timestamp","fetched_at","inserted_at"] as const){const bad=structuredClone(a);bad.receipts[0][field]="2026-12-07T23:00:01Z";assert.equal(read(bad),null,field+" after lock refused");}
 const conflict=structuredClone(a);conflict.receipts.push({...conflict.receipts[0],american_price:-140});assert.equal(read(conflict),null);
 const originalBook={sportsbook:a.book,line:a.line,points:[[Date.parse(a.cutoff),.5,-100] as [number,number,number]],locked:true};
 assert.strictEqual(publicMarketDisplayHistory(originalBook,context.book),originalBook,"separate historical source cannot replace original locked chart");
 const html=renderToStaticMarkup(<CbbHistoricalBookChart context={context} variant="desktop"/>);assert.ok(html.includes('data-cbb-historical-book='));assert.ok(html.includes('recovered after lock'));assert.ok(html.includes('data-sportsbook-line='));assert.ok(html.includes('data-book-line-history='));
}
console.log("PASS five approved historical charts: exact source/identity/clocks/hash, no invented opener, same-line price curve, point-change history, immutable original payload and literal locked-reader precedence");
