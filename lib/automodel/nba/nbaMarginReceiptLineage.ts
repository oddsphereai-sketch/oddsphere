import { createHash } from "node:crypto";
import legacyArtifact from "./modelArtifacts/nbaMarketRelativeMarginR2.json";
import currentArtifact from "./modelArtifacts/nbaMarketRelativeMarginR3.json";
import bootstrapArtifact from "./modelArtifacts/nbaMarginResidualBootstrapR3.json";
import { NBA_MARGIN_CALIBRATION_RELEASE } from "./nbaMarginResidualState";
import { NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE } from "./nbaNativeMarginState";
import { NBA_NATIVE_MARGIN_LOCATION_RELEASE } from "./nbaNativeMarginLocation";

for (const artifact of [legacyArtifact, currentArtifact, bootstrapArtifact]) {
  if (createHash("sha256").update(artifact.body).digest("hex") !== artifact.sha256) {
    throw new Error("NBA Margin parent lineage artifact differs");
  }
}
export const NBA_LEGACY_MARGIN_CALIBRATION_RELEASE = JSON.parse(legacyArtifact.body).release as string;
export const NBA_MARGIN_FEEDBACK_ROOT_RELEASES = Object.freeze([
  NBA_MARGIN_CALIBRATION_RELEASE,
  NBA_LEGACY_MARGIN_CALIBRATION_RELEASE,
  "nba_conditional_margin_2026_12_04_r1_source_disagreement",
  NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE,
  NBA_NATIVE_MARGIN_LOCATION_RELEASE,
]);
const availableBy = Date.parse(JSON.parse(bootstrapArtifact.body).capturedAt);

/** Exact immutable release/hash pairs, never a root-label or latest-head alias. */
export function isSupportedNbaMarginParent(release: unknown, hash: unknown, evaluatedAt: unknown): boolean {
  if (release === NBA_LEGACY_MARGIN_CALIBRATION_RELEASE && hash === legacyArtifact.sha256) return true;
  return release === NBA_MARGIN_CALIBRATION_RELEASE && hash === currentArtifact.sha256 &&
    typeof evaluatedAt === "string" && Number.isFinite(Date.parse(evaluatedAt)) && Date.parse(evaluatedAt) >= availableBy;
}
