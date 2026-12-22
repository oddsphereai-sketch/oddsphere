/** Read-only staging audit. Ordinary beta login; GET/HEAD-only DB and stats.
 * No provider refresh, model/writer import, cron trigger, or credential output.
 * Usage: node --env-file=.env.local scripts/operator/audit-reader-data-freshness.mjs --origin=https://... --out=ops-local/reader-data-freshness-20261222 --nfl-week=16
 */
import{createClient}from'@supabase/supabase-js';
import{gunzipSync}from'node:zlib';
import{mkdir,writeFile}from'node:fs/promises';
const arg=k=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3);
const origin=arg('origin'),out=arg('out');
const date=arg('date')??new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date()),season=Number(arg('season')??date.slice(0,4)),nflWeek=Number(arg('nfl-week'));
if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(season)||!Number.isInteger(nflWeek)||nflWeek<1||nflWeek>18)throw Error('Valid date/season and explicit --nfl-week=1..18 required');
if(!origin||!out||!/^https:\/\/oddsphere-[a-z0-9-]+\.vercel\.app$/.test(origin))throw Error('Explicit Oddsphere staging origin/output required');
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(u,o)=>{if(!['GET','HEAD'].includes(o?.method??'GET'))throw Error('Database is read-only');return fetch(u,o)}}});
const read=async q=>{const r=await q;if(r.error)throw Error(r.error.message);return r.data};
const unpack=p=>p?.encoding==='gzip-base64'?JSON.parse(gunzipSync(Buffer.from(p.payload,'base64')).toString()):p;
await mkdir(out,{recursive:true});
const login=await fetch(origin+'/api/auth/login',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:process.env.LAB_BETA_PASSWORD,next:'/lab/daily-edge'}),signal:AbortSignal.timeout(15000)});
const cookie=login.headers.get('set-cookie')?.split(';')[0];if(!cookie||login.status!==303)throw Error('Ordinary staging login failed');
const profiles=[['nfl',`nfl::daily-edge::${season}::${nflWeek}::%`],['cfb',`cfb::daily-edge::${season}::%`],...['nba','cbb','nhl'].map(s=>[s,`${s}::${date}::current-only::live-copy`]),['soccer','soccer::english_premier_league::current-week'],['ucl','soccer::uefa_champions_league::current-week']];
const audit={checkedAt:new Date().toISOString(),origin,scope:'All published games/three core markets in seven active profiles; descriptive supplements per game. No claims of independent news verification for every player.',profiles:[],stats:[]};
for(const[sport,key]of profiles){
 const rows=await read(db.from('lab_response_snapshots').select('snapshot_key,generated_at,payload').like('snapshot_key',key).order('generated_at',{ascending:false}).limit(1));
 if(!rows.length){audit.profiles.push({sport,error:'published_source_missing'});continue;}
 const source=rows[0],p=unpack(source.payload),board=p.fixture?.snapshot??p.snapshot??p;
 if(!Array.isArray(board.games))throw Error(`${sport}: invalid board`);
 await writeFile(`${out}/${sport}-board.json`,JSON.stringify(board));
 const native=board.games.map(g=>({id:g.id,start:g.gameStartAt,locked:g.lockedAt,teams:[g.awayTeam,g.homeTeam],markets:Object.fromEntries(['moneyline','total','first_inning'].map(k=>{const m=g.markets[k];return[k,{keyStats:m?.keyStats?.length??0,invalidNumbers:(m?.keyStats??[]).some(r=>[r.awayValue,r.homeValue].some(v=>typeof v==='string'&&/\b(?:NaN|Infinity)\b/.test(v)))}]})),starterRows:Object.fromEntries(Object.entries(g.markets).map(([k,m])=>[k,(m.keyStats??[]).filter(r=>/quarterback|starter|goalie|lineup|pitcher/i.test(r.label))]))}));
 audit.profiles.push({sport,source:source.snapshot_key,generatedAt:source.generated_at,asOf:board.as_of,games:board.games.length,native});
 let cursor=0;
 const worker=async()=>{while(cursor<board.games.length){const g=board.games[cursor++];if(!g.gameStartAt)continue;const q=new URLSearchParams({sport,game:g.id,start:g.gameStartAt,lock:g.lockedAt??'none'});if(sport==='soccer'||sport==='ucl')q.set('competition',sport==='ucl'?'champions_league':'premier_league');const t=performance.now();
 try{const r=await fetch(origin+'/api/lab/reader-stats?'+q,{headers:{cookie},signal:AbortSignal.timeout(45000)}),b=await r.json(),s=b.supplement??{};
 const item={sport,game:g.id,http:r.status,ms:Math.round(performance.now()-t),retrievedAt:b.retrievedAt,history:Object.fromEntries(Object.entries(s.history??{}).map(([team,rows])=>[team,{games:rows.length,latest:rows[0]?.date}])),injurySource:s.availability?.sourceLabel,injuryUpdatedAt:s.availability?.reportUpdatedAt,injuryPlayers:s.availability?.teams?.map(t=>({team:t.abbreviation,count:t.players.length})),nfl:s.nflContext?{updatedAt:s.nflContext.updatedAt,throughWeek:s.nflContext.completeThroughWeek,partialWeek:s.nflContext.partialWeek,games:s.nflContext.games.length,teamRows:s.nflContext.teamStats.length,qbRows:s.nflContext.quarterbacks.length,latestGame:s.nflContext.games.map(g=>g.scheduledStart).sort().at(-1)}:undefined,cfb:s.cfbContext?{updatedAt:s.cfbContext.updatedAt,games:s.cfbContext.games.length}:undefined,season:s.seasonTeamStats?{source:s.seasonTeamStats.source,retrievedAt:s.seasonTeamStats.retrievedAt,season:s.seasonTeamStats.season,rows:s.seasonTeamStats.rows.length,groups:s.seasonTeamStats.additionalGroups?.length??0}:undefined,passing:s.cfbPassingContext?.teams?.length,nhl:s.nhlReaderContext?{season:s.nhlReaderContext.season,rows:s.nhlReaderContext.teamRows.length,goalies:s.nhlReaderContext.goalies.map(g=>({team:g.team,name:g.name,status:g.status,metrics:g.metrics.length,injuryStatus:g.injuryStatus}))}:undefined};audit.stats.push(item);
 await writeFile(`${out}/${sport}-${g.id}-stats.json`,JSON.stringify(b));
 }catch(e){audit.stats.push({sport,game:g.id,error:e.name});}
 }};
 // Warm shared season facts before bounded parallel game reads.
 const first=board.games.slice();board.games=first.slice(0,1);await worker();board.games=first;cursor=1;await Promise.all([worker(),worker(),worker()]);
 console.log(JSON.stringify({sport,games:first.length,statuses:audit.stats.filter(r=>r.sport===sport).reduce((a,r)=>(a[r.http??r.error]=(a[r.http??r.error]??0)+1,a),{})}));
 await writeFile(`${out}/audit.json`,JSON.stringify(audit,null,2));
}
console.log(JSON.stringify({checkedAt:audit.checkedAt,profiles:audit.profiles.length,stats:audit.stats.length,failures:audit.stats.filter(r=>r.http!==200).map(({sport,game,http,error})=>({sport,game,http,error}))}));

if(audit.profiles.some(r=>r.error)||audit.stats.some(r=>r.http!==200))process.exitCode=1;
