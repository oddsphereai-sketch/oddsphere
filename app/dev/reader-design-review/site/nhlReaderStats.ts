import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import type {ReviewSample} from "../contracts";
export type NhlReaderStats={retrievedAt:string;season:number;goalies:Array<{team:string;name:string;playerId:number;status:"expected"|"confirmed";injuryStatus?:string;metrics:Array<{label:string;value:string;note?:string}>}>;teamRows:Array<{label:string;away:string;home:string}>;availability:NonNullable<ReviewSample["availability"]>};
type Profile={player:{id:number;fullName:string;positionCode:string;team:string};published:{team:string;name:string;status:"expected"|"confirmed"};stats:Array<{name:string;value:number}>};
type Capture={retrievedAt:string;season:number;profiles:Profile[]};
type Injured={player:{id:number;full_name:string;position_code?:string;teams?:Array<{tricode:string;season:number}>};status:string;injury_type?:string;comment?:string;return_date?:string};
type TeamCapture={season:number;retrievedAt:string;teams:Record<string,{[key:string]:number|string|null}>};
type MoneyPuck={player_name:string;team_abbr:string;season:number;season_type:string;situation:string;games_played:number|null;fetched_at:string;ice_time:number|null;x_goals:number|null;goals:number|null};
export const goalieName=(name:string)=>name.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
/** Read-only current context. Published starter status never comes from roster order or GP. */
export function nhlReaderStats(game:DailyEdgeGameDto,capture:Capture,injuries:{retrievedAt:string;body:{data:Injured[]}},teams:TeamCapture,moneyPuck:MoneyPuck[]):NhlReaderStats|undefined {
 if(game.sport!=="nhl"||game.lockState!=="open"||game.lockedAt!==null)return;
 const start=Date.parse(game.gameStartAt??"");
 if(!Number.isFinite(start)||[capture.retrievedAt,injuries.retrievedAt,teams.retrievedAt].some(at=>!Number.isFinite(Date.parse(at))||Date.parse(at)>=start))return;
 const anchor=new Date(start),season=anchor.getUTCMonth()>=8?anchor.getUTCFullYear():anchor.getUTCFullYear()-1;
 if(capture.season!==season)return;
 const sides=[game.awayTeam,game.homeTeam];
 const goalies=sides.flatMap(team=>{
  const profiles=capture.profiles.filter(p=>p.published.team===team&&p.player.team===team&&p.player.positionCode==='G'&&goalieName(p.player.fullName)===goalieName(p.published.name));
  if(profiles.length!==1||!goalieName(profiles[0].player.fullName)||!["expected","confirmed"].includes(profiles[0].published.status))return [];
  const p=profiles[0],value=(name:string)=>{const rows=p.stats.filter(s=>s.name===name);return rows.length===1&&finite(rows[0].value)&&rows[0].value>=0?rows[0].value:null};
  const gp=value('games_played'),sv=value('save_pct'),gaa=value('goals_against_average'),wins=value('wins'),losses=value('losses'),ot=value('ot_losses');
  const metrics:Array<{label:string;value:string;note?:string}>=[];
  if(gp!==null)metrics.push({label:'Games',value:String(gp)});
  if(gp&&sv!==null&&sv<=1)metrics.push({label:'Save percentage',value:`${(sv*100).toFixed(1)}%`});
  if(gp&&gaa!==null)metrics.push({label:'Goals against average',value:gaa.toFixed(2)});
  if(wins!==null&&losses!==null&&ot!==null)metrics.push({label:'Record · W–L–OT',value:`${wins}–${losses}–${ot}`});
  for(const [key,label]of [['games_started','Starts'],['shutouts','Shutouts']]as const){const v=value(key);if(v!==null)metrics.push({label,value:String(v)})}
  const mp=moneyPuck.filter(row=>row.season===capture.season&&row.season_type==='regular'&&row.situation==='all'&&Number.isFinite(Date.parse(row.fetched_at))&&Date.parse(row.fetched_at)<start&&row.team_abbr===team&&goalieName(row.player_name)===goalieName(p.player.fullName));
  if(mp.length===1&&finite(mp[0].ice_time)&&mp[0].ice_time>0&&finite(mp[0].x_goals)&&mp[0].x_goals>=0&&finite(mp[0].goals)&&mp[0].goals>=0){
   const per60=(mp[0].x_goals-mp[0].goals)*3600/mp[0].ice_time;
   metrics.push({label:'Goals saved above expected / 60',value:`${per60>0?'+':''}${per60.toFixed(2)}`,note:`MoneyPuck · all situations${mp[0].games_played!==null?` · ${mp[0].games_played} games`:''}`});
  }
  const injury=injuries.body.data.find(row=>row.player.id===p.player.id);
  return [{team,name:p.published.name,playerId:p.player.id,status:p.published.status,...(injury?{injuryStatus:injury.status}:{}),metrics}];
 });
 const teamRows=teams.season===capture.season?([['goalsForPerGame','Goals scored / game',false],['goalsAgainstPerGame','Goals allowed / game',false],['shotsForPerGame','Shots for / game',false],['shotsAgainstPerGame','Shots against / game',false],['powerPlayPct','Power-play conversion',true],['penaltyKillPct','Penalty-kill success',true]]as const).map(([key,label,percent])=>{const values=sides.map(team=>{const value=teams.teams[team]?.[key];return finite(value)&&value>=0&&(!percent||value<=1)?percent?`${(value*100).toFixed(1)}%`:value.toFixed(1):''});return {label,away:values[0],home:values[1]}}).filter(row=>row.away||row.home):[];
 const availability:NonNullable<ReviewSample["availability"]>={eventId:String(game.external_id),awayTeam:game.awayTeam,homeTeam:game.homeTeam,source:'BALLDONTLIE',sourceLabel:'BALLDONTLIE · current NHL injury report',sourceUrl:'https://nhl.balldontlie.io/#player-injuries',reportUpdatedAt:null,teams:sides.map(team=>({abbreviation:team,teamName:team,players:injuries.body.data.filter(row=>{const membership=row.player.teams?.filter(t=>t.season===capture.season)??[];return membership.length===1&&membership[0].tricode===team}).map(row=>({name:row.player.full_name,status:row.status,detail:[row.injury_type,row.comment,row.return_date?`Expected return ${row.return_date}`:null].filter(Boolean).join(' · ')||null,position:row.player.position_code??null,reportedAt:null}))}))};
 return {retrievedAt:capture.retrievedAt,season:capture.season,goalies,teamRows,availability};
}
