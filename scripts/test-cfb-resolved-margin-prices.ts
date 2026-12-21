import assert from "node:assert/strict";
import { applyCfbCompleteMarketReader } from "../lib/services/football/cfbCompleteMarketReader";
import { summarizePmf } from "../lib/services/football/cfbMarketSharpAwareShadow";
import type { CfbV1Forecast } from "../lib/services/football/cfbV1Decision";
// Book quotes refund pushes. Crossing an integer boundary with prices from
// the identical scoring law must not invent a margin innovation.
let pmf: CfbV1Forecast["pmf"]=[];for(let total=40;total<=72;total++)for(let margin=-15;margin<=19;margin++){if((total-margin)%2)continue;pmf.push({home:(total+margin)/2,away:(total-margin)/2,probability:Math.exp(-(((margin-4)/7)**2)/2-(((total-56)/9)**2)/2)})}const mass=pmf.reduce((s,c)=>s+c.probability,0);pmf=pmf.map(c=>({...c,probability:c.probability/mass}));
const f: CfbV1Forecast={providerGameId:'push-contract',homeTeam:'HOME',awayTeam:'AWAY',gameStartsAt:'2026-12-21T23:00:00Z',...summarizePmf(pmf),pmf};
const conditional=(line:number)=>{let w=0,l=0;for(const c of pmf){const m=c.home-c.away;if(m>line)w+=c.probability;else if(m<line)l+=c.probability}return w/(w+l)},amer=(q:number)=>q>=.5?-100*q/(1-q):100*(1-q)/q;
function frame(line:number,at:string,delta=0){const prior=conditional(-line),p=1/(1+Math.exp(-Math.log(prior/(1-prior))-delta));return [at,0,'f',line,amer((1-p)*1.04),amer(p*1.04)] as const}
function args(d1=0,d2=0,target='betmgm'): Parameters<typeof applyCfbCompleteMarketReader>[0] {return{forecast:f,independentForecast:f,histories:[],currentObservation:{capturedAt:'2026-12-21T22:00:00Z',markets:{moneyline:{families:[],targetExcludedFamilies:[]},total:{families:[],targetExcludedFamilies:[]},spread:{families:[['circa','s','c',null,frame(-3,'2026-12-20T22:00:00Z'),frame(-3.5,'2026-12-21T22:00:00Z',d1)],['pinnacle','s','p',null,frame(-3,'2026-12-20T22:00:00Z'),frame(-3.5,'2026-12-21T22:00:00Z',d2)]],targetExcludedFamilies:['circa','pinnacle']}},playbookSplits:null,sharpApiSplits:[]},kickoffAt:f.gameStartsAt,awayFbs:true,homeFbs:true,awayConferenceId:1,homeConferenceId:2,evaluatedLines:{homeSpread:-3.5,total:null},evaluatedSportsbooks:{spread:target}}}
const flat = applyCfbCompleteMarketReader(args());
assert(Math.abs(flat.marginShiftPoints) < 1e-8, "same conditional law must remain unchanged across an integer spread");
const positive = applyCfbCompleteMarketReader(args(.08,.08));
const negative = applyCfbCompleteMarketReader(args(-.08,-.08));
assert(positive.marginShiftPoints > .01);
assert(negative.marginShiftPoints < -.01);
const conflict = applyCfbCompleteMarketReader(args(.08,-.08));
assert.equal(conflict.namedMarginStatus,"source_conflict");
assert(Math.abs(conflict.marginShiftPoints) < 1e-8);
const excluded = applyCfbCompleteMarketReader(args(.08,.08,"circa"));
assert.equal(excluded.namedMarginStatus,"insufficient");
assert.equal(excluded.marginEvidenceAvailable,false);
const unsupportedArgs=args(.08,.08);
const unsupportedPmf=[{home:30,away:27,probability:1}];
const unsupportedForecast={...f,...summarizePmf(unsupportedPmf),pmf:unsupportedPmf};
const unsupported=applyCfbCompleteMarketReader({...unsupportedArgs,forecast:unsupportedForecast,independentForecast:unsupportedForecast});
assert.equal(unsupported.namedMarginStatus,"model_support_unavailable");
assert.equal(unsupported.marginEvidenceAvailable,false);
assert(Number.isFinite(unsupported.forecast.expectedMarginHome));
// Moneylines include overtime, so their target remains the existing equal
// allocation of tied-score mass rather than the resolved spread probability.
const mlArgs=args();
mlArgs.currentObservation.markets.spread={families:[],targetExcludedFamilies:[]};
mlArgs.currentObservation.markets.moneyline={families:["circa","pinnacle"].map(source=>[
  source,"s","c",null,
  ["2026-12-20T22:00:00Z",0,"f",null,-110,-110],
  ["2026-12-21T22:00:00Z",0,"f",null,105,-125],
]),targetExcludedFamilies:["circa","pinnacle"]};
const ml=applyCfbCompleteMarketReader(mlArgs);
const marketHome=(125/225)/(125/225+100/205);
const targetHome=1/(1+Math.exp(-(Math.log(f.homeWinProbability/(1-f.homeWinProbability))+Math.log(marketHome/(1-marketHome)))));
assert(pmf.some(c=>c.home===c.away),"control must include tied-score mass");
assert.equal(ml.namedMarginStatus,"applied");
assert(Math.abs(ml.forecast.homeWinProbability-targetHome)<1e-8,"ML includes the unchanged overtime allocation");
console.log("CFB resolved book-price contract: unchanged-law boundary, both real directions, conflict and target exclusion passed.");
