/** Stored archive SELECTs only. Never calls a model, refresh, or paid provider. */
import {createClient} from "@supabase/supabase-js";
import {writeFile} from "node:fs/promises";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const origin=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
let requests=0;
const readOnly:typeof fetch=(input,init)=>{
 if(!["GET","HEAD"].includes((init?.method??"GET").toUpperCase())||new URL(String(input)).origin!==origin)throw Error("Offseason capture permits database SELECTs only");
 requests++;return fetch(input,{...init,signal:AbortSignal.timeout(20000)});
};
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{global:{fetch:readOnly},auth:{persistSession:false,autoRefreshToken:false}});
const audit=[];
for(const [sport,ids] of [["mlb",[172325,169376]],["wnba",[178579,169773]]] as const){
 const records=await db.from("prediction_records").select("id,game_id,market,pick,side,line_value,odds_american,model_probability,market_probability,edge,play_grade,no_bet,no_bet_reason,confidence,locked_at,snapshot_json").eq("sport",sport).in("game_id",[...ids]);
 const games=await db.from("games").select("*").eq("sport",sport).in("id",[...ids]);
 const teams=await db.from("teams").select("id,external_id,abbreviation,name,logo_url").eq("sport",sport);
 for(const [name,result] of [["records",records],["games",games],["teams",teams]] as const){if(result.error)throw Error(`${sport} ${name}: ${result.error.code}`);await writeFile(dir+`offseason-${sport}-${name}.json`,JSON.stringify(result.data));}
 const teamIds=[...new Set(games.data!.flatMap(game=>[game.away_team_id,game.home_team_id]))];
 const history=await db.from("games").select("id,external_id,sport,game_date,season,season_type,postseason,away_team_id,home_team_id,away_pitcher_id,home_pitcher_id,away_score,home_score,inning_scores,first_inning_runs,status").eq("sport",sport).eq("season",2026).lt("game_date","2026-11-01T00:00:00Z").or(`home_team_id.in.(${teamIds}),away_team_id.in.(${teamIds})`).order("game_date",{ascending:false}).limit(1000);
 if(history.error||history.data.length>=1000)throw Error(`${sport} history failed or exceeded bounded capture`);
 await writeFile(dir+`offseason-${sport}-history-source.json`,JSON.stringify({retrievedAt:new Date().toISOString(),rows:history.data}));
 if(sport==="mlb"){
  const pitcherIds=[...new Set(games.data!.flatMap(game=>[game.away_pitcher_id,game.home_pitcher_id]).filter(Boolean))];
  const pitchers=await db.from("players").select("id,external_id,sport,full_name,is_pitcher,throws").in("id",pitcherIds);
  if(pitchers.error)throw Error(`Pitcher identity read failed: ${pitchers.error.code}`);
  await writeFile(dir+"offseason-mlb-pitchers.json",JSON.stringify({retrievedAt:new Date().toISOString(),rows:pitchers.data}));
 }
 audit.push({sport,records:records.data!.length,games:games.data!.length,historicalRows:history.data.length});
}
const result={checkedAt:new Date().toISOString(),databaseRequests:requests,paidProviderRequests:0,writes:0,audit};
await writeFile(dir+"offseason-reader-capture-audit.json",JSON.stringify(result,null,2));console.log(JSON.stringify(result));
