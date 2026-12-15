import {createNbaConditionalMarginLaw,NBA_CONDITIONAL_MARGIN_HEAD,NBA_CONDITIONAL_MARGIN_RELEASE,NBA_CONDITIONAL_MARGIN_OBJECT_SHA256} from '../lib/automodel/nba/nbaConditionalMargin';
import {computeNbaMarketProbabilities} from '../lib/automodel/nba/nbaDistribution';
import originalParentArtifact from "../lib/automodel/nba/modelArtifacts/nbaMarketRelativeMarginR2.json";
const parentRuntimeHead = {hash: originalParentArtifact.sha256};
import type {NbaConditionalMarginReceipt} from "../lib/automodel/nba/nbaConditionalMargin";
import {assertNbaConditionalMarginMember} from "../lib/services/nba/nbaConditionalMarginMember";
import assert from "node:assert/strict";
import { NBA_PREDICTION_RECORD_RELEASE } from "../lib/automodel/nba/nbaChampionRuntime";
import { assessNbaLockCoherence, type NbaLockRow } from "../lib/services/nba/nbaLockCoherence";
// The resolver is pure; its writer module initializes the DB client on import.
// Load it only after isolated placeholders are set. These tests make no DB calls.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://127.0.0.1:1";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "isolated-lock-test";
process.env.SUPABASE_SERVICE_ROLE_KEY ??= "isolated-lock-test";

async function main() {
const { resolveExistingNbaPredictionRecords } = await import("../lib/services/nba/buildNbaPredictionRecords");

const snapshot = {
  predicted_home_score: 118.4,
  predicted_away_score: 112.1,
  predicted_total: 230.5,
  predicted_spread_home: 6.3,
  displayed_context_markets: {
    spread: { displayed_at_lock: true, side: "home" as const, line: -4.5, pick: "HOME -4.5" },
  },
};
const rows: NbaLockRow[] = [
  { game_id: 1, market: "moneyline", pick: "home", line_value: null, model_version: NBA_PREDICTION_RECORD_RELEASE, locked_at: null, snapshot_json: snapshot },
  { game_id: 1, market: "spread", pick: "home", line_value: -4.5, model_version: NBA_PREDICTION_RECORD_RELEASE, locked_at: null, snapshot_json: snapshot },
  { game_id: 1, market: "total", pick: "over", line_value: 228.5, model_version: NBA_PREDICTION_RECORD_RELEASE, locked_at: null, snapshot_json: snapshot },
];

assert.deepEqual(assessNbaLockCoherence({ gameIds: [1], rows }).coherentGameIds, [1]);
assert.deepEqual(
  assessNbaLockCoherence({ gameIds: [1], rows: rows.slice(0, 1) }).blockedGameIds,
  [1],
);

const legacyLocked = {
  id: 10,
  game_id: 2,
  market: "moneyline",
  model_version: "nba_independent_first_2026_10_06_r1",
  locked_at: "2026-10-20T22:00:00.000Z",
};
const resolvedLegacyLock = resolveExistingNbaPredictionRecords([legacyLocked]);
assert.equal(resolvedLegacyLock.conflicts.size, 0);
assert.deepEqual(resolvedLegacyLock.byKey.get("2::moneyline"), legacyLocked);

const duplicateLocked = resolveExistingNbaPredictionRecords([
  legacyLocked,
  { ...legacyLocked, id: 11, model_version: NBA_PREDICTION_RECORD_RELEASE },
]);
assert.equal(duplicateLocked.byKey.has("2::moneyline"), false);
assert.match(duplicateLocked.conflicts.get("2::moneyline") ?? "", /multiple immutable/);

const legacyUnlocked = { ...legacyLocked, id: 12, locked_at: null };
const resolvedLegacyUnlocked = resolveExistingNbaPredictionRecords([legacyUnlocked]);
assert.deepEqual(resolvedLegacyUnlocked.byKey.get("2::moneyline"), legacyUnlocked);
assert.deepEqual(
  assessNbaLockCoherence({
    gameIds: [1],
    rows: rows.map((row) => row.market === "spread"
      ? { ...row, pick: "away", line_value: 4.5 }
      : row),
  }).blockedGameIds,
  [1],
);
assert.deepEqual(
  assessNbaLockCoherence({
    gameIds: [1],
    rows: rows.map((row) => row.market === "total" ? { ...row, model_version: "old" } : row),
  }).blockedGameIds,
  [1],
);

console.log("NBA lock-coherence tests passed");

// The native mixture's mean and 50th percentile need not coincide. A valid
// executable side between them must use the captured native CDF at that line.
const total=230.5,parentMean=-3,parentVariance=210,norm=.85*.85*.85+.15*2.5*2.5,sigmaBase=Math.sqrt(parentVariance/norm);
const winner=computeNbaMarketProbabilities({projected_home_margin:parentMean,projected_total:total,market_spread_home:null,market_total:null,margin_sd_base:sigmaBase,total_sd_base:20,margin_residual_mixture:{core_sigma_multiplier:.85,tail_sigma_multiplier:2.5,tail_weight:.15}}).ml_home_win_prob;
const receipt:NbaConditionalMarginReceipt={release:NBA_CONDITIONAL_MARGIN_RELEASE,objectSha256:NBA_CONDITIONAL_MARGIN_OBJECT_SHA256,parentMean,parentVariance,referenceMean:-1.5,homeWinProbability:winner,coreSigmaMultiplier:.85,tailSigmaMultiplier:2.5,tailWeight:.15};
const law=createNbaConditionalMarginLaw(receipt);assert(law.meanWinnerCoherent);
let lo=-100,hi=100;for(let i=0;i<100;i++){const mid=(lo+hi)/2;if(law.survival(mid)>.5)lo=mid;else hi=mid;}
const median=(lo+hi)/2,homeLine=-(median+law.mean)/2,homeCover=law.survival(-homeLine),spreadSide=homeCover>=.5?'home':'away',spreadLine=spreadSide==='home'?homeLine:-homeLine,mlSide=winner>=.5?'home':'away';
assert((spreadSide==='home'?law.mean:-law.mean)+spreadLine<0,'synthetic native direction contradicts the point-mean check');
const evaluatedAt=new Date(Date.parse(NBA_CONDITIONAL_MARGIN_HEAD.availableBy)+60000).toISOString();
const audit={margin_calibration:{status:'applied',release:'nba_market_relative_margin_2026_12_02_r2_reference_strength',headHash:parentRuntimeHead.hash,mean:parentMean,variance:parentVariance,referenceMean:-1.5,sigmaBase,evaluatedAt},conditional_margin_calibration:{status:'applied',release:NBA_CONDITIONAL_MARGIN_RELEASE,receipt,mean:law.mean,variance:law.variance,evaluatedAt,parentHeadHash:parentRuntimeHead.hash}};
const nativeSnapshot={predicted_home_score:(total+law.mean)/2,predicted_away_score:(total-law.mean)/2,predicted_total:total,predicted_spread_home:law.mean,nba_grounding_audit:audit,nba_game_dto_at_capture:{tip_iso_utc:new Date(Date.parse(evaluatedAt)+3*3600000).toISOString(),grounding_audit:audit,projection:{home_score:(total+law.mean)/2,away_score:(total-law.mean)/2,total,spread_home:law.mean},intelligence:{ml:{pick_side:mlSide,consensus_line:null,model_prob_on_pick:mlSide==='home'?winner:1-winner},spread:{pick_side:spreadSide,consensus_line:spreadLine,model_prob_on_pick:spreadSide==='home'?homeCover:1-homeCover},total:{pick_side:'over',consensus_line:228.5}}}};
const nativeRows:NbaLockRow[]=rows.map(r=>({...r,game_id:3,pick:r.market==='moneyline'?mlSide:r.market==='spread'?spreadSide:'over',line_value:r.market==='moneyline'?null:r.market==='spread'?spreadLine:228.5,snapshot_json:structuredClone(nativeSnapshot)}));
const originalNative=JSON.stringify(nativeRows);assertNbaConditionalMarginMember(nativeSnapshot.nba_game_dto_at_capture as never);assert.deepEqual(assessNbaLockCoherence({gameIds:[3],rows:nativeRows}).coherentGameIds,[3]);assert.equal(JSON.stringify(nativeRows),originalNative);
for(const mutate of[
 (x:typeof nativeSnapshot)=>{x.nba_game_dto_at_capture.intelligence.spread.model_prob_on_pick=.99;},
 (x:typeof nativeSnapshot)=>{x.nba_grounding_audit.conditional_margin_calibration.receipt.objectSha256='0'.repeat(64);},
 (x:typeof nativeSnapshot)=>{x.nba_grounding_audit.conditional_margin_calibration.status='incumbent';},
 (x:typeof nativeSnapshot)=>{x.nba_game_dto_at_capture.tip_iso_utc=evaluatedAt;},
 (x:typeof nativeSnapshot)=>{x.nba_game_dto_at_capture.intelligence.spread.consensus_line+=1;},
 (x:typeof nativeSnapshot)=>{x.predicted_spread_home+=1;},
]){
 const altered=nativeRows.map(r=>({...r,snapshot_json:structuredClone(nativeSnapshot)}));for(const r of altered)mutate(r.snapshot_json as typeof nativeSnapshot);
 const result=assessNbaLockCoherence({gameIds:[3],rows:altered});assert.deepEqual(result.blockedGameIds,[3]);assert.match(result.errors.join(' '),/native Margin/);
}
const missingCapture=nativeRows.map(r=>({...r,snapshot_json:{...nativeSnapshot,nba_game_dto_at_capture:undefined}}));assert.deepEqual(assessNbaLockCoherence({gameIds:[3],rows:missingCapture}).blockedGameIds,[3]);
const wrongSide=nativeRows.map(r=>r.market==='spread'?{...r,pick:spreadSide==='home'?'away':'home',line_value:-spreadLine}:r);assert.deepEqual(assessNbaLockCoherence({gameIds:[3],rows:wrongSide}).blockedGameIds,[3]);
assert.deepEqual(assessNbaLockCoherence({gameIds:[3],rows:nativeRows.map(r=>({...r,locked_at:evaluatedAt}))}).blockedGameIds,[3]);assert.equal(JSON.stringify(nativeRows),originalNative);
console.log('Native NBA lock: exact mixture CDF versus point mean, complete original receipt/parent binding, wrong side/line/probability/hash/clock/missing-capture refusals, immutable originals and unchanged legacy path passed. Synthetic only.');

}
void main().catch(error => { console.error(error); process.exitCode = 1; });
