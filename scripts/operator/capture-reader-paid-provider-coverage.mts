/** GET-only paid-provider verification. Saves ignored local reader evidence; no writers/models. */
import {createClient} from "@supabase/supabase-js";
import {readFile,writeFile} from "node:fs/promises";
import {PlaybookClient} from "../../lib/providers/playbook/playbookClient";
import {fetchBdlNhlRosters,fetchBdlNhlTeamMetrics} from "../../lib/providers/nhl/_ballDontLieNhlClient";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const key=process.env.BALLDONTLIE_API_KEY!;
const get:typeof fetch=(i,o)=>{if(!['GET','HEAD'].includes((o?.method??'GET').toUpperCase()))throw Error('GET-only provider review');return fetch(i,{...o,signal:o?.signal??AbortSignal.timeout(15000)})};
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{global:{fetch:get},auth:{persistSession:false,autoRefreshToken:false}});
const audit:{checkedAt:string;checks:unknown[]}={checkedAt:new Date().toISOString(),checks:[]};
async function capture(label:string,url:string,authKey=key){try{const r=await get(url,{headers:{Authorization:authKey,accept:'application/json'}});const body=r.ok?await r.json():null;audit.checks.push({label,status:r.status,rows:Array.isArray(body?.data)?body.data.length:null,nextCursor:body?.meta?.next_cursor??null});if(body)await writeFile(dir+label+'.json',JSON.stringify({retrievedAt:new Date().toISOString(),body}));return body}catch{audit.checks.push({label,status:'request_failed'});return null}}
const nhlRaw=JSON.parse(await readFile(dir+'nhl-stored.json','utf8')),games=nhlRaw.payload.games;
const teams=[...new Set(games.flatMap((g:{awayTeam:string;homeTeam:string})=>[g.awayTeam,g.homeTeam]))] as string[];
const rosters=await fetchBdlNhlRosters(2026,teams,key);await writeFile(dir+'nhl-paid-rosters.json',JSON.stringify(Object.fromEntries(rosters)));
audit.checks.push({label:'BDL NHL current-season rosters',status:200,teams:rosters.size,goalies:[...rosters.values()].flat().filter(p=>p.positionCode==='G').length});
await capture('nhl-paid-injuries','https://api.balldontlie.io/nhl/v1/player_injuries?per_page=100');
await capture('nhl-paid-lineups','https://api.balldontlie.io/nhl/v1/projected_lineups?dates[]=2026-12-21&season=2026&per_page=100');
const goalieDb=await db.from('nhl_goalie_stats').select('player_external_id,player_name,team_abbr,season,season_type,situation,games_played,ice_time,x_goals,goals,shots_against,saves,fetched_at').eq('season',2026).eq('season_type','regular').eq('situation','all');
audit.checks.push({label:'Stored MoneyPuck current-season goalie stats',status:goalieDb.error?.code??200,rows:goalieDb.data?.length??0});await writeFile(dir+'nhl-stored-goalie-stats.json',JSON.stringify(goalieDb.data??[]));
const published=JSON.parse(await readFile(dir+'nhl-availability-2026-12-21.json','utf8'));
const norm=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const profiles=[];
for(const report of published.reports)for(const goalie of report.publishedGoalies??[]){const matches=rosters.get(goalie.team)?.filter(p=>p.positionCode==='G'&&norm(p.fullName)===norm(goalie.name))??[];if(matches.length!==1){audit.checks.push({label:'Published goalie identity match',team:goalie.team,name:goalie.name,matches:matches.length});continue}const p=matches[0];const body=await capture('nhl-paid-goalie-'+p.id,`https://api.balldontlie.io/nhl/v1/players/${p.id}/season_stats?season=2026&postseason=false`);if(body)profiles.push({player:p,published:goalie,stats:body.data})}
try{const metrics=await fetchBdlNhlTeamMetrics(2026,key);await writeFile(dir+'nhl-paid-team-metrics.json',JSON.stringify({retrievedAt:new Date().toISOString(),season:2026,teams:Object.fromEntries(metrics)}));audit.checks.push({label:'BDL NHL season team metrics',status:200,teams:metrics.size})}catch(error){audit.checks.push({label:'BDL NHL season team metrics',status:String(error).match(/HTTP (\d+)/)?.[1]??'request_failed'})}
await writeFile(dir+'nhl-paid-goalie-profiles.json',JSON.stringify({retrievedAt:new Date().toISOString(),season:2026,profiles}));
if(process.env.PLAYBOOK_API_KEY){const pb=new PlaybookClient(process.env.PLAYBOOK_API_KEY,{timeoutMs:15000});for(const league of ['nhl','ncaaf','ncaab']){try{const r=await pb.injuries(league);await writeFile(dir+'paid-'+league+'-injuries.json',JSON.stringify({retrievedAt:new Date().toISOString(),body:r.body}));audit.checks.push({label:'Playbook '+league+' injuries',status:r.status,teams:r.body.data?.length??0,players:r.body.data?.reduce((n,r)=>n+(r.players?.length??0),0)??0})}catch(error){audit.checks.push({label:'Playbook '+league+' injuries',status:(error as {status?:number}).status??'request_failed'})}}}else audit.checks.push({label:'Playbook injury feeds',status:'credential_not_configured'});
if(process.env.SPORTSDATAIO_CFB_API_KEY){const r=await get('https://api.sportsdata.io/v3/cfb/scores/json/InjuredPlayers',{headers:{'Ocp-Apim-Subscription-Key':process.env.SPORTSDATAIO_CFB_API_KEY}});const body=r.ok?await r.json():null;if(body)await writeFile(dir+'paid-cfb-sdio-injuries.json',JSON.stringify({retrievedAt:new Date().toISOString(),body}));audit.checks.push({label:'SportsDataIO CFB injuries',status:r.status,rows:Array.isArray(body)?body.length:null})}else audit.checks.push({label:'SportsDataIO CFB injuries',status:'credential_not_configured'});
await writeFile(dir+'paid-provider-coverage.json',JSON.stringify(audit,null,2));console.log(JSON.stringify(audit));
