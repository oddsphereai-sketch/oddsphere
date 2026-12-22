import assert from 'node:assert/strict';
import {resolveNflAvailabilityAdjustedQuarterbackDepth}from'../lib/services/football/nflR6MoneylineShadow';
import {mergeNflAvailabilityWithPrior,__BALLDONTLIE_NFL_AVAILABILITY_TEST__ as normalize}from'../lib/services/football/balldontlieNflAvailability';
import {isNflPracticeParticipation,isExplicitNflGameDesignation}from'../lib/services/football/nflAvailabilitySemantics';
import type{NflForwardTeamDepthSnapshot}from'../lib/services/football/nflForwardEvidence';
import type{DailyEdgeGameAvailability}from'../lib/services/dailyEdge/gameAvailability';
const at='2026-12-22T17:15:00.000Z',old='2026-12-22T05:06:09.521Z';
const starter={playerId:'279890',name:'Joe Milton III',position:'QB',depth:'1',depthRank:1,injuryStatus:'D',explicitStarter:false};
const backup={...starter,playerId:'279805',name:'Tanner McKee',depth:'2',depthRank:2,injuryStatus:null};
const depth:NflForwardTeamDepthSnapshot={provider:'balldontlie',team:'PHI',capturedAt:old,sourceSnapshotId:'original',starterStatus:'projected',expectedStartingQuarterback:starter,quarterbackDepth:[starter,backup],roster:[starter,backup]};
const report=(status:string,reportedAt=at):DailyEdgeGameAvailability=>({eventId:'1392440',awayTeam:'HOU',homeTeam:'PHI',source:'BALLDONTLIE',sourceLabel:'Exact report',sourceUrl:null,reportUpdatedAt:reportedAt,teams:[{abbreviation:'HOU',teamName:'Houston Texans',players:[]},{abbreviation:'PHI',teamName:'Philadelphia Eagles',players:[{name:starter.name,status,detail:'Ankle',position:'QB',reportedAt}]}]});
const bytes=JSON.stringify(depth);
for(const practice of ['Did Not Participate','did_not_participate','DNP','Limited','limited participation','Full','Full practice','FP']){
 assert(isNflPracticeParticipation(practice));assert(!isExplicitNflGameDesignation(practice));
 const input=report(practice),before=JSON.stringify(input),fixed=resolveNflAvailabilityAdjustedQuarterbackDepth(depth,input);
 assert.equal(fixed.expectedStartingQuarterback?.playerId,backup.playerId,'practice does not clear roster Doubtful');
 assert.equal(fixed.starterStatus,'projected');assert.equal(JSON.stringify(input),before);
 const healthy={...depth,expectedStartingQuarterback:{...starter,injuryStatus:null},quarterbackDepth:[{...starter,injuryStatus:null},backup]};
 assert.equal(resolveNflAvailabilityAdjustedQuarterbackDepth(healthy,input).expectedStartingQuarterback?.playerId,starter.playerId,'practice alone never excludes a healthy starter');
 const prior=report('Out',old),merged=mergeNflAvailabilityWithPrior(input,prior)!;
 assert.equal(merged.teams[1].players[0].status,'Out');assert.equal(merged.teams[1].players[0].reportedAt,old,'do not refresh the original designation clock');
 assert.equal(merged.teams[1].players[0].practiceParticipation,practice);assert.equal(merged.teams[1].players[0].practiceReportedAt,at);
}
for(const status of ['Questionable','Available','Active']){
 assert(isExplicitNflGameDesignation(status));
 assert.equal(resolveNflAvailabilityAdjustedQuarterbackDepth(depth,report(status)).expectedStartingQuarterback?.playerId,starter.playerId,'a real newer designation supports the paired return/promotion path');
 assert.equal(resolveNflAvailabilityAdjustedQuarterbackDepth(depth,report(status,'2026-12-21T23:00:00Z')).expectedStartingQuarterback?.playerId,backup.playerId,'older designation cannot clear a newer unavailable roster');
}
const clearance={...report('Did Not Participate'),playerClearances:[{teamAbbreviation:'PHI',name:starter.name,reportedAt:'2026-12-22T17:16:00Z'}]};
assert.equal(resolveNflAvailabilityAdjustedQuarterbackDepth(depth,clearance).expectedStartingQuarterback?.playerId,starter.playerId);
assert.equal(mergeNflAvailabilityWithPrior(clearance,report('Out',old))!.teams[1].players.length,0,'positive exact-player clearance releases prior Out');
const unrelated={...clearance,playerClearances:[{teamAbbreviation:'HOU',name:starter.name,reportedAt:'2026-12-22T17:16:00Z'}]};
assert.equal(resolveNflAvailabilityAdjustedQuarterbackDepth(depth,unrelated).expectedStartingQuarterback?.playerId,backup.playerId);
const noBackup={...depth,quarterbackDepth:[starter,{...backup,injuryStatus:'O'}]};
assert.equal(resolveNflAvailabilityAdjustedQuarterbackDepth(noBackup,report('Limited')).expectedStartingQuarterback,null,'a practicing Out backup is still unavailable');
const raw={game_id:1392440,player:{id:279890,first_name:'Joe',last_name:'Milton III'},team:{abbreviation:'PHI'},practice_reports:[{date:'2026-12-22',status:'full'}],game_status:null,injury:null,active:null,updated_at:at};
const normalized=normalize.normalizeNflDesignationGames([raw],[{id:'1392440',awayTeam:'HOU',homeTeam:'PHI'}])[0];
assert.equal(normalized.playerClearances?.length,0,'full participation alone is not game clearance');
const active=normalize.normalizeNflDesignationGames([{...raw,active:true}],[{id:'1392440',awayTeam:'HOU',homeTeam:'PHI'}])[0];
assert.equal(active.playerClearances?.length,1,'explicit provider active status remains a positive clearance');
assert.equal(JSON.stringify(depth),bytes,'provider roster/order/status/identity stay unchanged');
console.log('PASS practice/designation separation: unavailable starter and backup, healthy DNP, explicit newer/older designation, exact-player return, preserved status clocks/practice facts and no source mutation.');
