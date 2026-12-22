/** Read-only source/entitlement check; local artifacts only, no model/writer imports. */
import {createClient} from "@supabase/supabase-js";
import {readFile,writeFile} from "node:fs/promises";
import {fetchNbaBdlTeamFeatureSnapshot} from "../../lib/services/nba/balldontlieNbaGoat";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const ro:typeof fetch=(input,init)=>{if(!["GET","HEAD"].includes((init?.method??"GET").toUpperCase()))throw Error("Read-only stat probe");return fetch(input,{...init,signal:init?.signal??AbortSignal.timeout(15000)})};
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{global:{fetch:ro},auth:{persistSession:false,autoRefreshToken:false}});
const report:{checkedAt:string;checks:unknown[]}={checkedAt:new Date().toISOString(),checks:[]};
const batches=await db.from("nba_stat_capture_batches").select("id,season,season_type,as_of_date,status,completed_at").eq("status","complete").order("as_of_date",{ascending:false}).limit(2);
report.checks.push({source:"Stored NBA advanced captures",accessible:!batches.error,batches:batches.data??[],errorCode:batches.error?.code});
try{
 const snapshot=await fetchNbaBdlTeamFeatureSnapshot({season:2026,seasonType:"regular",manifest:[{category:"general",type:"advanced",researchRole:"core"}],maxPagesPerFeature:2,fetchImpl:ro});
 await writeFile(dir+"nba-season-advanced-display.json",JSON.stringify(snapshot));
 report.checks.push({source:"Existing BALLDONTLIE NBA advanced endpoint",accessible:true,observations:snapshot.observations.length,fields:Object.keys(snapshot.observations[0]?.stats??{})});
}catch(error){report.checks.push({source:"Existing BALLDONTLIE NBA advanced endpoint",accessible:false,status:String(error).match(/HTTP (\d+)/)?.[1]??"request_failed"})}
const cfb=JSON.parse(await readFile(dir+"cfb-stored.json","utf8"));const games=(cfb.payload.fixture?.snapshot??cfb.payload).games;
const reports=await db.from("cfb_forward_evidence_snapshots").select("provider_game_id,captured_at,report:payload->availability->report").in("provider_game_id",games.map((g:{external_id:number})=>String(g.external_id))).not("payload->availability->report","is",null).order("captured_at",{ascending:false}).limit(100);
await writeFile(dir+"cfb-reader-stored-reports.json",JSON.stringify(reports.data??[]));
report.checks.push({source:"Existing stored CFB availability history",accessible:!reports.error,rowsScanned:reports.data?.length??0,usableReports:reports.data?.filter(row=>{const report=row.report;return report&&typeof report==="object"&&!Array.isArray(report)&&Array.isArray(report.teams)&&report.teams.length===2}).length??0,exhaustive:false,errorCode:reports.error?.code});
try{const r=await ro("https://site.api.espn.com/apis/site/v2/sports/football/college-football/news?limit=100");report.checks.push({source:"Existing ESPN CFB injury-news fallback",accessible:r.ok,status:r.status,completeInjuryWire:false});}catch{report.checks.push({source:"Existing ESPN CFB injury-news fallback",accessible:false,status:"request_failed"})}
const nfl=new URL("https://api.balldontlie.io/nfl/v1/games");nfl.searchParams.append("seasons[]","2026");nfl.searchParams.append("season_type[]","2");nfl.searchParams.append("weeks[]","15");nfl.searchParams.set("per_page","100");
try{const r=await ro(nfl,{headers:{Authorization:process.env.BALLDONTLIE_API_KEY!,accept:"application/json"}});const body=r.ok?await r.json():null;await writeFile(dir+"nfl-week15-access-check.json",JSON.stringify(body));report.checks.push({source:"Existing NFL current-season results endpoint",accessible:r.ok,status:r.status,week15Rows:body?.data?.length??0,finals:body?.data?.filter((g:{status:string})=>/final/i.test(g.status)).length??0});}catch{report.checks.push({source:"Existing NFL current-season results endpoint",accessible:false,status:"request_failed"})}
await writeFile(dir+"stat-access-probe.json",JSON.stringify(report,null,2));console.log(JSON.stringify(report));
