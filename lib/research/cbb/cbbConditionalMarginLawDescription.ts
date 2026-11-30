/** Compact INACTIVE research-law description. This is neither an issued native
 * capture nor permission to recalculate a stored grade or migrate an R8 lock. */
import { createHash } from "node:crypto";
import { createCbbContextualScoreLaw, type CbbContextualLatentGaussian, type CbbScoreLawNumerics } from "../../cbb/contextualScoreLawResearch";
import { createCbbConditionalMarginLaw, CBB_CONDITIONAL_MARGIN_LAW_RELEASE, type CbbConditionalMarginHead, type CbbConditionalNativeKernel } from "./cbbConditionalMarginLaw";

export const CBB_CONDITIONAL_MARGIN_DESCRIPTION_RELEASE = "cbb_conditional_margin_description_2026_11_30_r1_inactive" as const;
const BASE_MODEL = "cbb_contextual_outcome_2026_11_18_r8_grouped_native_residual" as const;
type Fixture = Readonly<{ gameId: number; homeId: number; awayId: number; asOf: string; startsAt: string }>;
type Body = Readonly<{ release: typeof CBB_CONDITIONAL_MARGIN_DESCRIPTION_RELEASE;
  family: typeof CBB_CONDITIONAL_MARGIN_LAW_RELEASE; role: "research_law_description_not_issued_capture";
  temporalUse: "retrospective" | "new_pregame"; createdAt: string; fixture: Fixture;
  sourceModel: typeof BASE_MODEL; sourceContextualSha256: string; headAvailableBy: string;
  head: CbbConditionalMarginHead; baseLatent: CbbContextualLatentGaussian; numerics: Required<CbbScoreLawNumerics> }>;
export type CbbConditionalMarginDescription = Readonly<{ body: Body; sha256: string }>;
type Artifact = Readonly<{ head: CbbConditionalMarginHead; availableBy: string }>;
const LATENT = ["marginMean", "totalMean", "marginSd", "totalSd", "correlation"];
const NUMERICS = ["absoluteTolerance", "relativeTolerance", "tailMassTolerance", "maxEvaluations", "maxAdaptiveDepth", "maxGridScore", "maxGridCells"];
const FIXTURE = ["gameId", "homeId", "awayId", "asOf", "startsAt"];
const HEAD = ["release", "fitHeadSha256", "coefficients", "covariance", "trainingGames"];
const BODY = ["release", "family", "role", "temporalUse", "createdAt", "fixture", "sourceModel", "sourceContextualSha256", "headAvailableBy", "head", "baseLatent", "numerics"];

function object(value: unknown, keys: readonly string[]): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value)) ||
      Object.keys(value).length !== keys.length || keys.some(k => !Object.hasOwn(value, k))) throw Error("C18 description shape refused");
}
function canonical(value: unknown): unknown {
  if (typeof value === "number" && !Number.isFinite(value)) throw Error("C18 description nonfinite number");
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, canonical(v)]));
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
  throw Error("C18 description unsupported value");
}
const text = (value: unknown) => JSON.stringify(canonical(value));
const hash = (value: unknown) => createHash("sha256").update(text(value)).digest("hex");
const hex = (v: unknown): v is string => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const timestamp = (v: unknown) => typeof v === "string" && /(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(Date.parse(v));
function freeze<T>(value: T): T {
  if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function validate(value: unknown): asserts value is CbbConditionalMarginDescription {
  object(value, ["body", "sha256"]); object(value.body, BODY);
  const b = value.body;
  object(b.fixture, FIXTURE); object(b.head, HEAD); object(b.baseLatent, LATENT); object(b.numerics, NUMERICS);
  const number = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  if (!Object.values(b.baseLatent).every(number) || !Object.values(b.numerics).every(number) ||
      b.head.release !== "cbb_conditional_winning_margin_2026_11_30_r1_native_strata" || !hex(b.head.fitHeadSha256) ||
      b.head.trainingGames !== 190 || !Array.isArray(b.head.coefficients) || b.head.coefficients.length !== 3 || !b.head.coefficients.every(number) ||
      !Array.isArray(b.head.covariance) || b.head.covariance.length !== 3 || b.head.covariance.some(r => !Array.isArray(r) || r.length !== 3 || !r.every(number))) {
    throw Error("C18 description numerical shape refused");
  }
  if (b.release !== CBB_CONDITIONAL_MARGIN_DESCRIPTION_RELEASE || b.family !== CBB_CONDITIONAL_MARGIN_LAW_RELEASE ||
      b.role !== "research_law_description_not_issued_capture" || b.sourceModel !== BASE_MODEL ||
      !["retrospective", "new_pregame"].includes(String(b.temporalUse)) || !hex(b.sourceContextualSha256) ||
      !hex(value.sha256) || !timestamp(b.createdAt) || !timestamp(b.headAvailableBy) ||
      !timestamp(b.fixture.asOf) || !timestamp(b.fixture.startsAt) ||
      ![b.fixture.gameId, b.fixture.homeId, b.fixture.awayId].every(v => Number.isSafeInteger(v) && (v as number) > 0) ||
      b.fixture.homeId === b.fixture.awayId || Date.parse(b.fixture.asOf as string) >= Date.parse(b.fixture.startsAt as string)) throw Error("C18 description identity/version/clock refused");
  if (b.temporalUse === "new_pregame" && (Date.parse(b.headAvailableBy as string) > Date.parse(b.fixture.asOf as string) ||
      Date.parse(b.createdAt as string) < Date.parse(b.fixture.asOf as string) ||
      Date.parse(b.createdAt as string) >= Date.parse(b.fixture.startsAt as string) - 3_600_000)) throw Error("C18 new pregame description misses original head/lock window");
  if (text(b).length > 4096 || hash(b) !== value.sha256) throw Error("C18 description checksum/size refused");
}

export function describeCbbConditionalMarginLaw(args: { fixture: Fixture; sourceModel: string; sourceContextualSha256: string;
  artifact: Artifact; originalKernel: CbbConditionalNativeKernel; temporalUse: Body["temporalUse"] }) {
  if (args.sourceModel !== BASE_MODEL || "familyRelease" in args.originalKernel) throw Error("C18 requires the original plain R8 base, never a composed or already transformed law");
  // Validate the complete family before recording it. In particular the new
  // summary's moments are NOT Gaussian coordinates for replay.
  createCbbConditionalMarginLaw(args.originalKernel, args.artifact.head);
  const original = args.originalKernel.summary();
  if (text(original.latent) !== text(args.originalKernel.latent)) throw Error("C18 original Gaussian coordinates do not match their source kernel");
  const body: Body = { release: CBB_CONDITIONAL_MARGIN_DESCRIPTION_RELEASE, family: CBB_CONDITIONAL_MARGIN_LAW_RELEASE,
    role: "research_law_description_not_issued_capture", temporalUse: args.temporalUse, createdAt: new Date().toISOString(),
    fixture: structuredClone(args.fixture), sourceModel: BASE_MODEL, sourceContextualSha256: args.sourceContextualSha256,
    headAvailableBy: args.artifact.availableBy, head: structuredClone(args.artifact.head),
    baseLatent: structuredClone(args.originalKernel.latent), numerics: structuredClone(original.numerics) };
  const description = { body, sha256: hash(body) }; validate(description); return freeze(description);
}

export function openCbbConditionalMarginDescription(args: { description: unknown; expectedSha256: string;
  expectedFixture: Fixture; expectedSourceContextualSha256: string; artifact: Artifact }) {
  validate(args.description); const { body, sha256 } = args.description;
  // Expected values must come from the independently verified parent snapshot
  // and frozen artifact, never from this untrusted description itself.
  if (!hex(args.expectedSha256) || sha256 !== args.expectedSha256 || text(body.fixture) !== text(args.expectedFixture) ||
      body.sourceContextualSha256 !== args.expectedSourceContextualSha256 || body.headAvailableBy !== args.artifact.availableBy ||
      text(body.head) !== text(args.artifact.head)) throw Error("C18 description parent/source/artifact binding refused");
  const kernel = createCbbContextualScoreLaw(body.baseLatent, body.numerics);
  const law = createCbbConditionalMarginLaw(kernel, args.artifact.head);
  return Object.freeze({ authority: "private_research_description" as const, law, descriptionSha256: sha256,
    temporalUse: body.temporalUse, productionQualified: false as const });
}
