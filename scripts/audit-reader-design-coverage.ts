import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";
import { readerMatchupStats, REVIEW_SPORTS, SPORT_CONTRACTS, type ReviewDataset, type ReviewMarketKey } from "../app/dev/reader-design-review/contracts";
import { EXPECTED_WNBA_MODEL_VERSION, EXPECTED_WNBA_DISTRIBUTION_VERSION, EXPECTED_WNBA_GRADE_POLICY_VERSION } from "../lib/automodel/wnbaChampionRuntime";
import { MLB_DAILY_EDGE_DECISION_RELEASE_ID, MLB_FIRST_INNING_RELEASE_ID, MLB_MODEL_LAYER_VERSION_IDS } from "../lib/automodel/mlbModelLayerVersions";

const dir = "ops-local/learning-lab/reader-design-review-20261220/";
const read = (name: string) => JSON.parse(readFileSync(dir + name, "utf8"));
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const dataset = read("review.json") as ReviewDataset;
const providerProof = read("nfl-provider-verification.json");

const requirements: Record<typeof REVIEW_SPORTS[number], { context: string[]; remaining: string[] }> = {
  nfl: { context: ["Final-game results", "Lead-passer appearances and nullable TD/INT", "Own offensive / opponent defensive box scores", "Expected starter distinct from recent passer", "Frozen model priors in Model"], remaining: ["Integrate the supplementary current-season feed into the member reader with the same cutoff guards"] },
  cfb: { context: ["Recent actual scores", "Expected QB status", "Exact-name current advanced sample on eligible unlocked capture", "Per-game metric means with native units and coverage", "Frozen EPA/strength priors in Model"], remaining: ["Production display integration remains unimplemented", "No December 21 feed on older locks", "Named-passer yards/TD/INT and the sampled game's verified injury report remain unavailable"] },
  nba: { context: ["Recent actual scores", "Adjusted net/offensive/defensive ratings from the stored Spread DTO, shared as labeled game context", "Exact-game ESPN availability"], remaining: ["Moneyline/Total do not independently carry detailed keyStats", "Pace/rotation detail requires an actual supplied field and native window"] },
  cbb: { context: ["Exact school-ID history", "Recent D1 scoring/allowance", "Tempo/eFG/turnover/rebound rates at their stored windows"], remaining: ["Verified injury source not attached to the captured games", "Existing base CBB forecast-only test gate remains separate"] },
  wnba: { context: ["Populated native historical reader captured and all three exact lock tuples matched", "Historical recent scores in a separate explicitly labeled lookup", "Original first/current same-book pairs retained as a separate read-only evidence view"], remaining: ["Native model does not supply advanced pace/rotation keyStats; do not invent them", "Historical injury and source-resolved exchange receipts remain unavailable"] },
  nhl: { context: ["Recent goals and results", "Stored xG share and xG/60", "Goalie xGSAA distinct from actual starter status", "Power-play/penalty-kill context and rest", "Existing exact-match ESPN injury/goalie collector reused", "Puck line distinct from moneyline"], remaining: ["Production supplementary report wiring and source-resolved exchange comparison still require integration"] },
  mlb: { context: ["Original r92/r85 locked records reviewed by market", "Existing native stat formatter reused on original feature payload only", "First inning retains its own starter ERA/WHIP and top-order OPS"], remaining: ["Historical assembler score mismatch quarantined; exact original per-market scores retain precedence", "Original recent starter/team histories and full production integration remain unverified"] },
  soccer: { context: ["Competition-scoped recent form and provider stat sample", "Recent xG/shots/possession", "Regulation three-way, BTTS and Double Chance", "Native source-reported availability"], remaining: ["Ambiguous team-history joins remain unavailable", "Dedicated forecast heads and goal outlook must not be conflated", "Source-resolved exchange comparison still required"] },
  ucl: { context: ["Soccer context scoped to UCL", "Leg/aggregate/neutral venue", "Regulation result distinct from qualification"], remaining: ["Original UCL locked reader sample still required", "Source-resolved exchange comparison still required"] },
};

let totalGames = 0, marketViews = 0;
const sports = REVIEW_SPORTS.map(sport => {
  const raw = read(sport + "-stored.json");
  const snapshot = raw.payload.fixture?.snapshot ?? raw.payload;
  const games = (snapshot.games ?? []) as DailyEdgeGameDto[];
  const before = hash(games);
  const selectedSamples = dataset.sports.find(s => s.sport === sport)!;
  const byMarket: Record<string, { label: string; records: number; nativeRows: number; gamesWithMatchupStats: number; labels: string[] }> = {};
  const keys: ReviewMarketKey[] = ["moneyline", "total", "first_inning", ...(["soccer", "ucl"].includes(sport) ? ["double_chance" as const] : [])];
  for (const key of keys) {
    const records = games.flatMap(g => { const m = key === "double_chance" ? g.soccerDoubleChanceMarket : g.markets[key]; return m ? [{ game: g, market: m }] : []; });
    byMarket[key] = { label: key === "double_chance" ? "Double Chance" : SPORT_CONTRACTS[sport].markets[key], records: records.length, nativeRows: records.reduce((n, r) => n + r.market.keyStats.length, 0), gamesWithMatchupStats: records.filter(r => readerMatchupStats(r.game, sport, key).length > 0).length, labels: [...new Set(records.flatMap(r => r.market.keyStats.map(s => s.label)))] };
    marketViews += records.length;
  }
  if (hash(games) !== before) throw Error(`${sport}: source input mutated during audit`);
  totalGames += games.length;
  return { sport, sourceKey: raw.source.snapshot_key, sourceGeneratedAt: raw.source.generated_at, capturedAsOf: snapshot.as_of, gameCount: games.length, originalPayloadSha256: before, readerExamples: selectedSamples.samples.length, lockedReaderExamples: selectedSamples.samples.filter(s => s.game.lockState === "locked").length, categoryLayouts: Object.values(SPORT_CONTRACTS[sport].markets), cfbAdvancedExamples: selectedSamples.samples.filter(s=>s.cfbContext).length, availabilityExamples: selectedSamples.samples.filter(s=>s.availability).length, byMarket, ...requirements[sport], status: selectedSamples.samples.length ? "native_source_and_reader_contract_reviewed_not_rollout_approved" : "original_records_only_assembler_quarantined" };
});

const archive = ["mlb", "wnba"].map(sport => {
  const rows = read(sport + "-locked-evidence.json") as Array<{ market: string; snapshot_json: Record<string, unknown>; locked_at: string }>;
  const before = hash(rows);
  const matches = rows.every(row => {
    const s = row.snapshot_json;
    if (sport === "wnba") return s.model_version === EXPECTED_WNBA_MODEL_VERSION && s.distribution_version === EXPECTED_WNBA_DISTRIBUTION_VERSION && s.grade_policy_version === EXPECTED_WNBA_GRADE_POLICY_VERSION;
    const versions = s.model_layer_versions as Record<string, unknown> | undefined;
    return versions?.decision_release_id === MLB_DAILY_EDGE_DECISION_RELEASE_ID && versions.market_input_snapshot === MLB_MODEL_LAYER_VERSION_IDS.market_input_snapshot && (row.market !== "first_inning" || versions.first_inning_release_id === MLB_FIRST_INNING_RELEASE_ID);
  });
  const originalInputVersions = [...new Set(rows.map(row => (row.snapshot_json.model_layer_versions as Record<string, unknown> | undefined)?.market_input_snapshot).filter(Boolean))];
  const releaseIdentifiersMatch = rows.every(row => {
    const s = row.snapshot_json;
    if (sport === "wnba") return s.model_version === EXPECTED_WNBA_MODEL_VERSION && s.distribution_version === EXPECTED_WNBA_DISTRIBUTION_VERSION && s.grade_policy_version === EXPECTED_WNBA_GRADE_POLICY_VERSION;
    const versions = s.model_layer_versions as Record<string, unknown> | undefined;
    return versions?.decision_release_id === MLB_DAILY_EDGE_DECISION_RELEASE_ID && (row.market !== "first_inning" || versions.first_inning_release_id === MLB_FIRST_INNING_RELEASE_ID);
  });
  if (hash(rows) !== before) throw Error("Original locked evidence mutated");
  return { sport, originalLockedMarketsInspected: rows.length, nativeMarkets: [...new Set(rows.map(r => r.market))], runtimeIdentifiersMatch: matches, releaseIdentifiersMatch, originalInputVersions, historicalInputVersionsPreserved: true, originalPayloadSha256: before, fullReaderDtoAvailable: false };
});
const cfb = read("cfb-current-advanced-evidence.json")[0];
const report = { checkedAt: new Date().toISOString(), baseSha: dataset.baseSha, scope: "Read-only reader presentation/source audit; no model evaluation or change", totalCapturedGames: totalGames, marketRecordsInspected: marketViews, providerVerification: providerProof, sports, offseasonOriginalLockInspection: archive, cfbSupplement: { sourceKey: cfb?.snapshot_key, updatedAt: cfb?.payload.updatedAt, games: cfb?.payload.games.length, metricNames: Object.keys(cfb?.payload.games[0]?.homeMetrics ?? {}), retrospectivelyAttached: false }, rolloutApproved: false };
writeFileSync(dir + "sport-source-audit.json", JSON.stringify(report, null, 2));
console.log(`Reader source audit: ${totalGames} captured games / ${marketViews} market records across nine sport profiles; NFL provider ${providerProof.status}; ${archive.reduce((n, a) => n + a.originalLockedMarketsInspected, 0)} original offseason locked markets inspected. No payload changes. Rollout remains unapproved.`);
for (const row of sports) console.log(`${row.sport}: ${row.gameCount} games; ${row.readerExamples} full-reader examples; ${row.remaining.length} integration requirements.`);
