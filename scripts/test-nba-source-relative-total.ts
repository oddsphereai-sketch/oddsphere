import assert from "node:assert/strict";
import {fitSourceRelativeTotal,scoreSourceRelativeTotal,sourceRelativeHash,type SourceRelativeRow}from "../lib/research/nba/nbaSourceRelativeTotal";
const train:SourceRelativeRow[]=Array.from({length:80},(_,i)=>({id:i+1,gameId:i+1,release:"nba_professional_unified_2026_11_04_r36_paid_consumer_book_coverage",slate:"2026-11-10",
 startAt:"2026-11-11T00:00:00Z",lockedAt:"2026-11-10T23:00:00Z",asOf:"2026-11-10T22:59:00Z",finalAvailableAt:"2026-11-11T04:00:00Z",
 independentTotal:220+i/10,publishedTotal:220+i/10,publishedMargin:5,actualTotal:222+i/20+(i%2?.1:-.1),sourceTotal:220,refusal:null}));
const evaluation:SourceRelativeRow={...train[0],id:500,gameId:500,release:"nba_professional_unified_2026_11_20_r38_event_scoped_split_evidence",slate:"2026-11-20",startAt:"2026-11-21T00:00:00Z",lockedAt:"2026-11-20T23:00:00Z",asOf:"2026-11-20T22:59:00Z",finalAvailableAt:"2026-11-21T04:00:00Z"};
const rows=[...train,evaluation],before=sourceRelativeHash(rows),head=fitSourceRelativeTotal(rows,"a".repeat(64));
assert.equal(head.n,80);assert(Math.abs(head.slope-.5)<.001);assert.equal(head.trainingEnd,train[0].finalAvailableAt);
assert.deepEqual(fitSourceRelativeTotal([...train,{...evaluation,actualTotal:NaN,independentTotal:Infinity}],"a".repeat(64)),head,"target/later numerical facts cannot train the model");
const forecast=scoreSourceRelativeTotal(head,evaluation);assert.equal(forecast.margin,evaluation.publishedMargin);assert(forecast.applied&&forecast.predictiveSd!>0);
const shifted=scoreSourceRelativeTotal(head,{...evaluation,sourceTotal:evaluation.sourceTotal!+100,independentTotal:evaluation.independentTotal+100});
assert(Math.abs(shifted.total-forecast.total-100)<1e-12,"translation-equivariant source residual");
assert.deepEqual(scoreSourceRelativeTotal(head,{...evaluation,sourceTotal:null,refusal:"missing"}),{total:evaluation.publishedTotal,margin:evaluation.publishedMargin,applied:false,predictiveSd:null});
assert.throws(()=>scoreSourceRelativeTotal({...head,slope:head.slope+1},evaluation));assert.throws(()=>scoreSourceRelativeTotal(head,train[0]));
assert.equal(fitSourceRelativeTotal([{...train[0],finalAvailableAt:"2026-11-25T00:00:00Z"},...train.slice(1),evaluation],"a".repeat(64)).n,79,"late published final cannot train earlier evaluation");
assert.throws(()=>fitSourceRelativeTotal([...train.slice(0,59),evaluation],"a".repeat(64)));
assert.equal(sourceRelativeHash(rows),before);
console.log("PASS C9 exact linear signal, target/later exclusion, final-availability admission, source translation, exact Margin, fallback/head guards and immutable inputs");
