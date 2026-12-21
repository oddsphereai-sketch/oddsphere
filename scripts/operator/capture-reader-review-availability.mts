/** Reuse the current reader's exact NHL collector and stored CFB reports.
 * Writes only ignored review files. No model/refresh/writer is imported. */
import {readFile,writeFile} from "node:fs/promises";
import {createClient} from "@supabase/supabase-js";
import {fetchEspnNhlSlateAvailability} from "../../lib/services/nhl/espnNhlAvailability";
import type {ReviewDataset} from "../../app/dev/reader-design-review/contracts";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const dataset=JSON.parse(await readFile(dir+"review.json","utf8")) as ReviewDataset;
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
const audit=[];
for(const sample of dataset.sports.find(s=>s.sport==="nhl")!.samples){
 if(sample.game.lockState==="locked"||Date.parse(sample.game.gameStartAt??"")<=Date.now())continue;
 const date=new Date(sample.game.gameStartAt!).toLocaleDateString("en-CA",{timeZone:"America/New_York"});
 const reports=await fetchEspnNhlSlateAvailability(date),retrievedAt=new Date().toISOString();
 await writeFile(dir+`nhl-availability-${date}.json`,JSON.stringify({retrievedAt,reports}));
 const matches=reports?.filter(r=>r.awayTeam===sample.game.awayTeam&&r.homeTeam===sample.game.homeTeam)??[];
 if(matches.length===1){sample.availability=matches[0];sample.availabilityRetrievedAt=retrievedAt;}
 audit.push({sport:"nhl",game:sample.id,retrievedAt,exactReports:matches.length,source:"Existing ESPN NHL reader collector"});
}
for(const sample of dataset.sports.find(s=>s.sport==="cfb")!.samples){
 if(sample.availability||sample.game.lockState==="locked")continue;
 const result=await db.from("cfb_forward_evidence_snapshots").select("captured_at,payload").eq("provider_game_id",String(sample.game.external_id)).lte("captured_at",sample.asOf).order("captured_at",{ascending:false}).limit(30);
 if(result.error)throw Error(result.error.message);
 const candidates=(result.data??[]).flatMap(row=>{const report=row.payload?.availability?.report;return report?.eventId===String(sample.game.external_id)&&report.awayTeam===sample.game.awayTeam&&report.homeTeam===sample.game.homeTeam&&report.teams?.length===2?[report]:[];});
 if(candidates.length)sample.availability=candidates[0];
 audit.push({sport:"cfb",game:sample.id,storedRows:result.data.length,exactReports:candidates.length,source:"Existing stored CFB availability history"});
}
await writeFile(dir+"availability-review.json",JSON.stringify(audit));
await writeFile(dir+"review.json",JSON.stringify(dataset));
console.log(JSON.stringify(audit));
