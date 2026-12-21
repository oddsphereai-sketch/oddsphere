/** Current-season CFB passing facts for the private preview; no model/writer imports. */
import {readFile,writeFile} from "node:fs/promises";
import {cfbProviderTeamMatches} from "../../lib/services/football/cfbProviderTeamIdentity";
import type {DailyEdgeGameDto} from "../../app/lab/lib/labTypes";
const dir="ops-local/learning-lab/reader-design-review-20261220/",key=process.env.BALLDONTLIE_API_KEY;
if(!key)throw Error("Load BALLDONTLIE_API_KEY from the canonical .env.local");
const raw=JSON.parse(await readFile(dir+"cfb-stored.json","utf8")),games=(raw.payload.fixture?.snapshot??raw.payload).games as DailyEdgeGameDto[];
const season=JSON.parse(await readFile(dir+"college-cfb-season-stats.json","utf8"));
const ids=new Set<number>();
for(const game of games){if(game.lockState!=="open"||game.lockedAt||Date.parse(game.gameStartAt??"")<=Date.now())continue;for(const side of ["away","home"] as const){const matched=season.rows.filter((row:{team:{id:number;full_name:string}})=>cfbProviderTeamMatches({observed:row.team.full_name,abbreviation:game[`${side}Team`],expectedName:game[`${side}TeamDisplayName`]}));if(matched.length===1)ids.add(matched[0].team.id);}}
const rows:unknown[]=[],seen=new Set<string>();let cursor:string|null=null,complete=false,requests=0;
for(let page=0;ids.size&&page<30;page++){
 const url=new URL("https://api.balldontlie.io/ncaaf/v1/player_season_stats");url.searchParams.set("season","2026");url.searchParams.set("per_page","100");for(const id of ids)url.searchParams.append("team_ids[]",String(id));if(cursor)url.searchParams.set("cursor",cursor);
 const response=await fetch(url,{headers:{Authorization:key},signal:AbortSignal.timeout(15000)});requests++;
 if(!response.ok)throw Error(`CFB player season stats returned HTTP ${response.status}`);
 const body=await response.json();if(!Array.isArray(body.data))throw Error("Invalid CFB player stats response");rows.push(...body.data);
 if(body.meta?.next_cursor===undefined||body.meta.next_cursor===null){complete=true;break;}cursor=String(body.meta.next_cursor);if(seen.has(cursor))throw Error("Repeated CFB passing cursor");seen.add(cursor);
}
const capture={retrievedAt:new Date().toISOString(),season:2026,complete,requestedTeamIds:[...ids],requests,rows};
const serialized=JSON.stringify(capture);if(serialized.includes(key))throw Error("Unexpected credential in provider payload");
await writeFile(dir+"college-cfb-player-season-stats.json",serialized);
console.log(JSON.stringify({teams:ids.size,requests,rows:rows.length,complete,quarterbacks:rows.filter(row=>{const r=row as {player?:{position_abbreviation?:string};passing_attempts?:number};return r.player?.position_abbreviation==="QB"&&(r.passing_attempts??0)>0;}).length}));
