import assert from 'node:assert/strict';
import {createCbbContextualScoreLaw as create,withCbbScoreLawGridReuse as reuse} from '../lib/cbb/contextualScoreLawResearch';
const latent={marginMean:4,totalMean:147,marginSd:12,totalSd:17,correlation:.1};
const baseline=create(latent),grid=baseline.pmf(),summary=baseline.summary(),p=baseline.probabilitiesFast('total',146.5),diagnostics=baseline.diagnostics();
let receipt:{hits:number;grids:number;cells:number}|undefined;
reuse(()=>{
 const first=create(latent),second=create({...latent});
 assert.deepEqual(first.pmf(),grid);assert.equal(second.pmf(),first.pmf(),'identical frozen grid is reused');
 assert.deepEqual(second.summary(),summary);assert.deepEqual(second.probabilitiesFast('total',146.5),p);assert.deepEqual(second.diagnostics(),diagnostics);
 const different=create({...latent,totalMean:148});assert.notEqual(different.pmf(),grid,'different coordinates cannot reuse a grid');
 assert.throws(()=>create(latent,{maxGridCells:1}).pmf(),/grid budget/,'new numerical budget cannot reuse prior success');
 assert.ok(Object.isFrozen(second.pmf().cells[0]));
 reuse(()=>assert.notEqual(create(latent).pmf(),first.pmf()),r=>assert.equal(r.hits,0));
 assert.equal(create(latent).pmf(),first.pmf(),'nested scope restores its parent');
},r=>{receipt=r;});
assert.equal(receipt?.hits,2);assert.equal(receipt?.grids,2);assert.ok(receipt!.cells<=500000);
reuse(()=>assert.deepEqual(create(latent).pmf(),grid),r=>assert.equal(r.hits,0,'next game starts empty'));
assert.throws(()=>reuse(()=>{create(latent).pmf();throw Error('expected');}),/expected/);
reuse(()=>create(latent).pmf(),r=>assert.equal(r.hits,0,'exceptions release all cached grids'));
assert.notEqual(create(latent).pmf(),grid,'ordinary and legacy calls remain isolated');
reuse(()=>{
 const small={marginMean:1,totalMean:11,marginSd:2,totalSd:2,correlation:0};
 for(let i=0;i<35;i++)create({...small,marginMean:1+i/100}).pmf();
},r=>{assert.equal(r.grids,32,'entry ceiling is enforced');assert.ok(r.cells<=500000);});
console.log('PASS exact native-grid reuse: full cells/moments/probability/receipts, parameter and budget isolation, immutable cells, nested scope, game and exception cleanup');
