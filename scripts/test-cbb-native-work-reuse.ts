import assert from 'node:assert/strict';
import {createCbbContextualScoreLaw} from '../lib/cbb/contextualScoreLawResearch';
import {createCbbConditionalMarginLaw} from '../lib/cbb/conditionalMarginLaw';
import {CBB_CONDITIONAL_OUTCOME_HEAD} from '../lib/cbb/conditionalMarginOutcome';
import {createCbbConditionalTotalLaw} from '../lib/cbb/conditionalTotalLaw';
import {createCbbConditionalMarginReference,createCbbMarginReferenceCdf} from '../lib/cbb/conditionalMarginReference';
import {createCbbConditionalTotalReference} from '../lib/cbb/conditionalTotalReference';
import {withCbbNativeAdmissionReuse,cbbNativeAdmissionMarket} from '../lib/cbb/contextualSourceReferenceResearch';
import type {CbbQuote} from '../lib/cbb/types';

// Exact floating-point additions, bin edges, gaps, clamps and unusual inputs.
for(const values of [[-5,-3,-2,0,1,4],Array.from({length:301},(_,i)=>i-150),[.25,1.25],[2,1]]){
 const raw=values.map((_,i)=>Math.exp(-i/9)),mass=raw.reduce((a,b)=>a+b,0),weights=raw.map(p=>p/mass);
 const original=createCbbMarginReferenceCdf(values,weights),reuse=createCbbMarginReferenceCdf(values,weights,true);
 for(const x of [NaN,-Infinity,Infinity,...values.flatMap(v=>[v-.50000000001,v-.5,v-.49999999999,v,v+.5]),...Array.from({length:2001},(_,i)=>-160+i*.16)])assert.equal(reuse(x),original(x),`exact CDF at ${x}`);
}
assert.equal(cbbNativeAdmissionMarket('spread'),undefined);
assert.throws(()=>withCbbNativeAdmissionReuse(()=>{assert.equal(cbbNativeAdmissionMarket('spread'),'spread');throw Error('scope-test');}),/scope-test/);
assert.equal(cbbNativeAdmissionMarket('spread'),undefined);
withCbbNativeAdmissionReuse(()=>{withCbbNativeAdmissionReuse(()=>assert.equal(cbbNativeAdmissionMarket('total'),'total'));assert.equal(cbbNativeAdmissionMarket('total'),'total');});
assert.equal(cbbNativeAdmissionMarket('total'),undefined);

const latent={marginMean:2,totalMean:24,marginSd:3,totalSd:5,correlation:.1};
const margin=createCbbConditionalMarginLaw(createCbbContextualScoreLaw(latent),CBB_CONDITIONAL_OUTCOME_HEAD),total=createCbbConditionalTotalLaw(latent);
const make=()=>({spread:createCbbConditionalMarginReference({gameId:7,asOf:'2026-12-08T15:00:00Z',baseLatent:latent,nativeLaw:margin}),total:createCbbConditionalTotalReference({gameId:7,asOf:'2026-12-08T15:00:00Z',baseLatent:latent,nativeLaw:total})});
const original=make(),reuse=withCbbNativeAdmissionReuse(make);
type Quote=CbbQuote&{orientationVerified:boolean};
const quote=(market:'spread'|'total',line:number,sportsbook='pinnacle'):Quote=>({gameId:7,sportsbook,market,line,firstPrice:-110,secondPrice:-110,provider:'owls',phase:'current',orientationVerified:true,requestedAt:'2026-12-08T14:58:00Z',providerObservedAt:'2026-12-08T14:57:59Z',fetchedAt:'2026-12-08T14:58:01Z'});
let comparisons=0,successfulCrossLine=0;
for(const market of ['spread','total'] as const){
 const line=market==='spread'?-2.5:24.5,source=quote(market,line),target=quote(market,line,'draftkings');
 const invalid:Quote[]=[{...source,gameId:8},{...source,orientationVerified:false},{...source,sportsbook:'draftkings'},{...source,sportsbook:'unrecognized'},{...source,firstPrice:NaN},{...source,firstPrice:-10000,secondPrice:-10000},{...source,fetchedAt:'2026-12-08T15:01:00Z'},{...source,canonicalReceipt:null} as unknown as Quote,{...source,sourceEventId:'a',providerEventId:'b'}];
 for(const selection of ['first','second'] as const)for(const integerPushAssumption of [undefined,'borrow_final_joint_push'] as const){
  const cases=[...[-.5,0,.5,1].map(offset=>({source,target:{...target,line:line+offset}})),...invalid.map(source=>({source,target})),...invalid.map(bad=>({source,target:{...bad,sportsbook:'draftkings'}}))];
  // Foreign-market callers must retain the complete incumbent fallback.
  const foreign=market==='spread'?'total':'spread';cases.push({source:quote(foreign,foreign==='total'?24.5:-2.5),target:quote(foreign,foreign==='total'?25.5:-3.5,'draftkings')});
  cases.push({source,target:{...target,market:foreign}});
  for(const c of cases){const input={...c,selection,integerPushAssumption},before=original[market].evaluate(input),after=reuse[market].evaluate(input);assert.deepEqual(after,before,`${market} ${JSON.stringify(input)}`);assert(!after.reason.includes('pending'));if(c.source.line!==c.target.line&&after.status==='assumption_based')successfulCrossLine++;comparisons++;}
 }
}
assert(successfulCrossLine>0);
console.log(`PASS native work reuse: ${comparisons} complete reference comparisons; exact prefix CDF, valid same/cross/integer contracts, foreign fallback, invalid receipt refusals and scope reset`);
