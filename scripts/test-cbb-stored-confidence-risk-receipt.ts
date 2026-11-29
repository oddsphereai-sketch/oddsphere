import assert from "node:assert/strict";
import {sameCbbStoredConfidenceRisk} from "../lib/cbb/storedConfidenceRiskReceipt";
const cases = [
  {stored: 0.0031794682986186337, recomputed: 0.0031794682986186224},
  {stored: 1.8206762578408853e-88, recomputed: 1.8206762578408856e-88},
];
for (const c of cases) {
  const original = {expectedDownside:c.stored, assessedNetWinProbability:.11, supported:true, basis:"original"}, before=JSON.stringify(original);
  const current = {...original, expectedDownside:c.recomputed};
  assert.equal(sameCbbStoredConfidenceRisk(current,original),false,"new writer remains strict");
  assert.equal(sameCbbStoredConfidenceRisk(current,original,true),true,"source-verified old libm round trip");
  assert.equal(JSON.stringify(original),before,"never substitute recomputed fields");
  assert.equal(sameCbbStoredConfidenceRisk({...current,expectedDownside:c.stored*(1+1024*Number.EPSILON)},original,true),false);
  assert.equal(sameCbbStoredConfidenceRisk({...current,supported:false},original,true),false);
  assert.equal(sameCbbStoredConfidenceRisk({...current,nominalNetWinProbability:.1},original,true),false);
}
for(const field of ["expectedDownside","assessedNetWinProbability","stressedNetWinProbability"]){
  for(const bad of [NaN,Infinity,-Infinity]) assert.equal(sameCbbStoredConfidenceRisk({[field]:bad},{[field]:bad},true),false);
  assert.equal(sameCbbStoredConfidenceRisk({[field]:Number.MIN_VALUE},{[field]:0},true),false,"no absolute tolerance floor");
  assert.equal(sameCbbStoredConfidenceRisk({[field]:1e-20},{[field]:-1e-20},true),false,"sign changes are not math round trips");
}
for(const key of ["probability","price","minimumWinProbability","nominalNetWinProbability","numericalErrorEstimate"]){
  assert.equal(sameCbbStoredConfidenceRisk({[key]:.5+Number.EPSILON},{[key]:.5},true),false,"non-derived field stays exact");
}
assert.equal(sameCbbStoredConfidenceRisk({expectedDownside:1},{different:1},true),false);
console.log("PASS both original CBB math discrepancies, strict writers, bounded derived-only reader comparison, source-value immutability and corruption controls");
