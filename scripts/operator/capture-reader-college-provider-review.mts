/** Private reader investigation. Reads providers, writes ignored local evidence only. */
import {readFile, writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {PlaybookClient} from "../../lib/providers/playbook/playbookClient";
import {fetchCfbOfficialConferenceAvailability} from "../../lib/services/football/cfbOfficialConferenceAvailability";
import {fetchCfbEspnInjuryNewsAvailability} from "../../lib/services/football/cfbEspnInjuryNewsAvailability";
import {cfbProviderTeamMatches} from "../../lib/services/football/cfbProviderTeamIdentity";
import {NCAAF_FBS_CONFERENCE_IDS,type NcaafGame} from "../../lib/services/football/balldontlieNcaafSlate";
import type {DailyEdgeGameDto} from "../../app/lab/lib/labTypes";

const dir="ops-local/learning-lab/reader-design-review-20261220/";
const now=new Date().toISOString();
for(const name of ["PLAYBOOK_API_KEY","BALLDONTLIE_API_KEY"])if(!process.env[name]?.trim())throw Error(`${name} is required: load the canonical .env.local; do not silently substitute cached deployment credentials.`);
const keys=[process.env.PLAYBOOK_API_KEY,process.env.BALLDONTLIE_API_KEY].filter((v):v is string=>!!v);
function safe(value:unknown):string {let text=JSON.stringify(value);for(const key of keys)text=text.split(key).join("[redacted]");return text;}
async function save(name:string,value:unknown){await writeFile(dir+name+".json",safe(value));}
const audit:{checkedAt:string;checks:unknown[]}={checkedAt:now,checks:[]};
const read=async(sport:string)=>{const raw=JSON.parse(await readFile(dir+sport+"-stored.json","utf8"));return (raw.payload.fixture?.snapshot??raw.payload).games as DailyEdgeGameDto[];};
// The direct raw method intentionally tests the legacy football alias without
// changing the shared production client's documented CFB normalization.
if(process.env.PLAYBOOK_API_KEY){
 const client=new PlaybookClient(process.env.PLAYBOOK_API_KEY,{timeoutMs:15000});
 for(const [endpoint,league,extra] of [["injuries","NCAAF",{}],["injuries","CBB",{}],["teams","CFB",{injuries:"true"}],["teams","NCAAB",{injuries:"true"}]] as const){
  try{const r=await client.get<Record<string,unknown>>("/v1/"+endpoint,{league,...extra});await save(`college-playbook-${endpoint}-${league.toLowerCase()}`,{retrievedAt:new Date().toISOString(),body:r.body});audit.checks.push({source:"Playbook",endpoint,league,status:r.status,topLevelFields:Object.keys(r.body),rows:Array.isArray(r.body.data)?r.body.data.length:null,includeInjuries:r.body.includeInjuries??null});}
  catch(e){const error=e as {status?:number;bodyPreview?:string};audit.checks.push({source:"Playbook",endpoint,league,status:error.status??"request_failed",message:error.bodyPreview});}
 }
}
for(const [sport,league] of [["cfb","ncaaf"],["cbb","ncaab"]] as const){
 if(!process.env.BALLDONTLIE_API_KEY)continue;
 const rows:unknown[]=[],seen=new Set<string>();let cursor:string|null=null,complete=false;
 for(let page=0;page<6;page++){
  const url=new URL(`https://api.balldontlie.io/${league}/v1/team_season_stats`);url.searchParams.set("season","2026");url.searchParams.set("per_page","100");if(cursor)url.searchParams.set("cursor",cursor);
  const response=await fetch(url,{headers:{Authorization:process.env.BALLDONTLIE_API_KEY},signal:AbortSignal.timeout(15000)});
  if(!response.ok){audit.checks.push({source:"BALLDONTLIE",sport,endpoint:"team_season_stats",status:response.status,page});break;}
  const body=await response.json();if(!Array.isArray(body.data))throw Error("Invalid team season response");rows.push(...body.data);
  const next=body.meta?.next_cursor;if(next===null||next===undefined){complete=true;break;}cursor=String(next);if(seen.has(cursor))throw Error("Repeated provider cursor");seen.add(cursor);
 }
 await save(`college-${sport}-season-stats`,{retrievedAt:new Date().toISOString(),season:2026,complete,rows});
 audit.checks.push({source:"BALLDONTLIE",sport,endpoint:"team_season_stats",rows:rows.length,complete,fields:Object.keys((rows[0]??{}) as object)});
}
// Source team IDs come from the paid response; both identities must match the
// original DTO's full names/registered aliases, never an abbreviation alone.
const original=await read("cfb");
const season=JSON.parse(await readFile(dir+"college-cfb-season-stats.json","utf8"));
const teamRows=season.rows as Array<{team:{id:number;full_name:string;abbreviation:string;conference?:string|number}}>;
const games:NcaafGame[]=original.flatMap(g=>{
 if(g.lockState!=="open"||g.lockedAt||Date.parse(g.gameStartAt??"")<=Date.parse(now))return [];
 const teams=(["away","home"] as const).map(side=>teamRows.filter(row=>cfbProviderTeamMatches({observed:row.team.full_name,abbreviation:g[`${side}Team`],expectedName:g[`${side}TeamDisplayName`]})));
 if(teams.some(rows=>rows.length!==1))return [];
 const team=(i:number,side:"away"|"home")=>({id:teams[i][0].team.id,conferenceId:Number(teams[i][0].team.conference)||null,abbreviation:g[`${side}Team`],name:g[`${side}TeamDisplayName`]??teams[i][0].team.full_name,fbs:NCAAF_FBS_CONFERENCE_IDS.has(Number(teams[i][0].team.conference))});
 return [{providerGameId:String(g.external_id),providerWeek:0,season:2026,scheduledStart:g.gameStartAt!,status:"scheduled",awayScore:null,homeScore:null,away:team(0,"away"),home:team(1,"home")}];
});
for(const [label,run] of [["official-conference",()=>fetchCfbOfficialConferenceAvailability({games,capturedAt:now})],["public-injury-news",()=>fetchCfbEspnInjuryNewsAvailability({games,capturedAt:now})]] as const){
 try{const result=await run();await save("college-cfb-"+label,{retrievedAt:new Date().toISOString(),originalGamesSha256:createHash("sha256").update(JSON.stringify(original)).digest("hex"),result});audit.checks.push({source:label,sport:"cfb",eligibleExactGames:games.length,requests:result.requests,reports:Object.keys(result.reportsByGame).length,...("failures"in result?{failures:result.failures}:{articlesRead:result.articlesRead,acceptedPlayers:result.acceptedPlayers})});}
 catch{audit.checks.push({source:label,sport:"cfb",status:"request_failed"});}
}
const captures:unknown[]=[];
for(const conference of ["ACC","SEC"]){
 try{
  const response=await fetch("https://app.hdintelligence.com/api/get-publish-public",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sport:"Men's Basketball",organization:conference,conference}),signal:AbortSignal.timeout(15000)});
  const body=response.ok?await response.json():null;
  // SEC's published iframe has moved to par.hdintelligence-app.com. This is
  // a legacy-source check, not proof that the current SEC report is empty.
  captures.push({source:conference,sourceStatus:conference==="SEC"?"legacy_api_not_current_embed_certification":"published_ACC_feed",status:response.status,body});
  audit.checks.push({source:`CBB ${conference} HDI`,status:response.status,fields:body?Object.keys(body):[],currentEmbedCertified:conference==="ACC"});
 }catch{audit.checks.push({source:`CBB ${conference} HDI`,status:"request_failed"});}
}
for(const [sport,path] of [["cfb","football/college-football"],["cbb","basketball/mens-college-basketball"]]){
 try{
  const response=await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/injuries`,{signal:AbortSignal.timeout(15000)});
  const body=response.ok?await response.json():null;
  captures.push({source:"ESPN",sport,status:response.status,body});
  const dates=(body?.injuries??[]).flatMap((team:{injuries?:Array<{date?:string}>})=>(team.injuries??[]).map(player=>player.date));
  audit.checks.push({source:"ESPN college injury feed",sport,status:response.status,teamGroups:body?.injuries?.length??0,individualReportDates:dates});
 }catch{audit.checks.push({source:"ESPN college injury feed",sport,status:"request_failed"});}
}
await save("college-public-injury-review",{retrievedAt:new Date().toISOString(),captures});
await save("college-provider-review",audit);console.log(safe(audit));
