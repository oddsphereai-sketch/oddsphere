import {isKnownCbbR9NumericReceipt} from '../lib/cbb/conditionalMarginNumericReceipt';
import {CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256} from '../lib/cbb/conditionalMarginOutcome';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCbbConditionalTotalLaw,CBB_CONDITIONAL_TOTAL_HEAD} from '../lib/cbb/conditionalTotalLaw';
import {CBB_CONDITIONAL_OUTCOME_HEAD} from '../lib/cbb/conditionalMarginOutcome';
const oracle=JSON.parse(fs.readFileSync('scripts/fixtures/cbb-conditional-total-native-parity.json','utf8'));
assert.equal(oracle.scientificHeadSha256,CBB_CONDITIONAL_TOTAL_HEAD.hash);
for(const fixture of oracle.fixtures){
 const law=createCbbConditionalTotalLaw(fixture.latent,{marginSensitivity:true}),base=law.base,source=base.pmf(),before=JSON.stringify(source),grid=law.pmf();
 for(const c of fixture.contracts){const p=law.probabilitiesFast('total',c.line);for(const key of ['first','second','push']as const)assert(Math.abs(p[key]-c[key])<1e-9);}
 for(const market of ['moneyline','spread']as const)for(const line of [null,-3.5,0,4]){if(market==='spread'&&line===null)continue;if(market==='moneyline'&&line!==null){assert.throws(()=>law.probabilitiesFast(market,line),/moneyline has no line/);continue;}assert.strictEqual(law.probabilitiesFast(market,line),base.probabilitiesFast(market,line));}
 const s=law.summary(),bs=base.summary();for(const key of ['marginMean','marginSd','homeWinProbability']as const)assert.strictEqual(s[key],bs[key]);
 for(const key of ['homeMean','awayMean','totalMean']as const)assert(Math.abs(s[key]-fixture.expected[key])<1e-8);
 const oldMass=new Map<number,number>(),newMass=new Map<number,number>();source.cells.forEach((c,i)=>{const m=c.home-c.away;oldMass.set(m,(oldMass.get(m)??0)+c.probability);newMass.set(m,(newMass.get(m)??0)+grid.cells[i].probability);assert(grid.cells[i].probability>=0);});for(const[m,p]of oldMass)assert(Math.abs(p-newMass.get(m)!)<=256*Number.EPSILON*Math.max(p,Number.MIN_VALUE));
 const payoff=law.parameterPayoff(146.5,'first',1,-1),step=1e-4;for(let j=0;j<3;j++){const evaluate=(offset:number)=>{const coefficients=[...CBB_CONDITIONAL_OUTCOME_HEAD.coefficients];coefficients[j]+=offset;const p=createCbbConditionalTotalLaw(fixture.latent,{marginHead:{...CBB_CONDITIONAL_OUTCOME_HEAD,coefficients}}).probabilitiesFast('total',146.5);return p.first-p.second;};assert(Math.abs((evaluate(step)-evaluate(-step))/(2*step)-payoff.gradient[j])<1e-7);}
 assert(payoff.headVariance>0&&payoff.marginVariance>=0);assert.equal(JSON.stringify(source),before);
 assert(law.numerical.additionalErrorEstimate>0&&Number.isFinite(law.numerical.additionalErrorEstimate));
}
console.log('PASS CBB Total native NumPy parity, exact Margin/winner preservation, covariance/payoff gradients, physical mass and upstream immutability');

assert(isKnownCbbR9NumericReceipt({objectSha256:CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256,head:CBB_CONDITIONAL_OUTCOME_HEAD}));assert(!isKnownCbbR9NumericReceipt({objectSha256:'0'.repeat(64),head:CBB_CONDITIONAL_OUTCOME_HEAD}));assert(!isKnownCbbR9NumericReceipt({objectSha256:CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256,head:{...CBB_CONDITIONAL_OUTCOME_HEAD,trainingGames:191}}));
