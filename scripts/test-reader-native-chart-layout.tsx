import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {PredictionMarketChart} from "../app/lab/components/daily-edge/PredictionMarketPanel";
import {UnifiedPredictionMarketChart} from "../app/lab/components/daily-edge/UnifiedPredictionMarketChart";
const cases=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/native-chart-layout-baseline.json","utf8")) as Array<{kind:string;props:Parameters<typeof PredictionMarketChart>[0];unifiedProps:Parameters<typeof UnifiedPredictionMarketChart>[0];html:string;unifiedHtml:string}>;
const observations=(html:string)=>[...html.matchAll(/\b(data-(?:comparison-start|comparison-cutoff|lock-boundary|book-odds|observed-at|kalshi-observed-at|quoted-line|segment-start|segment-end|handicap|handicap-observed-at))="([^"]*)"/g)].map(m=>[m[1],m[2]]);
const original=JSON.stringify(cases);
for(const row of cases)for(const unified of [false,true]){
 const render=(height?:number)=>unified?renderToStaticMarkup(<UnifiedPredictionMarketChart {...row.unifiedProps} developmentHeight={height}/>):renderToStaticMarkup(<PredictionMarketChart {...row.props} developmentHeight={height}/>);
 const baseline=unified?row.unifiedHtml:row.html;
 Object.assign(process.env,{NODE_ENV:"development"});
 assert(render()===baseline,`${row.kind}: default native chart DOM unchanged`);
 for(const height of [200,240]){
  const expanded=render(height);
  assert.deepEqual(observations(expanded),observations(baseline),"Resize preserves original sources, odds, handicaps, observation timestamps and covered window");
  const baseHeight=Number(baseline.match(/<svg[^>]*height="(\d+)"/)?.[1]);
  const nextHeight=Number(expanded.match(/<svg[^>]*height="(\d+)"/)?.[1]);
  assert.equal(nextHeight,baseHeight+height-(unified?135:128));
 }
 Object.assign(process.env,{NODE_ENV:"production"});
 assert(render(240)===baseline,"Production ignores private chart size");
}
assert.equal(JSON.stringify(cases),original,"Layout never mutates captured source data");
console.log("PASS native chart layout: identical default/production DOM; desktop and phone sizing preserves every recorded observation, line and covered window.");
