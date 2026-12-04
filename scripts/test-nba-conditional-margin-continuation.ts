import assert from 'node:assert/strict';
import{nbaConditionalMarginRetainsOtherContracts as retains}from'../lib/services/nba/nbaConditionalMarginContinuation';
const original={intelligence:{ml:{pick:'home',probability:.7,price:-180,grade:'lean',source:{book:'pinnacle',at:'2026-12-04T20:00:00Z'}},total:{pick:'under',probability:.58,line:222.5,price:-108,grade:'lean'}}};
const frozen=JSON.stringify(original);
assert(retains(original,{intelligence:{ml:{source:original.intelligence.ml.source,grade:'lean',price:-180,probability:.7,pick:'home'},total:{...original.intelligence.total}}}),'JSON key order is immaterial');
for(const field of['pick','probability','price','grade','source']as const){const proposed=structuredClone(original);Object.assign(proposed.intelligence.ml,{[field]:field==='source'?{book:'circa',at:'2026-12-04T20:00:00Z'}:'different'});assert.equal(retains(original,proposed),false,'a changed reference/execution cannot alter ML');}
for(const field of['pick','probability','line','price','grade']as const){const proposed=structuredClone(original);Object.assign(proposed.intelligence.total,{[field]:'different'});assert.equal(retains(original,proposed),false,'a changed Spread execution cannot alter Total');}
assert.equal(JSON.stringify(original),frozen,'the complete original remains immutable');
console.log('PASS conditional Margin fixed-point continuation: exact original ML/Total sides, probabilities, quotes, prices, grades and source authority; key order and immutable parent');
