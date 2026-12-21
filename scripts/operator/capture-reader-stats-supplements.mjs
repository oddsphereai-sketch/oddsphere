/** Private GET/HEAD-only lookup. Never imports a provider, model, refresh or writer. */
import {createClient} from '@supabase/supabase-js';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const dir='ops-local/learning-lab/reader-design-review-20261220/';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const readOnlyFetch=(i,o)=>{if(!['GET','HEAD'].includes((o?.method??'GET').toUpperCase()))throw Error('Stats review is read-only');return fetch(i,o)};
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{global:{fetch:readOnlyFetch},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const read=async q=>{const {data,error}=await q;if(error)throw Error(error.message);return data};
const statuses=['final','FINAL','STATUS_FINAL','completed','COMPLETED','OFF','off'];
const sports=process.argv.slice(2).length?process.argv.slice(2):['nba','nhl','soccer','ucl','cfb'];
for(const sport of sports){
 if(!['nba','nhl','soccer','ucl','cfb'].includes(sport))throw Error('Unsupported display capture');
 const raw=JSON.parse(await readFile(dir+sport+'-stored.json','utf8')),snapshot=raw.payload.fixture?.snapshot??raw.payload;
 const sourceHash=hash(raw),storedSport=sport==='ucl'?'soccer':sport;
 // Match the established club-soccer DB identity namespaces, without loading a model.
 const offsetFile=sport==='ucl'?'lib/services/ucl/uclCompetitionContext.ts':sport==='soccer'?'lib/services/epl/eplProductionPipeline.ts':null;
 const offset=offsetFile?Number((await readFile(offsetFile,'utf8')).match(/export const (?:UCL|EPL)_EXTERNAL_ID_OFFSET = ([\d_]+)/)?.[1].replaceAll('_','')):0;
 if(offsetFile&&!offset)throw Error('Missing canonical identity offset');
 const externalId=g=>g.external_id+offset;
 const competition=sport==='ucl'?'uefa_champions_league':sport==='soccer'?'english_premier_league':null;
 let tq=db.from('teams').select('id,abbreviation,league').eq('sport',storedSport).limit(1000);
 if(competition)tq=tq.eq('league',competition);
 const teams=await read(tq),byId=new Map(teams.map(t=>[t.id,t]));
 const current=await read(db.from('games').select('id,external_id,game_date,away_team_id,home_team_id,season').eq('sport',storedSport).in('external_id',snapshot.games.map(externalId)).limit(500));
 const ids=[...new Set(current.flatMap(g=>[g.away_team_id,g.home_team_id]).filter(id=>byId.has(id)))];
 const latest=new Date(Math.max(...snapshot.games.map(g=>Math.min(Date.parse(snapshot.as_of),Date.parse(g.gameStartAt??snapshot.as_of),Date.parse(g.lockedAt??snapshot.as_of))))).toISOString();
 const seasons=[...new Set(current.map(g=>g.season))];
 const rows=ids.length?await read(db.from('games').select('id,external_id,game_date,away_team_id,home_team_id,home_score,away_score,status,season,first_inning_runs').eq('sport',storedSport).in('status',statuses).in('season',seasons).lt('game_date',latest).not('home_score','is',null).not('away_score','is',null).or(`home_team_id.in.(${ids}),away_team_id.in.(${ids})`).order('game_date',{ascending:false}).limit(1000)):[];
 if(rows.length===1000)throw Error("Stored history hit its capture bound; do not label a truncated sample complete");
 const opponentIds=[...new Set(rows.flatMap(g=>[g.away_team_id,g.home_team_id]).filter(id=>!byId.has(id)))];
 if(opponentIds.length){const extra=await read(db.from('teams').select('id,abbreviation,league').eq('sport',storedSport).in('id',opponentIds));for(const t of extra)byId.set(t.id,t)}
 const capturedAt=new Date().toISOString(),byGame={};
 for(const g of snapshot.games){
  const matches=current.filter(r=>r.external_id===externalId(g)&&Date.parse(r.game_date)===Date.parse(g.gameStartAt));
  const c=matches.length===1?matches[0]:null;
  const cutoff=Math.min(Date.parse(snapshot.as_of),Date.parse(g.gameStartAt??snapshot.as_of),Date.parse(g.lockedAt??snapshot.as_of));
  let gap;
  if(!c)gap='Exact stored event identity unavailable';
  else if(!byId.has(c.away_team_id)||!byId.has(c.home_team_id)||competition&&[c.away_team_id,c.home_team_id].some(id=>byId.get(id).league!==competition))gap='Exact competition-scoped team identity unavailable';
  // Stored IDs bind history; never select a team from a colliding abbreviation.
  const history={};
  if(!gap)for(const side of ['away','home']){
   const id=c[side+'_team_id'];
   history[g[side+'Team']]=rows.filter(r=>r.id!==c.id&&r.external_id!==externalId(g)&&r.season===c.season&&(!offset||(r.external_id>=offset&&r.external_id<offset+10_000_000))&&Date.parse(r.game_date)<cutoff&&(r.away_team_id===id||r.home_team_id===id)&&Number.isFinite(r.home_score)&&Number.isFinite(r.away_score)).slice(0,10).map(r=>{const home=r.home_team_id===id,pf=home?r.home_score:r.away_score,pa=home?r.away_score:r.home_score;return {date:r.game_date,opponent:byId.get(home?r.away_team_id:r.home_team_id)?.abbreviation??'Unknown opponent',runsFor:pf,runsAgainst:pa,totalRuns:pf+pa,firstInningRuns:r.first_inning_runs??null,won:pf>pa,drawn:pf===pa}});
  }
  byGame[g.id]={originalGameSha256:hash(g),history,retrievedAt:capturedAt,source:'Stored final-game results · exact event/team IDs',notice:'Separate historical lookup of completed games before this matchup. These summaries were not frozen at lock and do not replace stored model evidence.',...(gap?{gap}:{})};
 }
 if(hash(raw)!==sourceHash)throw Error('Source payload changed');
 await writeFile(dir+`site-${sport}-stats.json`,JSON.stringify({sport,capturedAt,sourceRows:rows.length,byGame}));
 await writeFile(dir+`site-${sport}-stats-source.json`,JSON.stringify({teams:[...byId.values()],current,rows,capturedAt}));
 console.log(JSON.stringify({sport,games:snapshot.games.length,sourceRows:rows.length,bothSides:Object.values(byGame).filter(v=>Object.values(v.history).length===2&&Object.values(v.history).every(a=>a.length)).length,gaps:Object.values(byGame).filter(v=>v.gap).length}));
}
