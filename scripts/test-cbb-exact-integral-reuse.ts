import assert from 'node:assert/strict';
import {createCbbContextualScoreLaw as create,withCbbScoreLawGridReuse as reuse} from '../lib/cbb/contextualScoreLawResearch';

const latent={marginMean:4,totalMean:147,marginSd:12,totalSd:17,correlation:.1};
const run=()=>{
 const law=create(latent),spread=law.probabilitiesFast('spread',-3.5),grid=law.pmf(),total=law.probabilitiesFast('total',146.5);
 return {spread,grid,total,summary:law.summary(),diagnostics:law.diagnostics()};
};
const original=run();
reuse(()=>{
 const first=run(),second=run();
 assert.deepEqual(first,original);assert.deepEqual(second,original);
 assert.equal(first.spread,second.spread);assert.equal(first.total,second.total);
 // A different call order has different logical integration state. It must
 // retain the exact ordinary calculation, even when the contract matches.
 const other=create(latent);other.probabilitiesFast('total',146.5);other.probabilitiesFast('spread',-3.5);
 const reference=reuse(()=>{const l=create(latent);l.probabilitiesFast('total',146.5);l.probabilitiesFast('spread',-3.5);return l.diagnostics();});
 assert.deepEqual(other.diagnostics(),reference);
 assert.throws(()=>create(latent,{maxEvaluations:1000}).probabilitiesFast('spread',-3.5),/budget/);
 assert.throws(()=>create(latent,{maxGridCells:1}).pmf(),/grid budget/);
 assert.notDeepEqual(create({...latent,totalMean:148}).summary(),original.summary);
 reuse(()=>run(),r=>assert.equal(r.normalizerHits,0));
},r=>{assert.ok(r.normalizerHits>=2);assert.ok(r.thresholdHits>=2);assert.ok(r.normalizers<=64&&r.thresholds<=256);},{reuseScalarIntegrals:true});

// Calls escaping a completed scope cannot populate or reuse its scalar maps.
const escaped=reuse(()=>create(latent),undefined,{reuseScalarIntegrals:true});
const outside=escaped.probabilitiesFast('total',147);
assert.deepEqual(outside,create(latent).probabilitiesFast('total',147));
assert.throws(()=>reuse(()=>{run();throw Error('release');},undefined,{reuseScalarIntegrals:true}),/release/);
reuse(()=>run(),r=>{assert.equal(r.normalizerHits,0);assert.equal(r.thresholdHits,0);},{reuseScalarIntegrals:true});
reuse(()=>{
 const small={marginMean:1,totalMean:11,marginSd:2,totalSd:2,correlation:0};
 for(let j=0;j<70;j++)for(let k=0;k<5;k++)create({...small,marginMean:1+j/100}).probabilitiesFast('total',9+k/2);
},r=>{assert.equal(r.normalizers,64);assert.equal(r.thresholds,256);},{reuseScalarIntegrals:true});
console.log('PASS exact scalar-integral reuse: identical full grids/probabilities/moments/logical receipts, call-order and budget isolation, bounded maps, legacy scope, escaped calls and exception cleanup');
