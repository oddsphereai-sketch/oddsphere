import { CFB_TEAM_MARGIN_CALIBRATION_RELEASE, assertCfbTeamMarginSourceIdentity } from "./cfbTeamMarginVersion";
import { CFB_TOTAL_R4_FAMILY, CFB_TOTAL_R5_FAMILY, CFB_TOTAL_R65_FAMILY } from "./cfbConditionalTotalVersion";
import { CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE } from "./cfbConditionalTotalVersion";
import { CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE } from "./cfbV1Decision";
import { CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE } from "./cfbMarketSharpAwareShadow";
import {CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE} from "./cfbV1Decision";
import {CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE} from "./cfbMarketSharpAwareShadow";
import { createHash } from "node:crypto";
import { computeSlateDate } from "@/lib/dates/slateDate";
import type { PredictionRecordRow } from "@/lib/types/domain/Tracking";
import {
  CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
  buildCfbForwardMarketOutlooks,
  hashCfbForwardEvidencePayload,
  isCfbPreT60PublishedPayloadRecovery,
  type CfbForwardEvidencePayload,
} from "./cfbForwardEvidence";
import {
  CFB_T60_MAX_CAPTURE_LAG_MINUTES,
  CFB_V1_CALIBRATION_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_DECISION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
  CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_QB_PREVIOUS_DECISION_RELEASE,
  type CfbV1Market,
} from "./cfbV1Decision";
import type { CfbV1Forecast } from "./cfbV1Decision";
import type { CfbEspnReferenceLine } from "./cfbEspnReferenceLine";
import type { NcaafBookOdds } from "./balldontlieNcaafSlate";
import {
  CFB_MARKET_SHARP_AWARE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_MARKET_READER_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_COMPLETE_READER_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_FCS_PRICE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRICE_QB_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
} from "./cfbMarketSharpAwareShadow";
import { assertMarketScopedFootballDecisions, FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE } from "./footballMarketScopedTracking";

export const CFB_OFFICIAL_TRACKING_RECORD_RELEASE =
  "cfb_official_tracking_record_2026_12_21_r58_team_margin" as const;

export function cfbTrackingMarketsForPayload(payload: CfbForwardEvidencePayload): CfbV1Market[] {
  const markets = new Set<CfbV1Market>(payload.decisions.evaluatedBets.map((decision) => decision.market));
  for (const heldMarket of payload.decisions.heldMarkets) {
    const outlook = payload.decisions.marketOutlooks?.[heldMarket.market] ?? null;
    if (outlook && (heldMarket.market === "moneyline" || outlook.line !== null)) markets.add(heldMarket.market);
  }
  return (["moneyline", "spread", "total"] as const).filter((market) => markets.has(market));
}

/**
 * Markets with an exact directional prediction in an immutable member payload.
 * Price/EV availability is intentionally irrelevant; Spread and Total still
 * require the exact published line so the eventual result can be graded.
 */
export function cfbPublishedPregameRecoveryMarkets(payload: CfbForwardEvidencePayload): CfbV1Market[] {
  const decisions = new Set(payload.decisions.evaluatedBets.map((decision) => decision.market));
  return (["moneyline", "spread", "total"] as const).filter((market) => {
    if (decisions.has(market)) return true;
    const outlook = payload.decisions.marketOutlooks?.[market] ?? null;
    return Boolean(outlook && (market === "moneyline" || outlook.line !== null));
  });
}
/** Exact serialization only. Normal callers validate current T60 eligibility;
 * the owner-approved historical path separately verifies its pinned source hash. */
export function serializeCfbOfficialTrackingDecision(args: {
  payload: CfbForwardEvidencePayload;
  decision: CfbForwardEvidencePayload["decisions"]["evaluatedBets"][number];
  gameId: number;
}): PredictionRecordRow {
  const decision = args.decision;
  const externalId = providerIntegerId(args.payload.game.providerGameId, "game");
    const predictiveActionable = decision.grade === "Best Angle" || decision.grade === "Lean";
    const actionable = predictiveActionable && decision.expectedValue >= 0;
    const playGrade = decision.grade.toLowerCase().replace(/\s+/g, "_");
    return {
      game_prediction_id: null,
      game_id: args.gameId,
      external_id: externalId,
      sport: "cfb",
      slate_date: computeSlateDate("cfb", args.payload.game.scheduledStart),
      game_date: args.payload.game.scheduledStart,
      matchup: `${args.payload.game.away.abbreviation}@${args.payload.game.home.abbreviation}`,
      market: decision.market,
      pick: decision.side,
      side: canonicalSide(args.payload, decision.market, decision.side),
      line_value: decision.market === "moneyline" ? null : decision.evaluatedQuote.line,
      odds_american: decision.evaluatedQuote.price,
      odds_decimal: decision.evaluatedQuote.price > 0 ? 1 + decision.evaluatedQuote.price / 100 : 1 + 100 / Math.abs(decision.evaluatedQuote.price),
      model_used: decision.modelRelease,
      model_version: decision.decisionRelease,
      prediction_source: "cfb_forward_evidence_t60",
      confidence: decision.modelProbability * 100,
      model_probability: decision.modelProbability,
      market_probability: decision.marketFairProbability,
      edge: decision.edgePercentagePoints,
      expected_value: decision.expectedValue,
      play_grade: playGrade,
      prediction_type: decision.market,
      best_angle: decision.grade === "Best Angle" && actionable,
      no_bet: !actionable,
      no_bet_reason: actionable ? null : predictiveActionable
        ? "displayed_quote_negative_expected_value_shop"
        : `grade_${playGrade}`,
      market_aligned: Math.abs(decision.modelProbability - decision.marketFairProbability) <= 0.03,
      data_quality_tier: "high",
      source_quality: "named_book_target_excluded_multibook_consensus",
      provisional: false,
      held: false,
      hold_reason: null,
      launch_day: false,
      manual_outcome_expected: false,
      locked_at: decision.lockedAt,
      published_at: decision.evaluatedAt,
      snapshot_json: {
        football_market_scoped_tracking_release: FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE,
        cfb_tracking_record_release: String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.tracking : String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY.tracking : String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY.tracking : CFB_OFFICIAL_TRACKING_RECORD_RELEASE,
        evidence_release: args.payload.schemaRelease,
        evidence_payload_sha256: hashCfbForwardEvidencePayload(args.payload),
        evidence_run_id: args.payload.runId,
        season: args.payload.season,
        week: args.payload.week,
        stage: args.payload.stage,
        t60_lag_minutes: args.payload.t60LagMinutes,
        decision_tuple: decision,
        forecast: args.payload.decisions.forecast,
        independent_forecast: args.payload.independentForecast,
        authoritative_forecast: args.payload.authoritativeForecast,
        ...(args.payload.authoritativeForecast?.teamMarginReceipt?.applied ? { team_margin_identity_at_lock: { homeId: args.payload.game.home.id, awayId: args.payload.game.away.id } } : {}),
        operational_opening: args.payload.market.operationalOpening,
        current_books_at_lock: args.payload.market.currentBooks,
        quarterback_context_at_lock: args.payload.quarterbacks,
        coverage_at_lock: args.payload.coverage,
      },
      calibration_version: decision.calibrationRelease,
    };
}

export function buildCfbOfficialTrackingRecords(args: { payload: CfbForwardEvidencePayload; gameId: number }): PredictionRecordRow[] {
  assertCfbTrackingPayload(args.payload);
  const externalId = providerIntegerId(args.payload.game.providerGameId, "game");
  assertMarketScopedFootballDecisions(args.payload.decisions.evaluatedBets, "CFB tracking");
  const evaluated = args.payload.decisions.evaluatedBets.map(decision =>
    serializeCfbOfficialTrackingDecision({ ...args, decision }));
  const evaluatedMarkets = new Set(evaluated.map((record) => record.market));
  const held = args.payload.decisions.heldMarkets.flatMap((heldMarket) => {
    if (evaluatedMarkets.has(heldMarket.market)) return [];
    const outlook = args.payload.decisions.marketOutlooks?.[heldMarket.market] ?? null;
    if (!outlook || (heldMarket.market !== "moneyline" && outlook.line === null)) return [];
    return [buildNoPlayForecastRecord({
      payload: args.payload,
      gameId: args.gameId,
      externalId,
      market: heldMarket.market,
      reason: heldMarket.reason,
      reasonCodes: heldMarket.reasonCodes ?? [],
      outlook,
    })];
  });
  return [...evaluated, ...held].sort((a, b) =>
    ["moneyline", "spread", "total"].indexOf(a.market) - ["moneyline", "spread", "total"].indexOf(b.market));
}

/**
 * Recover an accuracy denominator from the latest exact immutable forecast
 * published before kickoff when the separate T-60 tracking writer missed its
 * run. These records are deliberately No Play predictions:
 * they do not reconstruct a price, edge, EV, recommendation, stake, or ROI.
 */
export function buildCfbPublishedPregameRecoveryRecords(args: {
  payload: CfbForwardEvidencePayload;
  gameId: number;
}): PredictionRecordRow[] {
  assertCfbPublishedPregameRecoveryPayload(args.payload);
  const externalId = providerIntegerId(args.payload.game.providerGameId, "game");
  const outlooks = args.payload.decisions.marketOutlooks;
  return (["moneyline", "spread", "total"] as const).flatMap((market) => {
    const immutableDecision = args.payload.decisions.evaluatedBets.find((decision) => decision.market === market) ?? null;
    const outlook = outlooks?.[market] ?? (immutableDecision ? {
      market,
      side: canonicalSide(args.payload, market, immutableDecision.side),
      line: market === "moneyline" ? null : immutableDecision.evaluatedQuote.line,
      independentProbability: immutableDecision.modelProbability,
      source: market === "moneyline" ? "authoritative_pmf" as const : "authoritative_pmf_at_named_book_line" as const,
      contextObservedAt: immutableDecision.evaluatedQuote.observedAt,
    } : null);
    if (!outlook || (market !== "moneyline" && outlook.line === null)) return [];
    return [buildNoPlayForecastRecord({
      payload: args.payload,
      gameId: args.gameId,
      externalId,
      market,
      reason: "pregame_tracking_writer_missed_accuracy_only",
      reasonCodes: ["published_before_kickoff", "no_reconstructed_betting_economics"],
      outlook,
      predictionSource: "cfb_forward_evidence_published_pregame_accuracy_recovery",
      recovery: true,
      recoveryDetails: immutableDecision ? {
        source: "immutable_published_exact_price_decision",
        original_decision: immutableDecision,
      } : { source: "immutable_published_market_outlook" },
    })];
  });
}

export function buildCfbEspnOpeningRecoveryRecords(args: {
  payload: CfbForwardEvidencePayload;
  gameId: number;
  referenceLine: CfbEspnReferenceLine;
  replayForecast: CfbV1Forecast;
}): PredictionRecordRow[] {
  assertCfbPublishedPregameRecoveryPayload(args.payload);
  assertCfbIndependentReplay(args.payload, args.replayForecast);
  if (args.payload.authoritativeForecast?.status !== "market_anchor_unavailable_hold") {
    throw new Error("CFB ESPN recovery requires a held independent authoritative forecast.");
  }
  const outlooks = buildCfbForwardMarketOutlooks({
    forecast: args.replayForecast,
    playbookLine: null,
    espnReferenceLine: args.referenceLine,
  });
  const externalId = providerIntegerId(args.payload.game.providerGameId, "game");
  return (["spread", "total"] as const).map((market) => buildNoPlayForecastRecord({
    payload: args.payload,
    gameId: args.gameId,
    externalId,
    market,
    reason: "t60_reference_line_unavailable_accuracy_recovery",
    reasonCodes: ["published_before_kickoff", "strict_espn_event_identity", "draftkings_opening_reference", "no_reconstructed_betting_economics"],
    outlook: outlooks[market]!,
    predictionSource: "cfb_forward_evidence_espn_opening_accuracy_recovery",
    recovery: true,
    recoveryDetails: {
      source: "espn_pickcenter_draftkings_opening",
      reference_line_release: args.referenceLine.release,
      provider_event_id: args.referenceLine.providerEventId,
      provider: args.referenceLine.provider,
      sportsbook: args.referenceLine.sportsbook,
      line_type: args.referenceLine.lineType,
      recovered_at: args.referenceLine.capturedAt,
      immutable_independent_pmf_sha256: createHash("sha256").update(JSON.stringify(args.replayForecast.pmf)).digest("hex"),
    },
  }));
}

export function buildCfbNamedBookLineRecoveryRecords(args: {
  payload: CfbForwardEvidencePayload;
  gameId: number;
  replayForecast: CfbV1Forecast;
}): PredictionRecordRow[] {
  assertCfbPublishedPregameRecoveryPayload(args.payload);
  assertCfbIndependentReplay(args.payload, args.replayForecast);
  if (args.payload.authoritativeForecast?.status !== "market_anchor_unavailable_hold") {
    throw new Error("CFB named-book recovery requires a held independent authoritative forecast.");
  }
  const namedBookLine = args.payload.market.current;
  if (!namedBookLine) return [];
  assertCfbNamedBookRecoveryLine(args.payload, namedBookLine);
  const outlooks = buildCfbForwardMarketOutlooks({
    forecast: args.replayForecast,
    playbookLine: null,
    namedBookLine,
    espnReferenceLine: null,
  });
  const externalId = providerIntegerId(args.payload.game.providerGameId, "game");
  return (["spread", "total"] as const).flatMap((market) => {
    const outlook = outlooks[market];
    if (!outlook || outlook.line === null) return [];
    return [buildNoPlayForecastRecord({
      payload: args.payload,
      gameId: args.gameId,
      externalId,
      market,
      reason: "pregame_named_book_line_accuracy_recovery",
      reasonCodes: ["published_before_kickoff", "stored_named_book_line", "no_reconstructed_betting_economics"],
      outlook,
      predictionSource: "cfb_forward_evidence_named_book_line_accuracy_recovery",
      recovery: true,
      recoveryDetails: {
        source: "immutable_published_named_book_line",
        sportsbook: namedBookLine.sportsbook,
        provider: namedBookLine.provider ?? "balldontlie",
        provider_event_id: namedBookLine.providerEventId ?? null,
        observed_at: outlook.contextObservedAt,
        immutable_independent_pmf_sha256: createHash("sha256").update(JSON.stringify(args.replayForecast.pmf)).digest("hex"),
      },
    })];
  });
}

/**
 * Recover the exact paired line already exposed as immutable member context
 * when no target-eligible named book occupied `market.current`. This is line
 * provenance only: prices from a context-only book never become economics.
 */
export function buildCfbDisplayedBookLineRecoveryRecords(args: {
  payload: CfbForwardEvidencePayload;
  gameId: number;
  replayForecast: CfbV1Forecast;
}): PredictionRecordRow[] {
  assertCfbPublishedPregameRecoveryPayload(args.payload);
  assertCfbIndependentReplay(args.payload, args.replayForecast);
  if (args.payload.authoritativeForecast?.status !== "market_anchor_unavailable_hold") {
    throw new Error("CFB displayed-book recovery requires a held independent authoritative forecast.");
  }
  const externalId = providerIntegerId(args.payload.game.providerGameId, "game");
  return (["spread", "total"] as const).flatMap((market) => {
    const displayedBook = cfbDisplayedLineRecoveryBook(args.payload, market);
    if (!displayedBook) return [];
    const outlook = buildCfbForwardMarketOutlooks({
      forecast: args.replayForecast,
      playbookLine: null,
      namedBookLine: displayedBook,
      espnReferenceLine: null,
    })[market];
    if (!outlook || outlook.line === null) return [];
    return [buildNoPlayForecastRecord({
      payload: args.payload,
      gameId: args.gameId,
      externalId,
      market,
      reason: "pregame_displayed_book_line_accuracy_recovery",
      reasonCodes: ["published_before_kickoff", "stored_displayed_book_line", "no_reconstructed_betting_economics"],
      outlook,
      predictionSource: "cfb_forward_evidence_displayed_book_line_accuracy_recovery",
      recovery: true,
      recoveryDetails: {
        source: "immutable_published_displayed_book_line",
        sportsbook: displayedBook.sportsbook,
        provider: displayedBook.provider ?? "balldontlie",
        provider_event_id: displayedBook.providerEventId ?? null,
        observed_at: outlook.contextObservedAt,
        immutable_independent_pmf_sha256: createHash("sha256").update(JSON.stringify(args.replayForecast.pmf)).digest("hex"),
      },
    })];
  });
}

export function cfbDisplayedLineRecoveryBook(
  payload: CfbForwardEvidencePayload,
  market: "spread" | "total",
): NcaafBookOdds | null {
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStart = Date.parse(payload.game.scheduledStart);
  if (!Number.isFinite(capturedAt) || !Number.isFinite(gameStart)) return null;
  const candidates = (payload.market.displayBooks ?? payload.market.currentBooks).filter((book) => {
    if (book.providerGameId !== payload.game.providerGameId) return false;
    const observedAt = Date.parse(book.marketObservedAt?.[market] ?? book.observedAt);
    if (!Number.isFinite(observedAt) || observedAt > capturedAt || observedAt >= gameStart) return false;
    if (market === "spread") {
      return Boolean(book.spread &&
        Number.isFinite(book.spread.awayLine) && Number.isFinite(book.spread.homeLine) &&
        Number.isFinite(book.spread.awayPrice) && Number.isFinite(book.spread.homePrice) &&
        Math.abs(book.spread.awayLine + book.spread.homeLine) <= 1e-9);
    }
    return Boolean(book.total && Number.isFinite(book.total.line) && book.total.line > 0 &&
      Number.isFinite(book.total.overPrice) && Number.isFinite(book.total.underPrice));
  });
  if (candidates.length === 0) return null;
  const lineFor = (book: NcaafBookOdds) => market === "spread" ? book.spread!.homeLine : book.total!.line;
  const orderedLines = candidates.map(lineFor).sort((a, b) => a - b);
  const middle = Math.floor(orderedLines.length / 2);
  const center = orderedLines.length % 2 === 0
    ? (orderedLines[middle - 1]! + orderedLines[middle]!) / 2
    : orderedLines[middle]!;
  const tolerance = market === "spread" ? 1 : 2;
  return candidates
    .filter((book) => Math.abs(lineFor(book) - center) <= tolerance)
    .sort((first, second) =>
      Number(second.targetEligible !== false) - Number(first.targetEligible !== false) ||
      Date.parse(second.marketObservedAt?.[market] ?? second.observedAt) - Date.parse(first.marketObservedAt?.[market] ?? first.observedAt) ||
      first.sportsbook.localeCompare(second.sportsbook))[0] ?? null;
}

function assertCfbNamedBookRecoveryLine(
  payload: CfbForwardEvidencePayload,
  line: NonNullable<CfbForwardEvidencePayload["market"]["current"]>,
): void {
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStart = Date.parse(payload.game.scheduledStart);
  const observed = [
    line.observedAt,
    ...(line.spread ? [line.marketObservedAt?.spread ?? line.observedAt] : []),
    ...(line.total ? [line.marketObservedAt?.total ?? line.observedAt] : []),
  ].map(Date.parse);
  const coherentSpread = !line.spread || (
    Number.isFinite(line.spread.homeLine) &&
    Number.isFinite(line.spread.awayLine) &&
    Math.abs(line.spread.homeLine + line.spread.awayLine) <= 1e-9
  );
  const coherentTotal = !line.total || Number.isFinite(line.total.line) && line.total.line > 0;
  if (
    line.providerGameId !== payload.game.providerGameId ||
    !Number.isFinite(capturedAt) ||
    !Number.isFinite(gameStart) ||
    observed.some((value) => !Number.isFinite(value) || value > capturedAt || value >= gameStart) ||
    !coherentSpread ||
    !coherentTotal
  ) {
    throw new Error("CFB named-book recovery line is not coherent with its immutable pregame payload.");
  }
}

function buildNoPlayForecastRecord(args: {
  payload: CfbForwardEvidencePayload;
  gameId: number;
  externalId: number;
  market: CfbV1Market;
  reason: string;
  reasonCodes: string[];
  outlook: NonNullable<NonNullable<CfbForwardEvidencePayload["decisions"]["marketOutlooks"]>[CfbV1Market]>;
  predictionSource?: string;
  recovery?: boolean;
  recoveryDetails?: Record<string, unknown>;
}): PredictionRecordRow {
  const side = args.outlook.side;
  const team = side === "home" ? args.payload.game.home.abbreviation : args.payload.game.away.abbreviation;
  const pick = args.market === "moneyline"
    ? team
    : args.market === "spread"
      ? `${team} ${formatLine(args.outlook.line!)}`
      : `${side === "over" ? "Over" : "Under"} ${args.outlook.line}`;
  return {
    game_prediction_id: null,
    game_id: args.gameId,
    external_id: args.externalId,
    sport: "cfb",
    slate_date: computeSlateDate("cfb", args.payload.game.scheduledStart),
    game_date: args.payload.game.scheduledStart,
    matchup: `${args.payload.game.away.abbreviation}@${args.payload.game.home.abbreviation}`,
    market: args.market,
    pick,
    side,
    line_value: args.market === "moneyline" ? null : args.outlook.line,
    odds_american: null,
    odds_decimal: null,
    model_used: args.payload.decisions.modelRelease,
    model_version: args.payload.decisions.decisionRelease,
    prediction_source: args.predictionSource ?? "cfb_forward_evidence_t60_no_play_forecast",
    confidence: args.outlook.independentProbability * 100,
    model_probability: args.outlook.independentProbability,
    market_probability: null,
    edge: null,
    expected_value: null,
    play_grade: "no_play",
    prediction_type: args.market,
    best_angle: false,
    no_bet: true,
    no_bet_reason: args.reason || "exact_price_market_unavailable",
    market_aligned: false,
    data_quality_tier: "published_forecast",
    source_quality: args.outlook.source,
    provisional: false,
    held: false,
    hold_reason: null,
    launch_day: false,
    manual_outcome_expected: false,
    locked_at: args.payload.capturedAt,
    published_at: args.payload.capturedAt,
    snapshot_json: {
      football_market_scoped_tracking_release: FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE,
      cfb_tracking_record_release: String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.tracking : String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY.tracking : String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY.tracking : CFB_OFFICIAL_TRACKING_RECORD_RELEASE,
      evidence_release: args.payload.schemaRelease,
      evidence_payload_sha256: hashCfbForwardEvidencePayload(args.payload),
      evidence_run_id: args.payload.runId,
      season: args.payload.season,
      week: args.payload.week,
      stage: args.payload.stage,
      t60_lag_minutes: args.payload.t60LagMinutes,
      no_play_market: { market: args.market, reason: args.reason, reasonCodes: args.reasonCodes },
      forecast_outlook: args.outlook,
      forecast: args.payload.decisions.forecast,
      independent_forecast: args.payload.independentForecast,
      authoritative_forecast: args.payload.authoritativeForecast,
      operational_opening: args.payload.market.operationalOpening,
      current_books_at_lock: args.payload.market.currentBooks,
      coverage_at_lock: args.payload.coverage,
      ...(args.recovery ? {
        published_pregame_recovery: {
          accuracy_only: true,
          original_capture_timing: args.payload.captureTiming,
          original_forecast_release: args.payload.authoritativeForecast?.release ?? null,
          selected_before_kickoff: args.payload.capturedAt,
          excludes: ["odds", "edge", "expected_value", "recommendation", "stake", "roi"],
          ...(args.recoveryDetails ? { details: args.recoveryDetails } : {}),
        },
      } : {}),
    },
    calibration_version: args.market !== "total" && args.payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE && args.payload.authoritativeForecast?.teamMarginReceipt?.applied ? CFB_TEAM_MARGIN_CALIBRATION_RELEASE : args.market === "total" && args.payload.authoritativeForecast?.conditionalTotalReceipt?.applied && (args.payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision)
      ? String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.calibration : CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE
      : args.payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision || String(args.payload.decisions.decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE || String(args.payload.decisions.decisionRelease)===CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE
      ? CFB_V1_CALIBRATION_RELEASE
      : args.payload.decisions.decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE
        ? CFB_V1_PRESSURE_REACTION_PREVIOUS_CALIBRATION_RELEASE
      : args.payload.decisions.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE
        ? CFB_V1_MARKET_EVIDENCE_PREVIOUS_CALIBRATION_RELEASE
      : args.payload.decisions.decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE
        ? CFB_V1_PRICE_CONTEXT_PREVIOUS_CALIBRATION_RELEASE
      : args.payload.decisions.decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE
        ? CFB_V1_NORMALIZED_PMF_PREVIOUS_CALIBRATION_RELEASE
      : args.payload.decisions.decisionRelease === CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE
        ? CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE : CFB_V1_PMF_COHERENCE_PREVIOUS_CALIBRATION_RELEASE,
  };
}

function assertCfbPublishedPregameRecoveryPayload(payload: CfbForwardEvidencePayload): void {
  const forecastRelease = payload.authoritativeForecast?.release as string | undefined;
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStart = Date.parse(payload.game.scheduledStart);
  const supportedForecastRelease = forecastRelease === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE || forecastRelease === CFB_TOTAL_R4_FAMILY.production || forecastRelease === CFB_TOTAL_R5_FAMILY.production || forecastRelease === CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE || forecastRelease===CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_MARKET_READER_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_COMPLETE_READER_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_FCS_PRICE_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_PRICE_QB_PREVIOUS_PRODUCTION_RELEASE ||
    forecastRelease === CFB_MARKET_SHARP_AWARE_PREVIOUS_PRODUCTION_RELEASE;
  if (
    !((String(payload.schemaRelease) === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE)) ||
    (payload.decisions.decisionRelease !== CFB_V1_DECISION_RELEASE && String(payload.decisions.decisionRelease) !== CFB_TOTAL_R4_FAMILY.decision && String(payload.decisions.decisionRelease) !== CFB_TOTAL_R5_FAMILY.decision && String(payload.decisions.decisionRelease) !== CFB_TOTAL_R65_FAMILY.decision && String(payload.decisions.decisionRelease) !== CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE && String(payload.decisions.decisionRelease)!==CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE && payload.decisions.decisionRelease !== CFB_V1_PRICE_QB_PREVIOUS_DECISION_RELEASE) ||
    !payload.decisions.publicationEnabled ||
    !supportedForecastRelease ||
    !Number.isFinite(capturedAt) ||
    !Number.isFinite(gameStart) ||
    capturedAt >= gameStart
  ) {
    throw new Error("CFB published-pregame recovery requires a supported immutable pregame prediction payload.");
  }
}

function assertCfbIndependentReplay(payload: CfbForwardEvidencePayload, replay: CfbV1Forecast): void {
  const expected = payload.contextualEvidenceCapture?.prior.outcome;
  const actualHash = createHash("sha256").update(JSON.stringify(replay.pmf)).digest("hex");
  const exact = (first: number, second: number) => Math.abs(first - second) <= 1e-12;
  const pair = (first: readonly [number, number], second: readonly [number, number]) =>
    exact(first[0], second[0]) && exact(first[1], second[1]);
  if (
    !expected ||
    expected.pmf.sha256 !== actualHash ||
    expected.pmf.cells !== replay.pmf.length ||
    !exact(expected.homeWin, replay.homeWinProbability) ||
    !exact(expected.expected[0], replay.expectedAwayPoints) ||
    !exact(expected.expected[1], replay.expectedHomePoints) ||
    expected.representative[0] !== replay.representativeScore.away ||
    expected.representative[1] !== replay.representativeScore.home ||
    !pair(expected.interval80.away, replay.interval80.away) ||
    !pair(expected.interval80.home, replay.interval80.home) ||
    !pair(expected.interval80.marginHome, replay.interval80.marginHome) ||
    !pair(expected.interval80.total, replay.interval80.total)
  ) {
    throw new Error("CFB ESPN recovery immutable independent PMF replay mismatch.");
  }
}

function formatLine(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function isEligibleCfbOfficialTrackingPayload(payload: CfbForwardEvidencePayload): boolean {
  // Release transitions must materialize the original priced T-60 call, not
  // reinterpret it as a new-release or accuracy-only forecast. These exact
  // predecessor tuples were published by the same sole writer before R60.
  const originalPreCausalLock =
    String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE &&
    String(payload.memberRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE &&
    [CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE,
      "cfb_v1_daily_edge_decision_2026_10_31_r58_market_evidence_integrity",
    ].includes(payload.decisions.decisionRelease) &&
    String(payload.authoritativeForecast?.release) ===
      "cfb_market_sharp_aware_production_2026_10_27_r41_near_tie_pmf_winner_coherence";
  const currentCompatibleLock =
    ((payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE &&
      payload.memberRelease === CFB_FORWARD_MEMBER_RELEASE) ||
      (String(payload.schemaRelease) === CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE &&
      String(payload.memberRelease) === CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE)) &&
    (payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE || String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE || String(payload.decisions.decisionRelease)===CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE) &&
    (payload.authoritativeForecast?.release === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE || payload.authoritativeForecast?.release === CFB_TOTAL_R4_FAMILY.production || payload.authoritativeForecast?.release === CFB_TOTAL_R5_FAMILY.production || payload.authoritativeForecast?.release === CFB_TOTAL_R65_FAMILY.production || payload.authoritativeForecast?.release === CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE || String(payload.authoritativeForecast?.release)===CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE ||
      payload.authoritativeForecast?.release === CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE ||
      payload.authoritativeForecast?.release === CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE);
  if (
    !(currentCompatibleLock || originalPreCausalLock) ||
    payload.authoritativeForecast?.status !== "market_sharp_applied" ||
    !payload.decisions.publicationEnabled ||
    !payload.decisions.trackingEnabled ||
    (payload.stage !== "t60" && !isCfbPreT60PublishedPayloadRecovery(payload)) ||
    payload.captureTiming !== "on_time" ||
    payload.t60LagMinutes === null ||
    payload.t60LagMinutes < 0 ||
    payload.t60LagMinutes > CFB_T60_MAX_CAPTURE_LAG_MINUTES
  ) {
    return false;
  }
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStartsAt = Date.parse(payload.game.scheduledStart);
  return Number.isFinite(capturedAt) && Number.isFinite(gameStartsAt) &&
    payload.decisions.evaluatedBets.every((decision) =>
      decision.providerGameId === payload.game.providerGameId &&
      decision.stage === "t60_locked" &&
      decision.lockedAt !== null &&
      Date.parse(decision.lockedAt) === capturedAt &&
      Date.parse(decision.evaluatedAt) === capturedAt &&
      Date.parse(decision.gameStartsAt) === gameStartsAt &&
      Date.parse(decision.evaluatedQuote.observedAt) <= capturedAt &&
      decision.modelRelease === payload.decisions.modelRelease &&
      decision.policyRelease === payload.decisions.policyRelease &&
      decision.decisionRelease === payload.decisions.decisionRelease);
}

function assertCfbTrackingPayload(payload: CfbForwardEvidencePayload): void {
  assertCfbTeamMarginSourceIdentity(payload, payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE);
  if (!isEligibleCfbOfficialTrackingPayload(payload)) {
    throw new Error("CFB tracking records require an eligible on-time T-60 evidence payload.");
  }
}

export function cfbProviderIntegerId(value: string, label: string): number { return providerIntegerId(value, label); }

function canonicalSide(payload: CfbForwardEvidencePayload, market: "moneyline" | "spread" | "total", side: string): "home" | "away" | "over" | "under" {
  if (market === "total") {
    if (/^over\b/i.test(side)) return "over";
    if (/^under\b/i.test(side)) return "under";
  } else {
    const selected = side.trim().split(/\s+/)[0]?.toUpperCase();
    if (selected === payload.game.home.abbreviation) return "home";
    if (selected === payload.game.away.abbreviation) return "away";
  }
  throw new Error(`CFB ${market} side does not match the game: ${side}.`);
}

function providerIntegerId(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) throw new Error(`CFB ${label} provider id is invalid: ${value}.`);
  return parsed;
}
