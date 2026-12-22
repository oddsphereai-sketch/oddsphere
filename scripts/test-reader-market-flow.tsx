import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadSiteReaderData } from "../app/dev/reader-design-review/site/siteData";
import { chartsFromStoredSources } from "../app/dev/reader-design-review/site/siteChartSources";
import { siteReviewSample } from "../app/dev/reader-design-review/site/siteSample";
import type { CapturedChart } from "../app/dev/reader-design-review/contracts";

const extensions = (Module as unknown as { _extensions: Record<string, (m: { exports: unknown }) => void> })._extensions;
extensions[".css"] = module => { module.exports = { __esModule: true, default: new Proxy({}, { get: (_, name) => String(name) }) }; };

async function main() {
  const { default: ComparisonHistory, comparisonHistory } = await import("../app/dev/reader-design-review/ComparisonHistory");
  const { MarketPanel, NflStats } = await import("../app/dev/reader-design-review/ReaderDesignReview");
  Object.assign(process.env, {NODE_ENV:"development"});
  const nfl = await loadSiteReaderData("nfl"), original = JSON.stringify(nfl);
  const sf = siteReviewSample(nfl,"nfl-1392424");
  const sfStats=renderToStaticMarkup(<NflStats sample={sf} period={5}/>);
  assert(sfStats.includes("Brock Purdy")&&sfStats.includes("Justin Herbert"),"Other NFL games use the full stored source, not the original CHI–BUF-only sample");
  for(const team of ["LAR","WSH"]){
    const game=nfl.snapshot.games.find(game=>game.awayTeam===team||game.homeTeam===team)!;
    const stats=renderToStaticMarkup(<NflStats sample={siteReviewSample(nfl,game.id)} period={5}/>);
    assert(!stats.includes("Record · 0 games"),`${team}: provider aliases cannot erase real completed-game stats`);
  }
  const spread = sf.charts!.first_inning!;
  assert.equal(spread.label,"LAC +10");
  assert.equal(sf.game.markets.first_inning.pick,"LAC +9.5");
  assert(spread.notice?.includes("LAC +9.5"),"An archived nearby contract never masquerades as the locked wager");
  assert(spread.history.length>1,"The game the owner reviewed now has its actual recorded Kalshi history attached");
  for (const game of nfl.snapshot.games) {
    const sample = siteReviewSample(nfl,game.id);
    assert(!sample.charts?.moneyline?.notice,"Moneyline history cannot acquire a spread/total threshold warning");
    for (const chart of Object.values(sample.charts??{})) {
      assert(chart.history.every(point=>point.length===2&&point[0]<=chart.cutoff));
      assert(chart.bookPoints.every(point=>point[0]<=chart.cutoff&&Math.abs(point[2])>=100));
      assert(chart.cutoff<=Date.parse(nfl.snapshot.as_of));
      if(game.lockedAt)assert(chart.cutoff<=Date.parse(game.lockedAt));
    }
  }
  const raw=JSON.parse(readFileSync('ops-local/learning-lab/reader-design-review-20261220/site-nfl-chart-sources.json','utf8'));
  const withoutPrelock={...raw,rows:raw.rows.filter((row:{snapshot_key:string})=>!row.snapshot_key.includes('prediction-market-prelock::'))};
  assert.deepEqual(chartsFromStoredSources({...nfl.snapshot,games:[sf.game]},"nfl",withoutPrelock)[sf.game.id],{},"A locked game cannot borrow a current feed when its actual pre-lock receipt is absent");
  assert.equal(JSON.stringify(nfl),original,"Chart wiring cannot mutate locked or unlocked DTO fields");
  const chart=renderToStaticMarkup(<ComparisonHistory sample={sf} marketKey="first_inning"/>);
  assert.equal((chart.match(/<svg/g)??[]).length,1);
  assert(chart.includes("Different thresholds")&&chart.includes("1 quote"));
  const flow=renderToStaticMarkup(<MarketPanel sample={sf} sport="nfl" marketKey="first_inning"/>);
  assert.equal((flow.match(/aria-label="spread line tracking"/g)??[]).length,1);
  assert.equal((flow.match(/<li /g)??[]).length,3,"One centered three-stage game spread, not two opposing spread trackers");
  assert(flow.includes("LAC")&&flow.includes("SF")&&flow.includes("Full price history"));
  const ceiling=spread.cutoff;
  const sparse={...sf,charts:{first_inning:{...spread,cutoff:ceiling,history:[[ceiling-3*86400000,.55,52855.93],[ceiling-3*86400000+3600000,.56,52856.93]] as unknown as CapturedChart['history'],bookPoints:[]}}};
  const noBook={...sparse,game:{...sparse.game,markets:{...sparse.game.markets,first_inning:{...sparse.game.markets.first_inning,oddsTrail:[],opposingOddsTrail:null,currentPriceAmerican:null,priceAmerican:null}}}};
  const missingTape={...noBook,game:{...noBook.game,markets:{...noBook.game.markets,first_inning:{...noBook.game.markets.first_inning,lineTrail:[]}}}};
  const missingTracking=renderToStaticMarkup(<MarketPanel sample={missingTape} sport="nfl" marketKey="first_inning"/>);
  assert(!missingTracking.includes('aria-label="spread line tracking"'),"Absent line observations do not create a three-empty-number tracker");
  assert(!missingTracking.includes("Full price history"),"No observations means no empty history control");
  assert(missingTracking.includes("Price history was not retained"),"Missing historical quotes have one truthful compact state");
  const last24=comparisonHistory(noBook,"first_inning","24h");
  assert.equal(last24.kalshi.length,2,"Last 24h anchors to actual history, not an empty window days after quotes ended");
  assert(last24.kalshi.every(point=>point.length===2),"Kalshi volume never becomes American odds");
  const future={...sf,charts:{first_inning:{...spread,history:[...spread.history,[ceiling+1,.99] as [number,number]],bookPoints:[...spread.bookPoints,[ceiling+1,.99,-9900] as [number,number,number]]}}};
  const filtered=comparisonHistory(future,"first_inning","all");
  assert(filtered.kalshi.every(point=>point[0]<=ceiling)&&filtered.book.every(point=>point[0]<=ceiling));
  const empty={...noBook,charts:{}};
  const missing=renderToStaticMarkup(<ComparisonHistory sample={empty} marketKey="first_inning"/>);
  assert(missing.includes("History wasn’t recorded")&&!missing.includes("<svg")&&!missing.includes("Full history"),"Missing sources have a compact truthful state without dead chart controls");
  const source=readFileSync("scripts/operator/capture-reader-chart-sources.mjs","utf8");
  assert(source.includes("['GET','HEAD'].includes(method)"));
  assert(!/\.(?:insert|upsert|update|delete|rpc)\s*\(/.test(source.replace(/createHash[^\n]+/g,"")));
  console.log("PASS reader market flow: actual SF–LAC history, exact original lock precedence, source/cutoff guards, one centered line sequence, both odds outcomes, honest sparse/empty states, historical ranges and Kalshi volume isolation.");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
