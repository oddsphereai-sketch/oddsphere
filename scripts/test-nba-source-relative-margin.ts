import assert from "node:assert/strict";
import {fitSourceRelativeMargin,scoreSourceRelativeMargin,sourceRelativeHash,type SourceRelativeMarginRow}from "../lib/research/nba/nbaSourceRelativeMargin";
const train:SourceRelativeMarginRow[]=Array.from({length:80},(_,i)=>({id:i+1,gameId:i+1,release:"nba_professional_unified_2026_11_04_r36_paid_consumer_book_coverage",slate:"2026-11-10",
 startAt:"2026-11-11T00:00:00Z",lockedAt:"2026-11-10T23:00:00Z",asOf:"2026-11-10T22:59:00Z",finalAvailableAt:"2026-11-11T04:00:00Z",
 independentMargin:i/10,publishedTotal:220,publishedMargin:5,actualMargin:2+i/20+(i%2?.1:-.1),sourceMargin:0,refusal:null,homeSpread:-1.5}));
const evaluation:SourceRelativeMarginRow={...train[0],id:500,gameId:500,release:"nba_professional_unified_2026_11_20_r38_event_scoped_split_evidence",slate:"2026-11-20",startAt:"2026-11-21T00:00:00Z",lockedAt:"2026-11-20T23:00:00Z",asOf:"2026-11-20T22:59:00Z",finalAvailableAt:"2026-11-21T04:00:00Z"};
const rows=[...train,evaluation],before=sourceRelativeHash(rows),head=fitSourceRelativeMargin(rows,"a".repeat(64));
assert.equal(head.n,80);assert(Math.abs(head.slope-.5)<.001);assert.equal(head.trainingEnd,train[0].finalAvailableAt);
assert.deepEqual(fitSourceRelativeMargin([...train,{...evaluation,actualMargin:NaN,independentMargin:Infinity}],"a".repeat(64)),head,"target/later numerical facts cannot train the model");
const forecast=scoreSourceRelativeMargin(head,evaluation);assert.equal(forecast.total,evaluation.publishedTotal);assert(forecast.applied&&forecast.predictiveSd!>0);
const shifted=scoreSourceRelativeMargin(head,{...evaluation,sourceMargin:evaluation.sourceMargin!+100,independentMargin:evaluation.independentMargin+100});
assert(Math.abs(shifted.margin-forecast.margin-100)<1e-12,"translation-equivariant source residual");
assert.deepEqual(scoreSourceRelativeMargin(head,{...evaluation,sourceMargin:null,refusal:"missing"}),{total:evaluation.publishedTotal,margin:evaluation.publishedMargin,applied:false,predictiveSd:null});
assert.throws(()=>scoreSourceRelativeMargin({...head,slope:head.slope+1},evaluation));assert.throws(()=>scoreSourceRelativeMargin(head,train[0]));
assert.equal(fitSourceRelativeMargin([{...train[0],finalAvailableAt:"2026-11-25T00:00:00Z"},...train.slice(1),evaluation],"a".repeat(64)).n,79,"late published final cannot train earlier evaluation");
assert.throws(()=>fitSourceRelativeMargin([...train.slice(0,59),evaluation],"a".repeat(64)));
assert.equal(sourceRelativeHash(rows),before);
console.log("PASS C11 exact linear signal, target/later exclusion, final-availability admission, source translation, exact Total, fallback/head guards and immutable inputs");

assert.throws(()=>fitSourceRelativeMargin([...train.map(r=>({...r,startAt:"invalid"})),evaluation],"a".repeat(64)));
assert.throws(()=>scoreSourceRelativeMargin(head,{...evaluation,publishedTotal:1}));
