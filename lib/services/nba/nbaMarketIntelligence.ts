import { createNbaJointEvidenceLaw, type NbaJointEvidenceReceipt } from "../../automodel/nba/nbaJointEvidence";
/**
 * Phase 7B v0c-DE — NBA per-market intelligence assembly.
 *
 * Pure function. Takes raw lines (per-book), one provenance-retaining
 * sportsbook split observation,
 * opportunities (sharp/cross-ref EV), the NBA model snapshot, the
 * model output, and per-game provenance — and produces a per-market
 * intelligence block ready for UI consumption.
 *
 * Honest about missing data:
 *   • No fake openers. No fake RLM. No fake steam.
 *   • "first_observed_at" comes from the lines table's `fetched_at`
 *     (earliest snapshot we hold).
 *   • Split observations retain their sportsbook and remain context-only.
 *   • Book coverage flagged when only 1-2 books present.
 *
 * No DB writes. Pure transform.
 */

import type {
  NbaAutoModelOutput,
  NbaGameSnapshot,
} from "../../automodel/nba/types";
import {
  americanToDecimal,
  americanToImpliedProb,
  classifyMlConflict,
  classifySpreadConflict,
  classifyTotalConflict,
  gradeNbaMarket,
  gradeNbaR21MarketForAudit,
  gradeNbaLegacyMarketForAudit,
  noVigPair,
  type GradeOutput,
  type GradeInput,
  type MarketConflictBand,
  type NbaMoneylineReaderEvidence,
} from "./nbaMarketReview";
import type {
  NbaSplitsRow,
  NbaSplitsMl,
  NbaSplitsSpread,
  NbaSplitsTotal,
} from "./nbaSplitsClient";
import type { NbaOpportunity } from "./nbaOpportunitiesClient";
import {
  buildNbaMarketConsensus,
  type NbaMarketConsensus,
} from "../../automodel/nba/nbaMarketConsensus";
import { computeNbaMarketProbabilities, selectNbaSideFromProbability } from "../../automodel/nba/nbaDistribution";
import type { NbaNamedBookPosture } from "./nbaNamedBookPosture";
import { NBA_GRADE_POLICY_RELEASE } from "../../automodel/nba/nbaChampionRuntime";

// ─── Raw per-book line row (subset of `lines` table columns) ───────

export type NbaLineRow = {
  market_type: string;
  sportsbook: string;
  side: string | null;
  line_value: number | null;
  odds_american: number | null;
  fetched_at: string | null;
};

// ─── Splits divergence ─────────────────────────────────────────────

export type SplitsDivergence =
  | "none"           // |handle - bets| < 5pp
  | "mild_sharp"     // 5–10pp; money outpaces bets
  | "strong_sharp"   // ≥10pp; sharp money signal
  | "mild_square"    // 5–10pp; bets outpace money — public-heavy
  | "strong_square"; // ≥10pp; clearly public-heavy

function classifyDivergence(
  betsPct: number | undefined,
  handlePct: number | undefined,
): SplitsDivergence {
  if (betsPct === undefined || handlePct === undefined) return "none";
  const delta = (handlePct - betsPct) * 100; // pp
  const abs = Math.abs(delta);
  if (abs < 5) return "none";
  if (delta > 0) return abs >= 10 ? "strong_sharp" : "mild_sharp";
  return abs >= 10 ? "strong_square" : "mild_square";
}

// ─── Per-market block shape returned by this service ───────────────

export type SplitsSide = {
  bets_pct: number | null;
  handle_pct: number | null;
  divergence: SplitsDivergence;
};

export type PerBookOdds = {
  sportsbook: string;
  side: "home" | "away" | "over" | "under";
  line_value: number | null;
  odds_american: number | null;
  fetched_at: string | null;
};

export type SourceBadges = {
  /** "/odds?league=nba" had at least 1 row matched to this game. */
  has_lines: boolean;
  /** "/splits?league=nba" matched this game (1 consensus row). */
  has_splits: boolean;
  /** "/opportunities/ev?league=nba" matched at least 1 row for this game. */
  has_opportunities: boolean;
  /** Number of unique sportsbooks present in the lines table. */
  book_count: number;
  /** True when book_count <= 2; the UI surfaces a warning. */
  limited_book_coverage: boolean;
  /** Books that supplied at least one row. */
  books: string[];
  /** Exact-game injury authority enabled (ESPN plus official NBA fallback). */
  injuries_source: "verified_game_report" | "espn" | "none";
  /** Source family when a sportsbook-specific /splits row was selected. */
  splits_source: "sportsbook" | null;
  splits_sportsbook: string | null;
  /** When the selected sportsbook split row was last refreshed. */
  splits_fetched_at: string | null;
};

export type MarketIntelligence = {
  market: "moneyline" | "spread" | "total";
  /** Pick label, e.g. "NYK ML", "NYK -1.5", "OVER 216.5". */
  pick_label: string;
  pick_side: "home" | "away" | "over" | "under" | null;

  // ── Current consensus price (from /splits + best per-book juice) ──
  /** Spread line or total line (null for ML). */
  consensus_line: number | null;
  /** Best per-book price for the pick side, with provenance. */
  current_price: {
    odds_american: number | null;
    odds_decimal: number | null;
    sportsbook: string | null;
    fetched_at: string | null;
  };
  /** Other side current price (for context). */
  other_side_price: {
    odds_american: number | null;
    sportsbook: string | null;
  };
  /** Per-book breakdown of the pick side. */
  per_book_pick_side: PerBookOdds[];
  /** Per-book breakdown of the other side. */
  per_book_other_side: PerBookOdds[];

  // ── Implied / fair / EV ──
  /** Raw implied probability (with vig) on the pick side. */
  market_implied_prob_pick: number | null;
  /** No-vig (de-vigged) probability on the pick side. */
  market_no_vig_prob_pick: number | null;
  /** How the exact-line no-vig reference was constructed. */
  fair_reference_mode: NbaFairReference["mode"];
  /** Books used in that no-vig reference. */
  fair_reference_books: string[];
  /** Fair probability from SharpAPI opportunities (sharp-book cross-ref). */
  opp_fair_probability_pick: number | null;
  /** EV % from opportunities row (null when no matching opportunity). */
  opp_ev_percentage_pick: number | null;
  /** Market width from opportunities (proxy for cross-book agreement). */
  opp_market_width: number | null;
  /** Opportunity warnings (e.g. "stale", "thin book coverage"). */
  opp_warnings: string[];
  /** True when the matched opportunity is flagged possibly stale. */
  opp_possibly_stale: boolean;

  // ── Model ──
  model_confidence: number;
  model_prob_on_pick: number | null;
  /** For ML: probability edge (pp). For spread/total: also computed where available. */
  edge_prob_pp: number | null;
  /** For spread/total: edge in POINTS (signed for the pick). */
  edge_points: number | null;

  // ── Conflict + grade ──
  conflict_band: MarketConflictBand;
  grade: GradeOutput["grade"];
  effective_confidence: number;
  grade_qualification_basis?: "outcome_confidence";
  confidence_lean_assessment?: GradeOutput["confidenceLeanAssessment"];
  best_angle_eligible: boolean;
  rationale: string[];
  /**
   * Qualified directional evidence resolved by the prediction pipeline.
   * Optional so legacy locked snapshots retain their exact stored behavior.
   */
  qualified_market_direction?: NbaMoneylineDirectionalSignal;
  named_book_posture?: NbaNamedBookPosture;

  // ── Splits ──
  splits: {
    pick_side: SplitsSide | null;
    other_side: SplitsSide | null;
    /** Whichever side carries the stronger sharp signal. */
    sharp_signal_side: "pick" | "other" | "none";
  };

  // ── Caveats ──
  first_observed_at: string | null;
  /** Honest label set by route layer; "No opener available" when applicable. */
  movement_note: string;
};

export type NbaMoneylineDirectionalSignal = {
  state: "confirmed" | "resistance" | "neutral";
  source: "validated_spread_correction" | "direct_moneyline" | "spread_observation" | "joint_market_conflict" | "none";
};

export function resolveNbaMoneylineDirectionalSignal(
  pickSide: "home" | "away",
  evidence: NbaMoneylineReaderEvidence | undefined,
): NbaMoneylineDirectionalSignal {
  if (evidence?.jointConflict) return { state: "neutral", source: "joint_market_conflict" };
  if (evidence?.directReadQualified === true && evidence.directReadSide !== null) {
    return {
      state: evidence.directReadSide === pickSide ? "confirmed" : "resistance",
      source: "direct_moneyline",
    };
  }
  if (evidence?.spreadCorrectionApplied === true) {
    return { state: "confirmed", source: "validated_spread_correction" };
  }
  if (evidence?.spreadReadQualified === true && evidence.spreadReadSide !== null) {
    return {
      state: evidence.spreadReadSide === pickSide ? "confirmed" : "resistance",
      source: "spread_observation",
    };
  }
  return { state: "neutral", source: "none" };
}

export type NbaGameIntelligence = {
  /** New unlocked decisions only; legacy captures keep their original shape. */
  grade_policy_release?: string;
  game_external_id: number;
  ml: MarketIntelligence;
  spread: MarketIntelligence;
  total: MarketIntelligence;
  /** Per-game sources/badges. */
  sources: SourceBadges;
  /** Best market grade (used by Quick Read). */
  top_grade: GradeOutput["grade"];
  /** Top market that earned the best grade ("ml" | "spread" | "total"). */
  top_market: "moneyline" | "spread" | "total" | null;
  /** Read-only same-input release comparison; production callers omit it. */
  grade_policy_audit?: Array<{
    market: Exclude<GradeInput["market"], undefined>;
    r21: GradeOutput;
    r22: GradeOutput;
  }>;
};

// ─── Helpers ────────────────────────────────────────────────────────

function bestPriceFor(
  lines: NbaLineRow[],
  market: "moneyline" | "spread" | "total",
  side: "home" | "away" | "over" | "under",
  targetLine: number | null = null,
): { row: NbaLineRow | null; perBook: PerBookOdds[] } {
  const matches = lines
    .filter((l) =>
      l.market_type === market &&
      l.side === side &&
      (targetLine === null || (l.line_value !== null && Math.abs(l.line_value - targetLine) < 0.01))
    )
    .map((l) => ({
      sportsbook: l.sportsbook,
      side: side,
      line_value: l.line_value,
      odds_american: l.odds_american,
      fetched_at: l.fetched_at,
    }));
  if (matches.length === 0) return { row: null, perBook: [] };
  // Best price = highest American (most positive = best for bettor).
  let best: NbaLineRow | null = null;
  for (const l of lines) {
    if (l.market_type !== market || l.side !== side) continue;
    if (targetLine !== null && (l.line_value === null || Math.abs(l.line_value - targetLine) >= 0.01)) continue;
    if (l.odds_american === null) continue;
    if (best === null || (l.odds_american > (best.odds_american ?? -Infinity))) {
      best = l;
    }
  }
  return { row: best, perBook: matches };
}

/**
 * Fair-price reference built only from complete two-sided quotes at one book
 * and one exact line. This prevents a favorable execution price at one book
 * from being de-vigged against the opposing price or a different handicap at
 * another book.
 */
export function coherentNoVigReference(opts: {
  lines: ReadonlyArray<NbaLineRow>;
  market: "moneyline" | "spread" | "total";
  pickSide: "home" | "away" | "over" | "under";
  pickLine: number | null;
  /** Evaluated quote book(s); they cannot also author the fair reference. */
  excludedSportsbooks?: ReadonlyArray<string>;
}): { probability: number | null; books: string[] } {
  const otherSide = opts.pickSide === "home" ? "away"
    : opts.pickSide === "away" ? "home"
    : opts.pickSide === "over" ? "under" : "over";
  const byBook = new Map<string, { pick: NbaLineRow | null; other: NbaLineRow | null }>();
  const excluded = new Set((opts.excludedSportsbooks ?? []).map((book) => book.trim().toLowerCase()));
  for (const line of opts.lines) {
    if (line.market_type !== opts.market || line.odds_american === null) continue;
    if (excluded.has(line.sportsbook.trim().toLowerCase())) continue;
    const expectedLine = opts.market === "moneyline" ? null
      : opts.market === "spread" && opts.pickLine !== null && line.side === otherSide ? -opts.pickLine
      : opts.pickLine;
    if (
      opts.market !== "moneyline" &&
      (expectedLine === null || line.line_value === null || Math.abs(line.line_value - expectedLine) >= 0.01)
    ) continue;
    const pair = byBook.get(line.sportsbook) ?? { pick: null, other: null };
    if (line.side === opts.pickSide) pair.pick = line;
    if (line.side === otherSide) pair.other = line;
    byBook.set(line.sportsbook, pair);
  }
  const probabilities: Array<{ book: string; probability: number }> = [];
  for (const [book, pair] of byBook) {
    if (pair.pick?.odds_american === null || pair.pick?.odds_american === undefined) continue;
    if (pair.other?.odds_american === null || pair.other?.odds_american === undefined) continue;
    const noVig = noVigPair({
      sideAAmerican: pair.pick.odds_american,
      sideBAmerican: pair.other.odds_american,
    });
    if (noVig) probabilities.push({ book, probability: noVig.sideA });
  }
  if (probabilities.length === 0) return { probability: null, books: [] };
  const sorted = probabilities.map((row) => row.probability).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const probability = sorted.length % 2 === 1
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
  return { probability, books: probabilities.map((row) => row.book).sort() };
}

export type NbaFairReference = {
  probability: number | null;
  books: string[];
  mode: "target_excluded" | "selected_book_fallback" | "unavailable";
};

/**
 * Prefer a target-book-excluded fair reference. When the board has only one
 * complete pair at the exact executable line, fall back to that selected
 * book's coherent two-sided no-vig pair instead of falsely classifying the
 * entire market as unavailable. The fallback never crosses books or lines.
 */
export function resolveNbaFairReference(opts: {
  lines: ReadonlyArray<NbaLineRow>;
  market: "moneyline" | "spread" | "total";
  pickSide: "home" | "away" | "over" | "under";
  pickLine: number | null;
  selectedSportsbook: string | null;
}): NbaFairReference {
  const targetExcluded = coherentNoVigReference({
    lines: opts.lines,
    market: opts.market,
    pickSide: opts.pickSide,
    pickLine: opts.pickLine,
    excludedSportsbooks: opts.selectedSportsbook === null ? [] : [opts.selectedSportsbook],
  });
  if (targetExcluded.probability !== null) {
    return { ...targetExcluded, mode: "target_excluded" };
  }
  if (opts.selectedSportsbook === null) {
    return { probability: null, books: [], mode: "unavailable" };
  }
  const selectedBook = opts.selectedSportsbook.trim().toLowerCase();
  const selectedBookReference = coherentNoVigReference({
    lines: opts.lines.filter((line) => line.sportsbook.trim().toLowerCase() === selectedBook),
    market: opts.market,
    pickSide: opts.pickSide,
    pickLine: opts.pickLine,
  });
  return selectedBookReference.probability === null
    ? { probability: null, books: [], mode: "unavailable" }
    : { ...selectedBookReference, mode: "selected_book_fallback" };
}

function expectedReturn(probability: number, american: number): number {
  const profit = american > 0 ? american / 100 : 100 / Math.abs(american);
  return probability * profit - (1 - probability);
}

/** Confidence-price qualification requires the actual same-capture pair. */
export function pairedNbaOpposingPrice(lines: readonly NbaLineRow[], pick: NbaLineRow | null): number | null {
  if (!pick || !Number.isFinite(Date.parse(pick.fetched_at ?? ""))) return null;
  const side = pick.side === "home" ? "away" : pick.side === "away" ? "home"
    : pick.side === "over" ? "under" : pick.side === "under" ? "over" : null;
  if (side === null) return null;
  const expectedLine = pick.market_type === "spread" && pick.line_value !== null ? -pick.line_value : pick.line_value;
  const prices = lines.filter(row => row.market_type === pick.market_type && row.side === side &&
    row.sportsbook.trim().toLowerCase() === pick.sportsbook.trim().toLowerCase() && row.line_value === expectedLine &&
    Date.parse(row.fetched_at ?? "") === Date.parse(pick.fetched_at!) &&
    row.odds_american !== null && Number.isFinite(row.odds_american) && Math.abs(row.odds_american) >= 100)
    .map(row => row.odds_american!);
  return new Set(prices).size === 1 ? prices[0]! : null;
}

export function formatNbaSpreadSelection(teamAbbreviation: string, line: number | null): string {
  if (line === null) return `${teamAbbreviation} (line tbd)`;
  if (line === 0) return `${teamAbbreviation} PK`;
  return `${teamAbbreviation} ${line > 0 ? "+" : ""}${line}`;
}

export type NbaExecutableOffer = {
  pick: NbaLineRow;
  other: NbaLineRow;
  modelProbability: number;
  expectedReturn: number;
};

export function selectBestNbaExecutableOffer(opts: {
  lines: ReadonlyArray<NbaLineRow>;
  market: "spread" | "total";
  pickSide: "home" | "away" | "over" | "under";
  acceptedBooks: ReadonlyArray<string>;
  consensusPickLine: number | null;
  modelProbabilityAtPickLine: (pickLine: number) => number | null;
}): NbaExecutableOffer | null {
  if (opts.consensusPickLine === null) return null;
  const otherSide = opts.pickSide === "home" ? "away"
    : opts.pickSide === "away" ? "home"
    : opts.pickSide === "over" ? "under" : "over";
  const accepted = new Set(opts.acceptedBooks.map((book) => book.trim().toLowerCase()));
  const candidates: NbaExecutableOffer[] = [];
  for (const pick of opts.lines) {
    if (
      pick.market_type !== opts.market || pick.side !== opts.pickSide ||
      pick.line_value === null || pick.odds_american === null ||
      Math.abs(pick.line_value - opts.consensusPickLine) >= 0.01 ||
      !accepted.has(pick.sportsbook.trim().toLowerCase())
    ) continue;
    const expectedOtherLine = opts.market === "spread" ? -pick.line_value : pick.line_value;
    const other = opts.lines.find((row) => (
      row.market_type === opts.market &&
      row.sportsbook === pick.sportsbook &&
      row.side === otherSide &&
      row.line_value !== null && Math.abs(row.line_value - expectedOtherLine) < 0.01 &&
      row.odds_american !== null
    ));
    if (!other) continue;
    const modelProbability = opts.modelProbabilityAtPickLine(pick.line_value);
    if (modelProbability === null || !Number.isFinite(modelProbability)) continue;
    candidates.push({
      pick,
      other,
      modelProbability,
      expectedReturn: expectedReturn(modelProbability, pick.odds_american),
    });
  }
  return candidates.sort((left, right) => {
    const ev = right.expectedReturn - left.expectedReturn;
    if (Math.abs(ev) > 1e-12) return ev;
    const freshness = Date.parse(right.pick.fetched_at ?? "") - Date.parse(left.pick.fetched_at ?? "");
    if (Number.isFinite(freshness) && freshness !== 0) return freshness;
    return left.pick.sportsbook.localeCompare(right.pick.sportsbook);
  })[0] ?? null;
}

function earliestFetchedAt(lines: NbaLineRow[]): string | null {
  let earliest: string | null = null;
  for (const l of lines) {
    if (l.fetched_at === null) continue;
    if (earliest === null || l.fetched_at < earliest) earliest = l.fetched_at;
  }
  return earliest;
}

function exactLineProbability(opts: {
  prediction: NbaAutoModelOutput;
  spreadHome: number | null;
  total: number | null;
}): {
  mlHome: number;
  spreadHome: number | null;
  totalOver: number | null;
  cap: number;
} | null {
  const candidate = opts.prediction as NbaAutoModelOutput & {
    v1_probabilities?: {
      joint_evidence_used?: NbaJointEvidenceReceipt;
      conditional_margin_used?:import('../../automodel/nba/nbaConditionalMargin').NbaConditionalMarginReceipt;
      native_margin_used?:import('../../automodel/nba/nbaCompleteNativeMargin').NbaCompleteNativeMarginReceipt;
      native_total_reliability_used?:import("../../automodel/nba/nbaTotalReliability").NbaTotalReliabilityReceipt;
      native_total_used?:import('../../automodel/nba/nbaNativeTotal').NbaNativeTotalReceipt;
      margin_sd_used: number;
      total_sd_used: number;
      margin_distribution_used?: {
        family: "normal_residual" | "two_component_normal_mixture" | "winner_conditioned_normal_mixture" | "complete_native_model_mixture";
        core_sigma_multiplier: number;
        tail_weight: number;
        tail_sigma_multiplier: number;
      };
    };
    v1_breakdown?: { applied_caps: Array<{ cap: number }> };
  };
  if (!candidate.v1_probabilities) return null;
  const joint=candidate.v1_probabilities.joint_evidence_used;
  const jointLaw=joint?createNbaJointEvidenceLaw(joint,{margin:candidate.v1_probabilities.native_margin_used as import("../../automodel/nba/nbaNativeMarginLocation").NbaNativeLocationReceipt,total:candidate.v1_probabilities.native_total_reliability_used!}):null;
  const probabilities = jointLaw?{ml_home_win_prob:jointLaw.margin.survival(0),spread_home_cover_prob:opts.spreadHome===null?null:jointLaw.margin.survival(-opts.spreadHome),total_over_prob:opts.total===null?null:jointLaw.total.survival(opts.total)}:computeNbaMarketProbabilities({
    conditional_margin:candidate.v1_probabilities.conditional_margin_used,
    native_margin:candidate.v1_probabilities.native_margin_used,
    native_total:candidate.v1_probabilities.native_total_used,
    native_total_reliability:candidate.v1_probabilities.native_total_reliability_used,
    projected_home_margin: opts.prediction.predicted_home_score - opts.prediction.predicted_away_score,
    projected_total: opts.prediction.predicted_total,
    market_spread_home: opts.spreadHome,
    market_total: opts.total,
    margin_sd_base: candidate.v1_probabilities.margin_sd_used,
    total_sd_base: candidate.v1_probabilities.total_sd_used,
    margin_residual_mixture:
      candidate.v1_probabilities.margin_distribution_used?.family === "two_component_normal_mixture"
        ? {
            core_sigma_multiplier:
              candidate.v1_probabilities.margin_distribution_used.core_sigma_multiplier,
            tail_weight: candidate.v1_probabilities.margin_distribution_used.tail_weight,
            tail_sigma_multiplier:
              candidate.v1_probabilities.margin_distribution_used.tail_sigma_multiplier,
          }
        : undefined,
  });
  const caps = [
    opts.prediction.audit.confidence_ceiling,
    ...(candidate.v1_breakdown?.applied_caps.map((entry) => entry.cap) ?? []),
  ];
  return {
    mlHome: probabilities.ml_home_win_prob,
    spreadHome: probabilities.spread_home_cover_prob,
    totalOver: probabilities.total_over_prob,
    cap: Math.min(...caps),
  };
}

function confidenceFromProbability(probability: number, cap: number): number {
  return Math.round(Math.max(50, Math.min(cap, Math.max(probability, 1 - probability) * 100)) * 10) / 10;
}

function uniqueBooks(lines: NbaLineRow[]): string[] {
  const set = new Set<string>();
  for (const l of lines) set.add(l.sportsbook);
  return Array.from(set).sort();
}

function findOppFor(
  opps: NbaOpportunity[],
  market: "moneyline" | "spread" | "total",
  side: "home" | "away" | "over" | "under",
  line: number | null,
): NbaOpportunity | null {
  const matching = opps.filter(
    (o) => o.market_type === market && o.side === side,
  );
  if (matching.length === 0) return null;
  // Prefer the opportunity whose line matches the consensus (for spread/total).
  if (line !== null && (market === "spread" || market === "total")) {
    const lineMatch = matching.find((o) => o.line !== null && Math.abs(o.line - line) < 0.6);
    if (lineMatch) return lineMatch;
  }
  // Otherwise: highest EV.
  return matching.reduce((acc, cur) => {
    if (acc === null) return cur;
    const a = acc.ev_percentage ?? 0;
    const c = cur.ev_percentage ?? 0;
    return c > a ? cur : acc;
  }, null as NbaOpportunity | null);
}

function splitsSideOf(
  data: { bets: number | undefined; handle: number | undefined },
): SplitsSide | null {
  if (data.bets === undefined && data.handle === undefined) return null;
  return {
    bets_pct: data.bets ?? null,
    handle_pct: data.handle ?? null,
    divergence: classifyDivergence(data.bets, data.handle),
  };
}

// ─── Per-market builders ────────────────────────────────────────────

function buildMl(
  snapshot: NbaGameSnapshot,
  prediction: NbaAutoModelOutput,
  lines: NbaLineRow[],
  consensus: NbaMarketConsensus,
  splitsRow: NbaSplitsRow | null,
  opps: NbaOpportunity[],
  enforcePositiveModelEv: boolean,
  enforceMoneylineEvidenceGuard: boolean,
  gradeMarket: typeof gradeNbaMarket,
): MarketIntelligence {
  const pickSide = prediction.predicted_ml_winner;
  const pickLabel =
    pickSide === "home"
      ? `${snapshot.home_team.abbreviation} ML`
      : `${snapshot.away_team.abbreviation} ML`;

  const pickBest = bestPriceFor(lines, "moneyline", pickSide);
  const otherSide = pickSide === "home" ? "away" : "home";
  const otherBest = bestPriceFor(lines, "moneyline", otherSide);
  const pickOdds = pickBest.row?.odds_american ?? null;
  const otherOdds = otherBest.row?.odds_american ?? null;

  const fairReference = resolveNbaFairReference({
    lines,
    market: "moneyline",
    pickSide,
    pickLine: null,
    selectedSportsbook: pickBest.row?.sportsbook ?? null,
  });
  const noVigPick = fairReference.probability;

  const exact = exactLineProbability({ prediction, spreadHome: null, total: null });
  const modelHomeProb = exact?.mlHome ?? (
    prediction.predicted_ml_winner === "home"
      ? prediction.ml_confidence / 100
      : 1 - prediction.ml_confidence / 100
  );
  const modelProbOnPick = pickSide === "home" ? modelHomeProb : 1 - modelHomeProb;
  const modelConf = exact === null
    ? prediction.ml_confidence
    : confidenceFromProbability(modelProbOnPick, exact.cap);

  let band: MarketConflictBand;
  let edgePp: number | null;
  if (noVigPick === null) {
    band = "market_unavailable";
    edgePp = null;
  } else {
    const c = classifyMlConflict({ modelProb: modelProbOnPick, marketNoVigProb: noVigPick });
    band = c.band;
    edgePp = c.edge * 100;
  }

  const grade = gradeMarket({
    pick: pickSide,
    confidence: modelConf,
    band: pickOdds === null || noVigPick === null ? "market_unavailable" : band,
    edge: edgePp === null ? 0 : edgePp / 100,
    dataQualityTier: prediction.audit.data_quality_tier,
    injuriesKnown:
      snapshot.data_quality.home_injuries_known && snapshot.data_quality.away_injuries_known,
    market: "moneyline",
    currentPriceAmerican: pickOdds,
    modelProbabilityOnPick: modelProbOnPick,
    pairedOpposingPriceAmerican: pairedNbaOpposingPrice(lines, pickBest.row),
    moneylineEvidence: prediction.audit.professional_grade_context?.moneyline,
    continuousMarketDecision: prediction.audit.professional_grade_context?.continuousMarketDecision,
    namedBookPosture: prediction.audit.professional_grade_context?.namedBookPostures?.moneyline,
    enforceMoneylineEvidenceGuard,
    enforcePositiveModelEv,
  });
  const qualifiedMarketDirection = resolveNbaMoneylineDirectionalSignal(
    pickSide,
    prediction.audit.professional_grade_context?.moneyline,
  );

  const opp = findOppFor(opps, "moneyline", pickSide, null);

  const sm: NbaSplitsMl | null = splitsRow?.ml ?? null;
  const pickSplits = splitsSideOf({
    bets: pickSide === "home" ? sm?.bets_pct?.home : sm?.bets_pct?.away,
    handle: pickSide === "home" ? sm?.handle_pct?.home : sm?.handle_pct?.away,
  });
  const otherSplits = splitsSideOf({
    bets: otherSide === "home" ? sm?.bets_pct?.home : sm?.bets_pct?.away,
    handle: otherSide === "home" ? sm?.handle_pct?.home : sm?.handle_pct?.away,
  });
  const sharpSide: "pick" | "other" | "none" =
    pickSplits?.divergence === "strong_sharp" || pickSplits?.divergence === "mild_sharp"
      ? "pick"
      : otherSplits?.divergence === "strong_sharp" || otherSplits?.divergence === "mild_sharp"
        ? "other"
        : "none";

  return {
    market: "moneyline",
    pick_label: pickLabel,
    pick_side: pickSide,
    consensus_line: null,
    current_price: {
      odds_american: pickOdds,
      odds_decimal: americanToDecimal(pickOdds),
      sportsbook: pickBest.row?.sportsbook ?? null,
      fetched_at: pickBest.row?.fetched_at ?? null,
    },
    other_side_price: {
      odds_american: otherOdds,
      sportsbook: otherBest.row?.sportsbook ?? null,
    },
    per_book_pick_side: pickBest.perBook,
    per_book_other_side: otherBest.perBook,
    market_implied_prob_pick: americanToImpliedProb(pickOdds),
    market_no_vig_prob_pick: noVigPick,
    fair_reference_mode: fairReference.mode,
    fair_reference_books: fairReference.books,
    opp_fair_probability_pick: opp?.fair_probability ?? null,
    opp_ev_percentage_pick: opp?.ev_percentage ?? null,
    opp_market_width: opp?.market_width ?? null,
    opp_warnings: opp?.warnings ?? [],
    opp_possibly_stale: opp?.possibly_stale ?? false,
    model_confidence: modelConf,
    model_prob_on_pick: modelProbOnPick,
    edge_prob_pp: edgePp,
    edge_points: null,
    conflict_band: band,
    grade: grade.grade,
    grade_qualification_basis: grade.qualificationBasis,
    confidence_lean_assessment: grade.confidenceLeanAssessment,
    effective_confidence: grade.effectiveConfidence,
    best_angle_eligible: grade.bestAngleEligible,
    rationale: grade.rationale,
    qualified_market_direction: qualifiedMarketDirection,
    named_book_posture: prediction.audit.professional_grade_context?.namedBookPostures?.moneyline,
    splits: {
      pick_side: pickSplits,
      other_side: otherSplits,
      sharp_signal_side: sharpSide,
    },
    first_observed_at: earliestFetchedAt(lines.filter((l) => l.market_type === "moneyline")),
    movement_note: "First observed tracking only — no opener available",
  };
}

function buildSpread(
  snapshot: NbaGameSnapshot,
  prediction: NbaAutoModelOutput,
  lines: NbaLineRow[],
  consensus: NbaMarketConsensus,
  splitsRow: NbaSplitsRow | null,
  opps: NbaOpportunity[],
  enforcePositiveModelEv: boolean,
  gradeMarket: typeof gradeNbaMarket,
): MarketIntelligence {
  const consensusLineHome = consensus.spreadHome;
  const consensusExact = exactLineProbability({ prediction, spreadHome: consensusLineHome, total: null });
  const pickSide = selectNbaSideFromProbability({
    probability: consensusExact?.spreadHome ?? null,
    above: "home" as const,
    below: "away" as const,
    tie: prediction.predicted_spread_side,
  })
    ?? prediction.predicted_spread_side;
  const consensusPickLine = consensusLineHome === null
    ? null
    : pickSide === "home" ? consensusLineHome : -consensusLineHome;
  const executableOffer = selectBestNbaExecutableOffer({
    lines,
    market: "spread",
    pickSide,
    acceptedBooks: consensus.spreadAcceptedBooks,
    consensusPickLine,
    modelProbabilityAtPickLine: (pickLine) => {
      const homeLine = pickSide === "home" ? pickLine : -pickLine;
      const probability = exactLineProbability({ prediction, spreadHome: homeLine, total: null })?.spreadHome;
      if (probability === null || probability === undefined) return null;
      return pickSide === "home" ? probability : 1 - probability;
    },
  });
  const pickLine = executableOffer?.pick.line_value ?? consensusPickLine;
  const lineHomeFromMarket = pickLine === null
    ? null
    : pickSide === "home" ? pickLine : -pickLine;
  const exact = exactLineProbability({ prediction, spreadHome: lineHomeFromMarket, total: null });
  const pickCandidates = bestPriceFor(lines, "spread", pickSide, pickLine);
  const pickBest = {
    row: executableOffer?.pick ?? pickCandidates.row,
    perBook: pickCandidates.perBook,
  };
  const otherSide = pickSide === "home" ? "away" : "home";
  const otherCandidates = bestPriceFor(lines, "spread", otherSide, pickLine === null ? null : -pickLine);
  const otherBest = {
    row: executableOffer?.other ?? otherCandidates.row,
    perBook: otherCandidates.perBook,
  };
  const pickOdds = pickBest.row?.odds_american ?? null;
  const otherOdds = otherBest.row?.odds_american ?? null;

  const fairReference = resolveNbaFairReference({
    lines,
    market: "spread",
    pickSide,
    pickLine,
    selectedSportsbook: pickBest.row?.sportsbook ?? null,
  });
  const noVigPick = fairReference.probability;

  const modelProb = exact?.spreadHome === null || exact?.spreadHome === undefined
    ? prediction.spread_confidence / 100
    : pickSide === "home" ? exact.spreadHome : 1 - exact.spreadHome;
  const modelConf = exact === null
    ? prediction.spread_confidence
    : confidenceFromProbability(modelProb, exact.cap);
  // CONVENTION BOUNDARY (2026-06-10 bug fix):
  // `blendPosterior` produces `posterior_spread = home_score - away_score`
  // so its `predicted_spread_home` is POSITIVE when home wins (model convention).
  // `classifySpreadConflict` expects the BETTING convention where NEGATIVE means
  // home favored (matches the line "NYK -2" = NYK favored by 2). Negate here.
  //
  // Pre-fix bug surfaced when model predicted NYK +5.6 (home wins by ~6) but the
  // classifier interpreted +5.6 as "NYK is a 5.6-pt underdog", producing a
  // strong_conflict / caution grade despite the model agreeing with the line
  // direction. ML pick remained correctly "home" because that path uses
  // probability, not the spread sign — the spread market was the only one
  // affected. Confirmed via projection={home:111.2, away:105.6, spread_home:+5.6}.
  const modelHomeSpread = -prediction.predicted_spread_home;

  let band: MarketConflictBand;
  let edgePoints: number | null;
  if (lineHomeFromMarket === null) {
    band = "market_unavailable";
    edgePoints = null;
  } else {
    const c = classifySpreadConflict({
      modelSpreadHome: modelHomeSpread,
      marketSpreadHome: lineHomeFromMarket,
      pickSide,
    });
    band = c.band;
    edgePoints = c.edge;
  }

  const grade = gradeMarket({
    pick: pickSide,
    confidence: modelConf,
    band: pickOdds === null || noVigPick === null ? "market_unavailable" : band,
    edge: edgePoints === null ? 0 : edgePoints / 10,
    dataQualityTier: prediction.audit.data_quality_tier,
    injuriesKnown:
      snapshot.data_quality.home_injuries_known && snapshot.data_quality.away_injuries_known,
    market: "spread",
    independentEdgePoints: lineHomeFromMarket === null
      ? null
      : (prediction.audit.independent_home_score - prediction.audit.independent_away_score) + lineHomeFromMarket,
    readerQualified: prediction.audit.professional_grade_context?.spread.readQualified ?? false,
    readerCorrectionApplied: prediction.audit.professional_grade_context?.spread.correctionApplied ?? false,
    readerMagnitudePoints: prediction.audit.professional_grade_context?.spread.magnitudePoints ?? null,
    namedBookPosture: prediction.audit.professional_grade_context?.namedBookPostures?.spread,
    continuousMarketDecision: prediction.audit.professional_grade_context?.continuousMarketDecision,
    currentPriceAmerican: pickOdds,
    modelProbabilityOnPick: modelProb,
    pairedOpposingPriceAmerican: pairedNbaOpposingPrice(lines, pickBest.row),
    enforcePositiveModelEv,
  });

  const opp = findOppFor(opps, "spread", pickSide, pickLine);

  const ss: NbaSplitsSpread | null = splitsRow?.spread ?? null;
  const pickSplits = splitsSideOf({
    bets: pickSide === "home" ? ss?.bets_pct?.home : ss?.bets_pct?.away,
    handle: pickSide === "home" ? ss?.handle_pct?.home : ss?.handle_pct?.away,
  });
  const otherSplits = splitsSideOf({
    bets: otherSide === "home" ? ss?.bets_pct?.home : ss?.bets_pct?.away,
    handle: otherSide === "home" ? ss?.handle_pct?.home : ss?.handle_pct?.away,
  });
  const sharpSide: "pick" | "other" | "none" =
    pickSplits?.divergence === "strong_sharp" || pickSplits?.divergence === "mild_sharp"
      ? "pick"
      : otherSplits?.divergence === "strong_sharp" || otherSplits?.divergence === "mild_sharp"
        ? "other"
        : "none";

  const sideLineDisplay = pickLine;
  const pickAbbr =
    pickSide === "home" ? snapshot.home_team.abbreviation : snapshot.away_team.abbreviation;
  const pickLabel = formatNbaSpreadSelection(pickAbbr, sideLineDisplay);

  return {
    market: "spread",
    pick_label: pickLabel,
    named_book_posture: prediction.audit.professional_grade_context?.namedBookPostures?.spread,
    pick_side: pickSide,
    consensus_line: sideLineDisplay,
    current_price: {
      odds_american: pickOdds,
      odds_decimal: americanToDecimal(pickOdds),
      sportsbook: pickBest.row?.sportsbook ?? null,
      fetched_at: pickBest.row?.fetched_at ?? null,
    },
    other_side_price: {
      odds_american: otherOdds,
      sportsbook: otherBest.row?.sportsbook ?? null,
    },
    per_book_pick_side: pickBest.perBook,
    per_book_other_side: otherBest.perBook,
    market_implied_prob_pick: americanToImpliedProb(pickOdds),
    market_no_vig_prob_pick: noVigPick,
    fair_reference_mode: fairReference.mode,
    fair_reference_books: fairReference.books,
    opp_fair_probability_pick: opp?.fair_probability ?? null,
    opp_ev_percentage_pick: opp?.ev_percentage ?? null,
    opp_market_width: opp?.market_width ?? null,
    opp_warnings: opp?.warnings ?? [],
    opp_possibly_stale: opp?.possibly_stale ?? false,
    model_confidence: modelConf,
    model_prob_on_pick: modelProb,
    edge_prob_pp: null,
    edge_points: edgePoints,
    conflict_band: band,
    grade: grade.grade,
    grade_qualification_basis: grade.qualificationBasis,
    confidence_lean_assessment: grade.confidenceLeanAssessment,
    effective_confidence: grade.effectiveConfidence,
    best_angle_eligible: grade.bestAngleEligible,
    rationale: grade.rationale,
    splits: {
      pick_side: pickSplits,
      other_side: otherSplits,
      sharp_signal_side: sharpSide,
    },
    first_observed_at: earliestFetchedAt(lines.filter((l) => l.market_type === "spread")),
    movement_note: "First observed tracking only — no opener available",
  };
}

function buildTotal(
  snapshot: NbaGameSnapshot,
  prediction: NbaAutoModelOutput,
  lines: NbaLineRow[],
  consensus: NbaMarketConsensus,
  splitsRow: NbaSplitsRow | null,
  opps: NbaOpportunity[],
  enforcePositiveModelEv: boolean,
  gradeMarket: typeof gradeNbaMarket,
): MarketIntelligence {
  const consensusLine = consensus.totalLine;
  const consensusExact = exactLineProbability({ prediction, spreadHome: null, total: consensusLine });
  const pickSide = selectNbaSideFromProbability({
    probability: consensusExact?.totalOver ?? null,
    above: "over" as const,
    below: "under" as const,
    tie: prediction.predicted_total_side,
  })
    ?? prediction.predicted_total_side;
  const executableOffer = selectBestNbaExecutableOffer({
    lines,
    market: "total",
    pickSide,
    acceptedBooks: consensus.totalAcceptedBooks,
    consensusPickLine: consensusLine,
    modelProbabilityAtPickLine: (pickLine) => {
      const probability = exactLineProbability({ prediction, spreadHome: null, total: pickLine })?.totalOver;
      if (probability === null || probability === undefined) return null;
      return pickSide === "over" ? probability : 1 - probability;
    },
  });
  const line = executableOffer?.pick.line_value ?? consensusLine;
  const exact = exactLineProbability({ prediction, spreadHome: null, total: line });
  const pickCandidates = bestPriceFor(lines, "total", pickSide, line);
  const pickBest = {
    row: executableOffer?.pick ?? pickCandidates.row,
    perBook: pickCandidates.perBook,
  };
  const otherSide = pickSide === "over" ? "under" : "over";
  const otherCandidates = bestPriceFor(lines, "total", otherSide, line);
  const otherBest = {
    row: executableOffer?.other ?? otherCandidates.row,
    perBook: otherCandidates.perBook,
  };
  const pickOdds = pickBest.row?.odds_american ?? null;
  const otherOdds = otherBest.row?.odds_american ?? null;
  const fairReference = resolveNbaFairReference({
    lines,
    market: "total",
    pickSide,
    pickLine: line,
    selectedSportsbook: pickBest.row?.sportsbook ?? null,
  });
  const noVigPick = fairReference.probability;

  const modelProb = exact?.totalOver === null || exact?.totalOver === undefined
    ? prediction.total_confidence / 100
    : pickSide === "over" ? exact.totalOver : 1 - exact.totalOver;
  const modelConf = exact === null
    ? prediction.total_confidence
    : confidenceFromProbability(modelProb, exact.cap);
  const modelTotal = prediction.predicted_total;
  let band: MarketConflictBand;
  let edgePoints: number | null;
  if (line === null) {
    band = "market_unavailable";
    edgePoints = null;
  } else {
    const c = classifyTotalConflict({ modelTotal, marketTotal: line, pickSide });
    band = c.band;
    edgePoints = c.edge;
  }

  const grade = gradeMarket({
    pick: pickSide,
    confidence: modelConf,
    band: pickOdds === null || noVigPick === null ? "market_unavailable" : band,
    edge: edgePoints === null ? 0 : edgePoints / 15,
    dataQualityTier: prediction.audit.data_quality_tier,
    injuriesKnown:
      snapshot.data_quality.home_injuries_known && snapshot.data_quality.away_injuries_known,
    market: "total",
    independentEdgePoints: line === null
      ? null
      : prediction.audit.independent_home_score + prediction.audit.independent_away_score - line,
    readerQualified: prediction.audit.professional_grade_context?.total.readQualified ?? false,
    readerCorrectionApplied: prediction.audit.professional_grade_context?.total.correctionApplied ?? false,
    readerMagnitudePoints: prediction.audit.professional_grade_context?.total.magnitudePoints ?? null,
    namedBookPosture: prediction.audit.professional_grade_context?.namedBookPostures?.total,
    continuousMarketDecision: prediction.audit.professional_grade_context?.continuousMarketDecision,
    currentPriceAmerican: pickOdds,
    modelProbabilityOnPick: modelProb,
    pairedOpposingPriceAmerican: pairedNbaOpposingPrice(lines, pickBest.row),
    enforcePositiveModelEv,
  });

  const opp = findOppFor(opps, "total", pickSide, line);

  const st: NbaSplitsTotal | null = splitsRow?.total ?? null;
  const pickSplits = splitsSideOf({
    bets: pickSide === "over" ? st?.bets_pct?.over : st?.bets_pct?.under,
    handle: pickSide === "over" ? st?.handle_pct?.over : st?.handle_pct?.under,
  });
  const otherSplits = splitsSideOf({
    bets: otherSide === "over" ? st?.bets_pct?.over : st?.bets_pct?.under,
    handle: otherSide === "over" ? st?.handle_pct?.over : st?.handle_pct?.under,
  });
  const sharpSide: "pick" | "other" | "none" =
    pickSplits?.divergence === "strong_sharp" || pickSplits?.divergence === "mild_sharp"
      ? "pick"
      : otherSplits?.divergence === "strong_sharp" || otherSplits?.divergence === "mild_sharp"
        ? "other"
        : "none";

  const pickLabel = line !== null ? `${pickSide.toUpperCase()} ${line}` : pickSide.toUpperCase();

  return {
    market: "total",
    pick_label: pickLabel,
    named_book_posture: prediction.audit.professional_grade_context?.namedBookPostures?.total,
    pick_side: pickSide,
    consensus_line: line,
    current_price: {
      odds_american: pickOdds,
      odds_decimal: americanToDecimal(pickOdds),
      sportsbook: pickBest.row?.sportsbook ?? null,
      fetched_at: pickBest.row?.fetched_at ?? null,
    },
    other_side_price: {
      odds_american: otherOdds,
      sportsbook: otherBest.row?.sportsbook ?? null,
    },
    per_book_pick_side: pickBest.perBook,
    per_book_other_side: otherBest.perBook,
    market_implied_prob_pick: americanToImpliedProb(pickOdds),
    market_no_vig_prob_pick: noVigPick,
    fair_reference_mode: fairReference.mode,
    fair_reference_books: fairReference.books,
    opp_fair_probability_pick: opp?.fair_probability ?? null,
    opp_ev_percentage_pick: opp?.ev_percentage ?? null,
    opp_market_width: opp?.market_width ?? null,
    opp_warnings: opp?.warnings ?? [],
    opp_possibly_stale: opp?.possibly_stale ?? false,
    model_confidence: modelConf,
    model_prob_on_pick: modelProb,
    edge_prob_pp: null,
    edge_points: edgePoints,
    conflict_band: band,
    grade: grade.grade,
    grade_qualification_basis: grade.qualificationBasis,
    confidence_lean_assessment: grade.confidenceLeanAssessment,
    effective_confidence: grade.effectiveConfidence,
    best_angle_eligible: grade.bestAngleEligible,
    rationale: grade.rationale,
    splits: {
      pick_side: pickSplits,
      other_side: otherSplits,
      sharp_signal_side: sharpSide,
    },
    first_observed_at: earliestFetchedAt(lines.filter((l) => l.market_type === "total")),
    movement_note: "First observed tracking only — no opener available",
  };
}

// ─── Public composer ────────────────────────────────────────────────

export function buildNbaGameIntelligence(opts: {
  snapshot: NbaGameSnapshot;
  prediction: NbaAutoModelOutput;
  lines: NbaLineRow[];
  splitsRow: NbaSplitsRow | null;
  opportunities: NbaOpportunity[];
  injuriesSource: "verified_game_report" | "espn" | "none";
  /** Same-input audit hook; production uses the coherent exact-price gate. */
  enforcePositiveModelEv?: boolean;
  /** Same-input audit hook for the superseded Moneyline Best Angle path. */
  enforceMoneylineEvidenceGuard?: boolean;
  /** Explicit offline policy comparison, never selected by the sole writer. */
  legacyGradePolicyAudit?: boolean;
  /** Exact prior/current posture comparison on one frozen input. */
  includeR21GradePolicyAudit?: boolean;
}): NbaGameIntelligence {
  const consensus = buildNbaMarketConsensus(opts.lines
    .filter((line) => line.side !== null && (line.market_type === "moneyline" || line.market_type === "spread" || line.market_type === "total"))
    .map((line) => ({
      sportsbook: line.sportsbook,
      market_type: line.market_type as "moneyline" | "spread" | "total",
      side: line.side!,
      line_value: line.line_value,
      odds_american: line.odds_american,
    })));
  const enforcePositiveModelEv = opts.enforcePositiveModelEv ?? true;
  const enforceMoneylineEvidenceGuard = opts.enforceMoneylineEvidenceGuard ?? true;
  const gradePolicyAudit: NonNullable<NbaGameIntelligence["grade_policy_audit"]> = [];
  const gradeMarket: typeof gradeNbaMarket = opts.legacyGradePolicyAudit
    ? gradeNbaLegacyMarketForAudit
    : opts.includeR21GradePolicyAudit
      ? (input) => {
        if (input.market === undefined) throw new Error("NBA grade audit requires a market");
        const r21 = gradeNbaR21MarketForAudit(input);
        const r22 = gradeNbaMarket(input);
        gradePolicyAudit.push({ market: input.market, r21, r22 });
        return r22;
      }
      : gradeNbaMarket;
  const ml = buildMl(
    opts.snapshot,
    opts.prediction,
    opts.lines,
    consensus,
    opts.splitsRow,
    opts.opportunities,
    enforcePositiveModelEv,
    enforceMoneylineEvidenceGuard,
    gradeMarket,
  );
  const spread = buildSpread(opts.snapshot, opts.prediction, opts.lines, consensus, opts.splitsRow, opts.opportunities, enforcePositiveModelEv, gradeMarket);
  const total = buildTotal(opts.snapshot, opts.prediction, opts.lines, consensus, opts.splitsRow, opts.opportunities, enforcePositiveModelEv, gradeMarket);

  const books = uniqueBooks(opts.lines);
  const sources: SourceBadges = {
    has_lines: opts.lines.length > 0,
    has_splits: opts.splitsRow !== null,
    has_opportunities: opts.opportunities.length > 0,
    book_count: books.length,
    limited_book_coverage: books.length <= 2,
    books,
    injuries_source: opts.injuriesSource,
    splits_source: opts.splitsRow !== null ? "sportsbook" : null,
    splits_sportsbook: opts.splitsRow?.sportsbook ?? null,
    splits_fetched_at: opts.splitsRow?.fetched_at ?? null,
  };

  // Top grade across the three markets — for Quick Read.
  const order: GradeOutput["grade"][] = ["best_angle", "lean", "watch", "caution", "no_play", "no_market", "held"];
  const rankedMarkets = [ml, spread, total].sort((a, b) => order.indexOf(a.grade) - order.indexOf(b.grade));
  const topMarketIntel = rankedMarkets[0];
  return {
    grade_policy_release: opts.legacyGradePolicyAudit ? undefined : NBA_GRADE_POLICY_RELEASE,
    game_external_id: opts.snapshot.game_external_id,
    ml,
    spread,
    total,
    sources,
    top_grade: topMarketIntel.grade,
    top_market: topMarketIntel.market,
    ...(opts.includeR21GradePolicyAudit ? { grade_policy_audit: gradePolicyAudit } : {}),
  };
}
