/** GET-only localhost timing and exact-version audit. No writer or refresh endpoint. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const origin=process.env.READER_PREVIEW_ORIGIN??'http://127.0.0.1:8792';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Local preview origin required');
const dir='ops-local/learning-lab/reader-design-review-20261220/',root=origin+'/dev/reader-design-review/live',audit=[];
async function read(query){const started=performance.now(),response=await fetch(root+'/context?'+query,{signal:AbortSignal.timeout(60000)});return {status:response.status,ms:Math.round(performance.now()-started),timing:response.headers.get('server-timing'),body:await response.json()};}
for(const sport of ['nfl','cfb','nba','cbb','nhl','soccer','ucl']){
 const previous=JSON.parse(await readFile(dir+`live-${sport}-sample.json`,'utf8')),pageQuery=new URLSearchParams({sport:sport==='ucl'?'soccer':sport,game:previous.game.id,market:'moneyline'});
 if(sport==='soccer'||sport==='ucl')pageQuery.set('league',sport==='ucl'?'ucl':'epl');
 const pageStart=performance.now(),page=await fetch(root+'?'+pageQuery,{signal:AbortSignal.timeout(90000)}),html=await page.text();assert.equal(page.status,200);const pageMs=Math.round(performance.now()-pageStart);
 const asOf=/as_of.{0,10}?(\d{4}-\d{2}-\d{2}T[^"\\<]+)/.exec(html)?.[1];assert(asOf,'Published page version is present');
 const source=/developmentSourceToken.{0,10}?(\d+)/.exec(html)?.[1];assert(source,"Page source token is present");
 const q=new URLSearchParams({sport,game:previous.game.id,asOf,source,section:'market'}),market=await read(q);assert.equal(market.status,200,`${sport}: exact rendered page source must resolve without a SWR reload`);
 const sample=market.body.sample;q.set('lock',sample.game.lockedAt??'none');q.set('section','stats');const pendingStats=read(q);q.set('section','market');const independentMarket=await read(q),stats=await pendingStats;
 assert.equal(independentMarket.status,200);assert.equal(stats.status,200);assert.equal(stats.body.sample.payloadSha256,sample.payloadSha256);
 const detail=await fetch(root+"/detail?"+q,{signal:AbortSignal.timeout(15000)}),detailBody=await detail.json();assert.equal(detail.status,200);assert.equal(detailBody.game.id,sample.game.id);assert.equal(detailBody.game.lockedAt,sample.game.lockedAt);
 const row={sport,game:sample.game.id,asOf,pageMs,marketMs:market.ms,marketServerTiming:market.timing,marketWhileStatsMs:independentMarket.ms,statsMs:stats.ms,exactSource:true,detailStatus:detail.status};audit.push(row);console.log(JSON.stringify(row));
}
await writeFile(dir+'reader-load-times.json',JSON.stringify({checkedAt:new Date().toISOString(),environment:'Local Next development server; not a production benchmark',audit},null,2));
