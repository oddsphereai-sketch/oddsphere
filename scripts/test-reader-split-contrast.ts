import assert from "node:assert/strict";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import {REVIEW_SPORTS} from "../app/lab/components/daily-edge/reader/contracts";
import {readerSplitColor,readerTeamColorPair,splitColorDistance} from "../app/lab/components/daily-edge/reader/readerTeamColors";
import palettes from "../app/lab/components/daily-edge/reader/teamAlternateColors.json";
for(const colors of Object.values(palettes.alternates))for(const color of Object.values(colors))assert(/^#[A-F\d]{6}$/.test(color));
let pairs=0;
for(const sport of REVIEW_SPORTS)for(const color of ["#000000","#FFFFFF","#CE1141","#0C2340","#888888","#FFD700","#008877","#7700AA"]){
 const game=Object.freeze({awayTeam:"UNKNOWN-A",homeTeam:"UNKNOWN-H",awayTeamPrimaryColor:color,homeTeamPrimaryColor:color}) as DailyEdgeGameDto;
 const before=JSON.stringify(game),pair=readerTeamColorPair(game,sport);
 assert(/^#[A-F\d]{6}$/i.test(pair.away)&&/^#[A-F\d]{6}$/i.test(pair.home));
 assert(splitColorDistance(pair.away,pair.home)>=.28,`${sport}/${color}: same-color teams get distinct readable shades`);
 assert.deepEqual(readerTeamColorPair(game,sport),pair,"Color assignment cannot depend on selected market or provider row order");
 assert.equal(readerSplitColor(game,sport,"moneyline","home"),pair.home);
 assert.equal(readerSplitColor(game,sport,"total","over"),"#B99CF4");
 assert.equal(readerSplitColor(game,sport,"total","under"),"#70D0EF");
 assert.equal(readerSplitColor(game,sport,"moneyline","draw"),"#8E8799");
 assert.equal(JSON.stringify(game),before);pairs++;
}
const college=(sport:"cbb"|"cfb",id:string)=>Object.freeze({awayTeam:"EXAMPLE",homeTeam:"EXAMPLE",awayTeamPrimaryColor:"#C41230",homeTeamPrimaryColor:"#C41230",homeTeamLogo:`https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png`}) as DailyEdgeGameDto;
assert.equal(readerTeamColorPair(college("cfb","333"),"cfb").home,palettes.alternates.cfb["333"],"Use Alabama's verified alternate through its college identity");
assert.equal(readerTeamColorPair(college("cbb","275"),"cbb").home,palettes.alternates.cbb["275"],"Use Wisconsin's verified alternate through its college identity");
const navy=Object.freeze({awayTeam:"NYY",homeTeam:"TB"}) as DailyEdgeGameDto;
assert.equal(readerTeamColorPair(navy,"mlb").home,palettes.alternates.mlb.TB,"Near-matching navy teams use the home team's documented alternate");
const different=Object.freeze({awayTeam:"AWAY",homeTeam:"HOME",awayTeamPrimaryColor:"#FF6600",homeTeamPrimaryColor:"#0066CC"}) as DailyEdgeGameDto;
assert.deepEqual(readerTeamColorPair(different,"nfl"),{away:"#FF6600",home:"#0066CC"},"Distinct existing branding is preserved");
for(const sport of ["mlb","soccer","ucl"] as const)assert.equal(readerSplitColor(different,sport,"first_inning","yes"),"#B99CF4","Non-team outcomes never inherit a team palette");
console.log(`PASS split contrast: ${pairs} nine-sport identical-color cases, verified college/pro alternate identities, dark/white/unknown fallback, stable side assignment, non-team colors and immutable DTOs.`);
