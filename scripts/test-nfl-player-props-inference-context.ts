import assert from "node:assert/strict";
import {
  buildNflPlayerPropsInferenceContextFromForwardEvidence,
  NFL_PLAYER_PROPS_INFERENCE_CONTEXT_RELEASE,
} from "../lib/services/football/nflPlayerPropsInferenceContext";
import {
  NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  type NflForwardStoredEvidence,
} from "../lib/services/football/nflForwardEvidence";
import type { NflPlayerPropsObservationSnapshot } from "../lib/services/football/nflPlayerPropsContract";

const snapshot = {
  snapshotRelease: "nfl_player_props_observation_snapshot_2026_08_20_r4",
  generatedAt: "2026-08-25T12:00:00.000Z",
  season: 2026,
  week: 1,
  phase: "regular",
  games: [{
    providerGameId: "game",
    scheduledStart: "2026-09-10T20:00:00.000Z",
    season: 2026,
    week: 1,
    phase: "regular",
    awayTeam: "NE",
    homeTeam: "SEA",
    awayTeamName: "New England Patriots",
    homeTeamName: "Seattle Seahawks",
  }],
  observations: [],
  providerRequests: { balldontlie: 1 },
  providerComplete: { balldontlie: true },
  healthFindings: [],
} as unknown as NflPlayerPropsObservationSnapshot;

function evidence(
  capturedAt: string,
  stage: "opening" | "unlocked" | "t60",
  quarterback: string,
  game: { id: string; away: string; home: string; start: string; injuries?: boolean } = {
    id: "game", away: "NE", home: "SEA", start: "2026-09-10T20:00:00.000Z", injuries: true,
  },
): NflForwardStoredEvidence {
  const depth = (team: string, name: string) => ({
    provider: "balldontlie" as const,
    team,
    capturedAt,
    sourceSnapshotId: null,
    starterStatus: "confirmed" as const,
    expectedStartingQuarterback: { playerId: name, name, position: "QB", depth: "1", depthRank: 1, injuryStatus: null, explicitStarter: true },
    quarterbackDepth: [],
    roster: [{ playerId: name, name, position: "QB", depth: "1", depthRank: 1, injuryStatus: null, explicitStarter: true }],
  });
  return {
    id: `${game.id}-${stage}-${capturedAt}`,
    providerGameId: game.id,
    stage,
    capturedAt,
    gameStartAt: game.start,
    payloadSha256: `${stage}-sha`,
    payload: {
      schemaRelease: NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
      collectorRelease: "nfl_forward_evidence_collector_2026_08_23_r3_member",
      runId: "run",
      season: 2026,
      week: 1,
      slateGameCount: 1,
      stage,
      captureTiming: "on_time",
      capturedAt,
      cutoffAt: null,
      t60LagMinutes: null,
      game: {
        providerGameId: game.id,
        scheduledStart: game.start,
        away: { id: 1, abbreviation: game.away, name: game.away },
        home: { id: 2, abbreviation: game.home, name: game.home },
      },
      market: {
        current: {} as never,
        currentBooks: [{ sportsbook: "DraftKings", total: { line: 43 }, spread: { homeLine: -2.5 } }] as never,
        comparableCurrentBooks: [] as never,
        providerOpening: null,
        providerOpeningBooks: [],
        comparableProviderOpeningBooks: [],
        operationalOpening: {} as never,
        playbookLine: null,
        playbookSplits: null,
        sharpApiSplits: null,
      },
      startersAndDepth: { away: depth(game.away, quarterback), home: depth(game.home, "Home QB") },
      injuries: game.injuries === false ? null : { eventId: game.id, reportUpdatedAt: capturedAt, teams: [] } as never,
      weather: {
        venueTeam: game.home, venueName: "Test Stadium", roofType: "outdoor",
        status: "forecast_available", capturedAt,
        forecast: {
          forecast_for: game.start, fetched_at: capturedAt, temperature_f: 52,
          feels_like_f: 49, humidity_pct: 60, precipitation_mm: 0,
          precipitation_probability: 10, wind_speed_mph: 12,
          wind_direction_degrees: 180, conditions: "Clouds",
        },
      },
      decisions: { evaluatedBets: [], outcomeConfidence: [], modelPromotionStatus: "nfl_v1_member_release_2026_08_25_r6_actionable_grades", publicationEnabled: true, trackingEnabled: false },
      coverage: {
        currentOdds: true, currentBookCount: 1, comparableCurrentBookCount: 0, multibookConsensusReady: false,
        operationalOpening: true, rosterAndDepth: true, expectedQuarterbacks: true, injuries: true,
        playbookSplits: false, sharpApiSplits: false, weather: true, healthHolds: [],
      },
      requestBudget: { balldontlieSlate: 1, balldontlieRoster: 2, balldontlieInjuriesMaximum: 1, playbook: 2, sharpApi: 1, weather: 0, totalMaximum: 7 },
    },
  } as unknown as NflForwardStoredEvidence;
}

assert.equal(NFL_PLAYER_PROPS_INFERENCE_CONTEXT_RELEASE, "nfl_player_props_inference_context_2026_12_22_r9_practice_designation_separation");
const context = buildNflPlayerPropsInferenceContextFromForwardEvidence({
  snapshot,
  capturedAt: "2026-08-25T12:00:00.000Z",
  evidence: [
    evidence("2026-08-25T10:00:00.000Z", "opening", "Old QB"),
    evidence("2026-08-25T11:00:00.000Z", "unlocked", "Current QB"),
    evidence("2026-08-25T13:00:00.000Z", "unlocked", "Future QB"),
  ],
});
assert.equal(context.source, "nfl_forward_evidence");
assert.equal(context.requestBudget.totalMaximum, 0, "production context reuses the stored slate bundle without provider calls");
assert.equal(context.games[0]?.awayDepth.expectedStartingQuarterback?.name, "Current QB", "latest evidence at or before the cycle timestamp wins");
assert.equal(context.games[0]?.mainMarket.capturedAt, "2026-08-25T11:00:00.000Z");
assert.equal(context.games[0]?.weather?.forecast?.wind_speed_mph, 12,
  "stored forward weather is carried into the player-props inference context without a provider call");
assert.throws(() => buildNflPlayerPropsInferenceContextFromForwardEvidence({ snapshot, capturedAt: "2026-08-25T12:00:00.000Z", evidence: [] }), /no games with complete forward evidence/);

const partialSnapshot = {
  ...snapshot,
  games: [
    ...snapshot.games,
    {
      ...snapshot.games[0]!,
      providerGameId: "game-two",
      awayTeam: "BUF",
      homeTeam: "DET",
      awayTeamName: "Buffalo Bills",
      homeTeamName: "Detroit Lions",
    },
  ],
} as NflPlayerPropsObservationSnapshot;
const partialContext = buildNflPlayerPropsInferenceContextFromForwardEvidence({
  snapshot: partialSnapshot,
  capturedAt: "2026-08-25T12:00:00.000Z",
  evidence: [
    evidence("2026-08-25T11:00:00.000Z", "unlocked", "Current QB"),
    evidence("2026-08-25T11:00:00.000Z", "unlocked", "Other QB", {
      id: "game-two", away: "BUF", home: "DET", start: "2026-09-10T20:00:00.000Z", injuries: false,
    }),
  ],
});
assert.deepEqual(partialContext.games.map((game) => game.canonicalGameId), ["game", "game-two"]);
assert.deepEqual(partialContext.excludedGames, []);
assert.ok(partialContext.healthHolds.includes("game_game-two_injury_evidence_missing"));
assert.equal(partialContext.coverage.injuryGames, 1);
assert.equal(partialContext.games[1]?.injuryEvidenceAvailable, false);
assert.equal(partialContext.games[1]?.injuries.reportUpdatedAt, null);
assert.deepEqual(partialContext.games[1]?.injuries.teams.map((team) => team.abbreviation), ["BUF", "DET"]);

const continuityContext = buildNflPlayerPropsInferenceContextFromForwardEvidence({
  snapshot: partialSnapshot,
  capturedAt: "2026-08-25T12:00:00.000Z",
  evidence: [
    evidence("2026-08-25T11:00:00.000Z", "unlocked", "Current QB"),
    evidence("2026-08-25T10:00:00.000Z", "opening", "Earlier QB", {
      id: "game-two", away: "BUF", home: "DET", start: "2026-09-10T20:00:00.000Z", injuries: true,
    }),
    evidence("2026-08-25T11:00:00.000Z", "unlocked", "Other QB", {
      id: "game-two", away: "BUF", home: "DET", start: "2026-09-10T20:00:00.000Z", injuries: false,
    }),
  ],
});
assert.deepEqual(continuityContext.games.map((game) => game.canonicalGameId), ["game", "game-two"]);
assert.equal(continuityContext.games[1]?.injuries.reportUpdatedAt, "2026-08-25T10:00:00.000Z");
assert.equal(continuityContext.games[1]?.injuryEvidenceAvailable, true);
assert.equal(continuityContext.games[1]?.mainMarket.capturedAt, "2026-08-25T11:00:00.000Z");
assert.deepEqual(continuityContext.excludedGames, []);

console.log("NFL player-props shared inference context: checksum-backed reuse, as-of selection, injury-feed continuity, game-scoped exclusions, and zero provider-call budget passed.");

// A practice report cannot resurrect an unavailable QB in fresh source packets.
// Stored T60/locked packets retain the original selected player and bytes.
const practiceSource=evidence('2026-08-25T11:00:00.000Z','unlocked','Unavailable QB');
const p=practiceSource.payload as import('../lib/services/football/nflForwardEvidence').NflForwardEvidencePayload;
const originalStarter=p.startersAndDepth.away.expectedStartingQuarterback!;
originalStarter.injuryStatus='D';
p.startersAndDepth.away.quarterbackDepth=[originalStarter,{...originalStarter,name:'Available Backup',playerId:'backup',depthRank:2,injuryStatus:null}];
p.injuries={...p.injuries!,teams:[{abbreviation:'NE',teamName:'New England',players:[{name:originalStarter.name,status:'Did Not Participate',reportedAt:'2026-08-25T11:30:00.000Z',position:'QB',detail:null}]}]};
const beforePractice=JSON.stringify(practiceSource);
const freshPractice=buildNflPlayerPropsInferenceContextFromForwardEvidence({snapshot,capturedAt:'2026-08-25T12:00:00.000Z',evidence:[practiceSource]});
assert.equal(freshPractice.games[0].awayDepth.expectedStartingQuarterback?.playerId,'backup');
const lockedPractice={...practiceSource,stage:'t60' as const,payload:{...p,stage:'t60' as const}};
const lockedBefore=JSON.stringify(lockedPractice);
assert.equal(buildNflPlayerPropsInferenceContextFromForwardEvidence({snapshot,capturedAt:'2026-08-25T12:00:00.000Z',evidence:[lockedPractice]}).games[0].awayDepth.expectedStartingQuarterback?.playerId,originalStarter.playerId);
assert.equal(JSON.stringify(practiceSource),beforePractice);assert.equal(JSON.stringify(lockedPractice),lockedBefore);
console.log('PASS NFL props: shared starter reconciliation before lock, literal T60 precedence and source immutability.');
