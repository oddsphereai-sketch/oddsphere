import artifact from "./modelArtifacts/nbaTotalSourceCoreR16.json";
import { decodeNbaTotalFrozenArtifact } from "../../services/nba/nbaTotalResidualFeedback";
import type { NbaPointInTimeFeatureRow } from "../../services/nba/nbaPointInTimeFeatures";

export const NBA_TOTAL_SOURCE_CORE_RELEASE = "nba_total_source_core_2026_12_10_r16_regulation_pace_overtime" as const;
export const NBA_TOTAL_SOURCE_FEATURE_RELEASE = "nba_total_source_features_2026_12_10_r1_regulation_pace_overtime" as const;
type Head = {
  release: string; featureRelease: string; family: string; features: string[];
  medians: number[]; missingColumns: number[]; means: number[]; scales: number[]; coefficients: number[];
  overtimeHead: { means: number[]; scales: number[]; coefficients: number[] };
};
const head = decodeNbaTotalFrozenArtifact<Head>(artifact as {encoding:"canonical-json-sha256-v1";sha256:string;body:string});
if (head.release !== NBA_TOTAL_SOURCE_CORE_RELEASE || head.featureRelease !== NBA_TOTAL_SOURCE_FEATURE_RELEASE ||
    head.family !== "ridge_total_with_causal_overtime" || head.features.length !== 76 ||
    head.medians.length !== head.features.length || head.means.length !== head.scales.length ||
    head.means.length !== head.features.length + head.missingColumns.length || head.coefficients.length !== head.means.length + 1 ||
    [...head.medians,...head.means,...head.scales,...head.coefficients,...head.overtimeHead.means,...head.overtimeHead.scales,...head.overtimeHead.coefficients].some(v => !Number.isFinite(v)) ||
    [...head.scales,...head.overtimeHead.scales].some(v => v <= 0)) throw new Error("Invalid NBA pace/overtime source head");
export const NBA_TOTAL_SOURCE_CORE_HASH = artifact.sha256;
export type NbaPaceOvertimeSourceReceipt = {
  release: typeof NBA_TOTAL_SOURCE_CORE_RELEASE; featureRelease: typeof NBA_TOTAL_SOURCE_FEATURE_RELEASE;
  headHash: string; gameId: number; featureCutoff: string; rawTotal: number; sourceTotal: number; sourceDelta: number; overtimeProbability: number;
};

/** Same immutable pregame state and one feature traversal. No market/injury/outcome inputs. */
export function scoreNbaPaceOvertimeSource(row: NbaPointInTimeFeatureRow, rawTotal: number): NbaPaceOvertimeSourceReceipt {
  const p = Number(row.elo_home_win_probability);
  if (!(p > 0 && p < 1) || !Number.isSafeInteger(row.game_id) || row.game_id <= 0 || !Number.isFinite(rawTotal) || rawTotal <= 0 || !Number.isFinite(Date.parse(row.feature_cutoff))) {
    throw new Error("NBA pace/overtime source lacks its pregame input");
  }
  const z = Math.abs(Math.log(p / (1-p))), ot = head.overtimeHead;
  let logOdds = ot.coefficients[0];
  for (const [j,v] of [z,z*z].entries()) logOdds += (v-ot.means[j])/ot.scales[j]*ot.coefficients[j+1];
  const overtimeProbability = 1/(1+Math.exp(-logOdds));
  const missing: boolean[] = [];
  const values = head.features.map((key,j) => {
    const v = key === "overtime_probability_from_prior_seasons_elo" ? overtimeProbability : row[key];
    if (v !== null && v !== undefined && (typeof v !== "number" || !Number.isFinite(v))) throw new Error("Nonfinite NBA pace/overtime feature");
    missing.push(v === null || v === undefined);
    return missing[j] ? head.medians[j] : v as number;
  });
  for (const j of head.missingColumns) values.push(Number(missing[j]));
  let sourceTotal = head.coefficients.at(-1)!;
  for (const [j,v] of values.entries()) sourceTotal += (v-head.means[j])/head.scales[j]*head.coefficients[j];
  if (!(sourceTotal >= 120 && sourceTotal <= 350)) throw new Error("Unsupported NBA pace/overtime source total");
  return { release: NBA_TOTAL_SOURCE_CORE_RELEASE, featureRelease: NBA_TOTAL_SOURCE_FEATURE_RELEASE,
    headHash: NBA_TOTAL_SOURCE_CORE_HASH, gameId: row.game_id, featureCutoff: row.feature_cutoff, rawTotal, sourceTotal,
    sourceDelta: sourceTotal-rawTotal, overtimeProbability };
}

export function assertNbaPaceOvertimeSourceReceipt(s: NbaPaceOvertimeSourceReceipt, at: string): void {
  if (!s || s.release !== NBA_TOTAL_SOURCE_CORE_RELEASE || s.featureRelease !== NBA_TOTAL_SOURCE_FEATURE_RELEASE ||
      s.headHash !== NBA_TOTAL_SOURCE_CORE_HASH || ![s.rawTotal,s.sourceTotal,s.sourceDelta,s.overtimeProbability].every(Number.isFinite) ||
      !Number.isSafeInteger(s.gameId) || s.gameId <= 0 || s.rawTotal <= 0 || s.sourceTotal < 120 || s.sourceTotal > 350 || !(s.overtimeProbability > 0 && s.overtimeProbability < 1) ||
      !Number.isFinite(Date.parse(s.featureCutoff)) || !Number.isFinite(Date.parse(at)) || Date.parse(s.featureCutoff) < Date.parse(at) ||
      Math.abs(s.sourceTotal-s.rawTotal-s.sourceDelta) > 1e-10) throw new Error("Invalid NBA pace/overtime source receipt");
}
