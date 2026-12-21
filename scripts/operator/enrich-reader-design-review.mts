/** SELECT-only evidence packing for the private reader. No model/refresh/writer imports. */
import {createClient} from "@supabase/supabase-js";
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import type {ReviewDataset,ReviewSample} from "../../app/dev/reader-design-review/contracts";
import {cfbStatsGames} from "../../app/dev/reader-design-review/cfbStats";

const dir="ops-local/learning-lab/reader-design-review-20261220/";
const read=async(name:string)=>JSON.parse(await readFile(dir+name+".json","utf8"));
const hash=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const db=process.argv.includes("--offline")?null:createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
const dataset=await read("review") as ReviewDataset;
const before=dataset.sports.flatMap(s=>s.samples.map(sample=>({id:sample.id,game:hash(sample.game)})));
const cfbState=(await read("cfb-current-advanced-evidence"))[0].payload;
for(const sample of dataset.sports.find(s=>s.sport==="cfb")!.samples){
  if(sample.game.lockState!=="locked"&&cfbStatsGames(sample,cfbState,"away",5).length&&cfbStatsGames(sample,cfbState,"home",5).length)sample.cfbContext=cfbState;
}

const source=dataset.sports.find(s=>s.sport==="wnba")!;
const native=await read("wnba-native-archive");
const locks=await read("wnba-locked-evidence");
const games=await read("wnba-archive-games");
let teams=await read("wnba-archive-teams");
if(db){const result=await db.from("teams").select("id,abbreviation,name,external_id").eq("sport","wnba");if(result.error)throw Error(result.error.message);teams=result.data;await writeFile(dir+"wnba-history-teams.json",JSON.stringify(teams));}
else {try{teams=await read("wnba-history-teams");}catch{/* Exact numeric opponent IDs remain explicit when names are unavailable. */}}
for(const game of native.payload.games){
  const original=games.find((r:{external_id:number})=>r.external_id===game.external_id);
  if(!original)throw Error("WNBA archive identity missing");
  const records=locks.filter((r:{game_id:number})=>r.game_id===original.id);
  if(records.length!==3)throw Error("WNBA original lock incomplete");
  for(const row of records){
    const tuple=row.snapshot_json.decision_tuple;
    const key=row.market==="spread"?"first_inning":row.market;
    const m=game.markets[key];
    const score=row.snapshot_json.projected_score;
    const expectedPick=tuple.side==="home"?game.homeTeam:tuple.side==="away"?game.awayTeam:tuple.side==="over"?"Over":"Under";
    if(!m.pick?.startsWith(expectedPick)||m.line!==tuple.line||m.modelProb!==tuple.model_probability||m.gradePriceAmerican!==tuple.evaluated_price_american||m.verdict.label!==tuple.bet_grade||game.projected.away!==score.away||game.projected.home!==score.home||game.lockedAt!==row.locked_at)throw Error("WNBA native reader differs from original locked tuple; quarantine required");
  }
  const cutoff=records[0].locked_at;
  let historyRows;
  if(db){
    const ids=[original.away_team_id,original.home_team_id];
    const result=await db.from("games").select("id,game_date,home_team_id,away_team_id,home_score,away_score,status,season").eq("sport","wnba").eq("season",original.season).eq("status","final").lt("game_date",cutoff).neq("id",original.id).or(`home_team_id.in.(${ids}),away_team_id.in.(${ids})`).order("game_date",{ascending:false}).limit(100);
    if(result.error)throw Error(result.error.message);
    historyRows=result.data;
    await writeFile(dir+`wnba-history-${original.id}.json`,JSON.stringify(historyRows));
  }else historyRows=await read(`wnba-history-${original.id}`);
  const history:ReviewSample["history"]={};
  for(const side of ["away","home"] as const){
    const id=original[side+"_team_id"],abbr=game[side+"Team"];
    history[abbr]=historyRows.filter((r:{home_team_id:number;away_team_id:number})=>r.home_team_id===id||r.away_team_id===id).slice(0,10).filter((r:{home_score:unknown;away_score:unknown})=>typeof r.home_score==="number"&&typeof r.away_score==="number").map((r:{home_team_id:number;away_team_id:number;home_score:number;away_score:number;game_date:string})=>{
      const home=r.home_team_id===id,pf=home?r.home_score:r.away_score,pa=home?r.away_score:r.home_score;
      return {date:r.game_date,opponent:teams.find((t:{id:number})=>t.id===(home?r.away_team_id:r.home_team_id))?.abbreviation??`Team ${home?r.away_team_id:r.home_team_id}`,runsFor:pf,runsAgainst:pa,totalRuns:pf+pa,firstInningRuns:null,won:pf>pa};
    });
  }
  const sample:ReviewSample={id:game.id+"-native-archive",label:"Historical reader · lock tuple verified",game,asOf:native.retrievedAt,sourceKey:"Existing WNBA member reader · 2026-10-31 · original decision tuple verified",sourceGeneratedAt:native.retrievedAt,payloadSha256:hash(game),history,availability:null,originalRecords:records,historyNotice:`Recent-form values are a separate historical lookup from stored 2026 final scores, retrieved ${native.retrievedAt.slice(0,10)}. They were not stored at lock. No locked field is replaced.`};
  source.samples=source.samples.filter(s=>s.id!==sample.id).concat(sample);
}
source.gaps=["Native WNBA model supplies recent scoring/form, not advanced pace or rotation rows", "Historical availability and source-matched Kalshi receipts unavailable; no all-clear inferred"];
const mlbNative=await read("mlb-native-archive"),mlbLocks=await read("mlb-locked-evidence"),mlbGames=await read("mlb-archive-games");
const mismatch=mlbNative.payload.games.some((g:{external_id:number;projected:{away:number;home:number}})=>{
  const original=mlbGames.find((r:{external_id:number})=>r.external_id===g.external_id);
  return mlbLocks.filter((r:{game_id:number})=>r.game_id===original?.id).some((r:{snapshot_json:{predicted_scores_at_lock:{away:number;home:number}}})=>r.snapshot_json.predicted_scores_at_lock.away!==g.projected.away||r.snapshot_json.predicted_scores_at_lock.home!==g.projected.home);
});
if(mismatch)dataset.archiveQuarantine=[{sport:"mlb",reason:"Existing historical assembler returns a score that differs from original locked per-market scores. The assembled DTO is excluded. Original records below remain literal; no correction or replacement is published.",records:mlbLocks}];
for(const item of before){const sample=dataset.sports.flatMap(s=>s.samples).find(s=>s.id===item.id);if(!sample||hash(sample.game)!==item.game)throw Error("An original reader payload changed during evidence packing");}
await writeFile(dir+"review.json",JSON.stringify(dataset));
console.log(`Packed ${dataset.sports.find(s=>s.sport==="cfb")!.samples.filter(s=>s.cfbContext).length} eligible CFB advanced samples; ${source.samples.length} original-tuple-verified WNBA samples; MLB mismatched assembler quarantined=${mismatch}. Existing game payloads unchanged.`);
