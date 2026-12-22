/** GET-only localhost integration check; no refresh, writer or provider key. */
import {readFile,writeFile} from 'node:fs/promises';
const root=process.env.READER_PREVIEW_ORIGIN??'http://127.0.0.1:8792';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(root))throw Error('Local preview origin required');
const dir='ops-local/learning-lab/reader-design-review-20261220/',audit=[];
for(const sport of ['nfl','cfb','nba','cbb','nhl','soccer','ucl']){
 const raw=JSON.parse(await readFile(dir+sport+'-stored.json','utf8')),snapshot=raw.payload.fixture?.snapshot??raw.payload;
 const future=snapshot.games.filter(g=>Date.parse(g.gameStartAt)>Date.now()&&g.lockState==='open');
 const game=future.find(g=>g.markets.moneyline.gradePriceAmerican!==null)??future[0]??snapshot.games.at(-1);
 const params=new URLSearchParams({sport,game:game.id}),start=Date.now(),response=await fetch(`${root}/dev/reader-design-review/live/context?${params}`,{signal:AbortSignal.timeout(90000)});
 const body=await response.json();if(!response.ok){audit.push({sport,game:game.id,status:response.status});continue;}
 const sample=body.sample,g=sample.game;if(g.id!==game.id)throw Error('Selected event mismatch');
 await writeFile(dir+`live-${sport}-sample.json`,JSON.stringify(sample));
 const charts=[];
 for(const key of ['moneyline','total','first_inning']){
  const m=g.markets[key],pick=(m.pick??'').toUpperCase();let kind=key==='moneyline'?'moneyline':key==='total'?'total':sport==='soccer'||sport==='ucl'?'btts':'spread';
  let side=key==='moneyline'||kind==='spread'?(pick.startsWith(g.awayTeam.toUpperCase())?'away':pick.startsWith(g.homeTeam.toUpperCase())?'home':pick==='DRAW'?'draw':null):kind==='total'?(pick.startsWith('OVER')?'over':pick.startsWith('UNDER')?'under':null):pick.includes('YES')?'yes':pick.includes('NO')?'no':null;
  if(!side){charts.push({key,status:'no stored selection'});continue;}
  const q=new URLSearchParams({sport,away:g.awayTeam,home:g.homeTeam,start:g.gameStartAt,event:String(g.external_id),market:kind,side,display:'public-tracker-v1'});
  if(kind==='spread'||kind==='total'){if(m.line===null){charts.push({key,status:'no stored line'});continue}q.set('line',String(m.line));}
  const r=await fetch(`${root}/dev/reader-design-review/live/chart?${q}`,{signal:AbortSignal.timeout(30000)}),b=r.ok?await r.json():{};
  await writeFile(dir+`live-${sport}-${key}-chart.json`,JSON.stringify(b));
  charts.push({key,status:r.status,availability:b.availability,kalshi:b.market?.outcomes.map(o=>({label:o.label,points:o.history.length})),book:b.book?.sportsbook,bookPoints:b.book?.points.length});
 }
 const result={sport,game:g.id,status:response.status,asOf:sample.asOf,lockState:g.lockState,ms:Date.now()-start,histories:Object.fromEntries(Object.entries(sample.history).map(([k,v])=>[k,v.length])),nativeStats:Object.fromEntries(Object.entries(g.markets).map(([k,v])=>[k,v.keyStats.length])),seasonStats:sample.seasonTeamStats?.rows.length??0,seasonGroups:sample.seasonTeamStats?.additionalGroups?.length??0,nflQbRows:sample.nflContext?.quarterbacks.length,cfbPassingTeams:sample.cfbPassingContext?.teams.length,nhlGoalies:sample.nhlReaderContext?.goalies.length,charts};audit.push(result);console.log(JSON.stringify(result));
}
await writeFile(dir+'live-reader-integration-audit.json',JSON.stringify({checkedAt:new Date().toISOString(),audit},null,2));
if(audit.some(r=>r.status!==200))process.exitCode=1;
