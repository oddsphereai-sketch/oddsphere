import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildNbaPointInTimeFeatures, type NbaHistoricalGame, type NbaHistoricalPlayerBox } from "../lib/services/nba/nbaPointInTimeFeatures";
import { scoreNbaPaceOvertimeSource, assertNbaPaceOvertimeSourceReceipt } from "../lib/automodel/nba/nbaPaceOvertimeSource";
import { predictNbaPaceOvertimeTotal } from "../lib/automodel/nba/nbaPaceOvertimeTotal";
import { NBA_PACE_OVERTIME_TOTAL_HEAD as head } from "../lib/services/nba/nbaPaceOvertimeTotalFeedback";
import { assertNbaPaceOvertimeTotalMember } from "../lib/services/nba/nbaPaceOvertimeTotalMember";
import { computeNbaMarketProbabilities } from "../lib/automodel/nba/nbaDistribution";
import type { NbaDailyEdgeGameDto } from "../lib/services/nba/buildNbaDailyEdgeDto";

const fixture = JSON.parse(readFileSync("scripts/fixtures/nba-pace-overtime-r5.json", "utf8"));
for (const f of fixture) {
  const source = scoreNbaPaceOvertimeSource(f.row,f.rawTotal);
  assert(Math.abs(source.sourceTotal-f.expectedSource.sourceTotal)<1e-10);
  const result = predictNbaPaceOvertimeTotal({head,state:f.state,baseTotal:f.baseTotal,referenceMean:f.referenceMean,
    referenceFairOver:f.fairOver,evaluatedAt:f.evaluatedAt,source,mode:"shadow_past"});
  assert(Math.abs(result.mean-f.expectedMean)<1e-10);
  assert(Math.abs(result.variance-f.expectedVariance)<1e-10);
  const mutated = {...f.row,target_total:900,target_home_win:1,target_home_margin:80};
  assert.deepEqual(scoreNbaPaceOvertimeSource(mutated,f.rawTotal),source,"target labels never enter a predictor");
  for (const bad of [{...source,headHash:"f".repeat(64)},{...source,sourceDelta:source.sourceDelta+1},
    {...source,gameId:-1},{...source,featureCutoff:"invalid"},{...source,overtimeProbability:1}]) {
    assert.throws(()=>assertNbaPaceOvertimeSourceReceipt(bad,f.evaluatedAt));
  }
  assert.throws(()=>scoreNbaPaceOvertimeSource({...f.row,elo_home_win_probability:null},f.rawTotal));
  assert.throws(()=>scoreNbaPaceOvertimeSource({...f.row,home_regulationPace_5:Infinity},f.rawTotal));
  assert.throws(()=>predictNbaPaceOvertimeTotal({head,state:f.state,baseTotal:f.baseTotal,referenceMean:f.referenceMean,
    referenceFairOver:f.fairOver,evaluatedAt:f.evaluatedAt,source}),/not yet available/);
}

// A target's realized overtime/minutes can affect later games, never itself.
const games: NbaHistoricalGame[] = [1,2,3].map(id=>({gameId:id,season:2026,startTime:`2026-12-${10+id}T00:00:00Z`,
  homeTeamId:1,awayTeamId:2,homeTeam:"ATL",awayTeam:"BOS",homeScore:110,awayScore:100}));
const boxes: NbaHistoricalPlayerBox[] = games.flatMap(g=>[1,2].map(teamId=>({rowId:g.gameId*10+teamId,gameId:g.gameId,
  teamId,playerId:teamId,minutes:240,fgm:40,fga:85,fg3m:10,fg3a:30,ftm:20,fta:25,oreb:10,dreb:30,ast:20,stl:5,blk:5,turnover:12,pf:15,
  points:teamId===1?110:100,plusMinus:teamId===1?10:-10})));
const original = buildNbaPointInTimeFeatures({games,boxes});
const changed = buildNbaPointInTimeFeatures({games,boxes:boxes.map(b=>b.gameId===2?{...b,minutes:265}:b)});
assert.deepEqual(changed[1],original[1],"own minutes/OT unavailable until after the original pregame row");
assert.equal(changed[2].home_pace_5,original[2].home_pace_5,"legacy pace units remain literal");
assert.notEqual(changed[2].home_regulationPace_5,original[2].home_regulationPace_5,"later regulation pace learns true elapsed minutes");
assert(Math.abs(Number(changed[2].home_regulationPace_5) / Number(original[2].home_pace_5) - (1+240/265)/2)<1e-12);

const f=fixture[0],source={...scoreNbaPaceOvertimeSource(f.row,f.rawTotal),featureCutoff:"2026-12-12T00:00:00Z"};
const result=predictNbaPaceOvertimeTotal({head,state:f.state,source,baseTotal:f.baseTotal,referenceMean:f.referenceMean,
  referenceFairOver:f.fairOver,evaluatedAt:"2026-12-11T12:00:00Z"});
const line=225,p=computeNbaMarketProbabilities({projected_home_margin:0,projected_total:result.mean,market_spread_home:null,
  market_total:line,margin_sd_base:1,total_sd_base:result.sigma}).total_over_prob!;
const game={game_external_id:source.gameId,tip_iso_utc:source.featureCutoff,projection:{total:result.mean,home_score:result.mean/2+3,away_score:result.mean/2-3},
  grounding_audit:{total_calibration:{...result,baseReaderTotal:f.baseTotal,reference:{capturedAt:"2026-12-11T11:59:00Z",fairOver:f.fairOver}}},
  intelligence:{total:{pick_side:"over",consensus_line:line,model_prob_on_pick:p}}} as unknown as NbaDailyEdgeGameDto;
assert(assertNbaPaceOvertimeTotalMember(game));
const bad=structuredClone(game);bad.projection.total+=1;assert.throws(()=>assertNbaPaceOvertimeTotalMember(bad));
const wrongGame=structuredClone(game);wrongGame.game_external_id+=1;assert.throws(()=>assertNbaPaceOvertimeTotalMember(wrongGame));
const badP=structuredClone(game);badP.intelligence.total.model_prob_on_pick=p+.01;assert.throws(()=>assertNbaPaceOvertimeTotalMember(badP));
assert.equal(assertNbaPaceOvertimeTotalMember({grounding_audit:{total_calibration:{release:"legacy",mean:999}}} as unknown as NbaDailyEdgeGameDto),false);
console.log("PASS NBA R5: independent Python/native head parity, literal legacy pace, true regulation units, future-label/minute isolation, source-clock/hash refusal and exact member law/price probability; no providers or production writes.");
