export const FOOTBALL_CROSS_MARKET_COHERENCE_RELEASE =
  "football_cross_market_coherence_2026_12_01_r16_cfb_native_total_contract" as const;

const EPSILON = 1e-9;
const EV_TOLERANCE = 1e-8;
const DEFAULT_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS = 0.25;
export const CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS = 0.5;
export const NFL_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS = 1.0;

export type FootballCoherenceSport = "nfl" | "cfb";
export type FootballCoherenceMarket = "moneyline" | "spread" | "total";
export type FootballCoherenceSide = "home" | "away" | "over" | "under";

export type FootballCoherenceForecast = {
  expectedAwayPoints: number;
  expectedHomePoints: number;
  representativeScore: { away: number; home: number };
  awayWinProbability: number;
  homeWinProbability: number;
  pmf?: Array<{ away: number; home: number; probability: number }>;
  marginDistribution?: { values: number[]; probabilities: number[] };
  totalDistribution?: { values: number[]; probabilities: number[] };
};

export type FootballCoherenceDecision = {
  market: FootballCoherenceMarket;
  side: string;
  grade: string;
  modelProbability: number;
  marketFairProbability: number;
  expectedValue: number;
  /**
   * Optional two-axis execution state. When absent, the validator preserves
   * the legacy contract that an actionable grade must also have positive
   * exact-price value. CFB r54 supplies this explicitly so a confidence
   * actionable may truthfully be a zero-stake Shop.
   */
  executionStatus?: "bet" | "shop";
  /** NFL conditional side probability uses this refund mass for unconditional EV; absent legacy NFL tuples retain conditional EV. */
  pushProbability?: number;
  calibrationFamily?: string;
  evaluatedQuote: {
    line: number | null;
    price: number;
    sportsbook: string;
    observedAt: string;
  };
};

export type FootballCoherenceIssueCode =
  | "forecast_probability_mass"
  | "forecast_distribution_mass"
  | "forecast_expected_score_identity"
  | "forecast_winner_score_disagreement"
  | "forecast_representative_winner_disagreement"
  | "market_count"
  | "duplicate_market"
  | "decision_probability"
  | "decision_fair_probability"
  | "decision_side_identity"
  | "decision_forecast_side_disagreement"
  | "decision_pmf_probability_mismatch"
  | "decision_pmf_push_mismatch"
  | "decision_quote"
  | "decision_ev_mismatch"
  | "decision_execution_status_mismatch"
  | "actionable_nonpositive_value"
  | "ml_spread_event_containment";

export type FootballCoherenceIssue = {
  code: FootballCoherenceIssueCode;
  detail: string;
};

export type FootballCoherenceExplanation = {
  code: "price_or_threshold_divergence";
  markets: ["moneyline", "spread"];
  detail: string;
} | {
  code: "pmf_mean_direction_divergence";
  markets: [FootballCoherenceMarket];
  detail: string;
  metadata: { pmfSide: FootballCoherenceSide; meanSide: FootballCoherenceSide;
    selectedProbability: number; pushProbability: number; line: number | null;
    expectedAwayPoints: number; expectedHomePoints: number; meanDistance: number };
};

export type FootballCoherenceReport = {
  release: typeof FOOTBALL_CROSS_MARKET_COHERENCE_RELEASE;
  sport: FootballCoherenceSport;
  providerGameId: string;
  passed: boolean;
  fatalIssues: FootballCoherenceIssue[];
  explanations: FootballCoherenceExplanation[];
  checkedMarkets: FootballCoherenceMarket[];
};

/**
 * Projects a calibrated home-cover probability onto the mathematical event
 * relationship between winning and covering the exact home spread.
 */
export function constrainHomeCoverProbability(args: {
  homeWinProbability: number;
  homeCoverProbability: number;
  homeSpread: number;
  pushProbability?: number;
}): number {
  assertOpenProbability(args.homeWinProbability, "homeWinProbability");
  assertOpenProbability(args.homeCoverProbability, "homeCoverProbability");
  if (!Number.isFinite(args.homeSpread)) throw new Error("homeSpread must be finite.");
  const pushProbability = args.pushProbability ?? 0;
  if (!Number.isFinite(pushProbability) || pushProbability < 0 || pushProbability >= 1) {
    throw new Error("pushProbability must be between zero inclusive and one exclusive.");
  }
  if (args.homeSpread > 0) {
    const minimum = args.homeWinProbability / (1 - pushProbability);
    if (minimum >= 1) throw new Error("Home-win and push probabilities leave no valid underdog-cover interval.");
    return Math.max(args.homeCoverProbability, minimum);
  }
  if (args.homeSpread < 0) {
    const maximum = (args.homeWinProbability - pushProbability) / (1 - pushProbability);
    if (maximum <= 0) throw new Error("Home-win and push probabilities leave no valid favorite-cover interval.");
    return Math.min(args.homeCoverProbability, maximum);
  }
  return args.homeWinProbability;
}

export function auditFootballCrossMarketCoherence(args: {
  sport: FootballCoherenceSport;
  providerGameId: string;
  awayTeam: string;
  homeTeam: string;
  forecast: FootballCoherenceForecast;
  decisions: FootballCoherenceDecision[];
  unavailableMarkets?: FootballCoherenceMarket[];
  allowWholeGameOperationalHold?: boolean;
  requireDecisionSideFromForecast?: boolean;
  /** Prospective NFL only: exact PMF probability/settlement is authoritative;
   * line-relative mean/median disagreement is explanatory, never a score edit. */
  nflPmfSideAuthority?: boolean;
  /** Prospective CFB Total only: native Win+.5Push owns the side; mean remains a diagnostic. */
  cfbNativeTotalSideAuthority?: boolean;
  allowPmfVerifiedProbabilityEndpoints?: boolean;
  publicScoreDirectionTolerancePoints?: number;
  allowForecastSideCalibrationFamilies?: string[];
  decisionSideProbabilityConvention?: "half_push" | "exclude_push";
}): FootballCoherenceReport {
  const fatalIssues: FootballCoherenceIssue[] = [];
  const explanations: FootballCoherenceExplanation[] = [];
  const explicitScoreDirectionTolerance = args.publicScoreDirectionTolerancePoints;
  if (explicitScoreDirectionTolerance !== undefined &&
      (!Number.isFinite(explicitScoreDirectionTolerance) || explicitScoreDirectionTolerance < 0)) {
    throw new Error("publicScoreDirectionTolerancePoints must be finite and nonnegative.");
  }
  auditForecast(
    args.forecast,
    fatalIssues,
    args.allowPmfVerifiedProbabilityEndpoints === true,
    explicitScoreDirectionTolerance ?? null,
  );

  const unavailable = args.unavailableMarkets ?? [];
  const markets = [...args.decisions.map((decision) => decision.market), ...unavailable];
  const uniqueMarkets = new Set(markets);
  if (uniqueMarkets.size !== markets.length) {
    fatalIssues.push({ code: "duplicate_market", detail: `Duplicate evaluated/unavailable markets: ${markets.join(",")}.` });
  }
  const wholeGameHold = args.allowWholeGameOperationalHold === true && markets.length === 0;
  if (!wholeGameHold && (markets.length !== 3 || uniqueMarkets.size !== 3)) {
    fatalIssues.push({ code: "market_count", detail: `Expected three market dispositions; received ${markets.length}.` });
  }

  const normalized = args.decisions.map((decision) => normalizeDecision({
    sport: args.sport,
    awayTeam: args.awayTeam,
    homeTeam: args.homeTeam,
    decision,
    fatalIssues,
  }));
  const byMarket = new Map(normalized.map((decision) => [decision.market, decision]));
  const nflPmfSideAuthority = args.sport === "nfl" && args.nflPmfSideAuthority === true;
  const cfbNativeTotalSideAuthority = args.sport === "cfb" && args.cfbNativeTotalSideAuthority === true;
  if (args.requireDecisionSideFromForecast || nflPmfSideAuthority || cfbNativeTotalSideAuthority) {
    const scoreDirectionTolerance =
      args.publicScoreDirectionTolerancePoints ?? DEFAULT_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS;
    for (const decision of normalized) {
      const nativeSideAuthority = nflPmfSideAuthority || cfbNativeTotalSideAuthority && decision.market === "total";
      if (!decision.selectedSide || decision.market !== "moneyline" && decision.line === null) continue;
      if (
        !nativeSideAuthority && decision.calibrationFamily &&
        args.allowForecastSideCalibrationFamilies?.includes(decision.calibrationFamily)
      ) continue;
      const forecastSide = selectedForecastSideAtDecision(
        args.forecast,
        decision,
        nflPmfSideAuthority ? "exclude_push" : nativeSideAuthority ? "half_push" : args.decisionSideProbabilityConvention ?? "half_push",
      );
      if (forecastSide === null) {
        fatalIssues.push({
          code: "decision_forecast_side_disagreement",
          detail: `${decision.market} cannot be verified against the released joint PMF.`,
        });
      } else if (nativeSideAuthority) {
        if (forecastSide.pmf !== decision.selectedSide) {
          fatalIssues.push({ code: "decision_forecast_side_disagreement",
            detail: `${decision.market} decision ${decision.selectedSide}; released PMF selects ${forecastSide.pmf}; line ${decision.line}.` });
        }
        const mass = cfbNativeTotalSideAuthority && decision.market === "total"
          ? releasedCfbTotalDecisionMass(args.forecast, decision)
          : releasedNflDecisionMass(args.forecast, decision);
        if (!mass) {
          fatalIssues.push({ code: "decision_forecast_side_disagreement",
            detail: `${decision.market} exact probability/refund mass cannot be verified against the released PMF.` });
          continue;
        }
        const probabilityMatches = Math.abs(decision.modelProbability - mass.selectedProbability) <= EV_TOLERANCE;
        const pushMatches = Math.abs((decision.pushProbability ?? 0) - mass.pushProbability) <= EV_TOLERANCE;
        if (!probabilityMatches) fatalIssues.push({ code: "decision_pmf_probability_mismatch",
          detail: `${decision.market} decision probability ${decision.modelProbability}; released PMF selected probability ${mass.selectedProbability}; line ${decision.line}.` });
        if (!pushMatches) fatalIssues.push({ code: "decision_pmf_push_mismatch",
          detail: `${decision.market} decision refund mass ${decision.pushProbability ?? 0}; released PMF refund mass ${mass.pushProbability}; line ${decision.line}.` });
        if (forecastSide.pmf === decision.selectedSide && probabilityMatches && pushMatches &&
            decision.market !== "moneyline" && forecastSide.mean !== decision.selectedSide) {
          explanations.push({ code: "pmf_mean_direction_divergence", markets: [decision.market],
            detail: `${decision.market} ${decision.selectedSide} has released PMF probability ${mass.selectedProbability}; ` +
              `the same distribution's mean points ${forecastSide.mean} at line ${decision.line} ` +
              `(distance ${forecastSide.meanDistance}). The mean score and PMF-selected pick are preserved.`,
            metadata: { pmfSide: forecastSide.pmf, meanSide: forecastSide.mean,
              selectedProbability: mass.selectedProbability, pushProbability: mass.pushProbability, line: decision.line,
              expectedAwayPoints: args.forecast.expectedAwayPoints, expectedHomePoints: args.forecast.expectedHomePoints,
              meanDistance: forecastSide.meanDistance } });
        }
      } else if (
        forecastSide.pmf !== decision.selectedSide ||
        forecastSide.meanDistance > scoreDirectionTolerance && forecastSide.mean !== decision.selectedSide
      ) {
        fatalIssues.push({
          code: "decision_forecast_side_disagreement",
          detail: `${decision.market} decision ${decision.selectedSide}; PMF ${forecastSide.pmf}; expected-score direction ${forecastSide.mean}; distance ${forecastSide.meanDistance}; line ${decision.line}.`,
        });
      }
    }
  }
  const moneyline = byMarket.get("moneyline");
  const spread = byMarket.get("spread");
  if (moneyline && spread && moneyline.selectedSide && spread.selectedSide && spread.line !== null) {
    const homeWinProbability = moneyline.selectedSide === "home"
      ? moneyline.modelProbability
      : 1 - moneyline.modelProbability;
    const homeCoverProbability = spread.selectedSide === "home"
      ? spread.modelProbability
      : 1 - spread.modelProbability;
    const homeSpread = spread.selectedSide === "home" ? spread.line : -spread.line;
    const pushProbability = spread.pushProbability ?? spreadPushProbability(args.forecast, homeSpread);
    const valid = containsSpreadEvent({
      sport: args.sport,
      homeWinProbability,
      homeCoverProbability,
      homeSpread,
      pushProbability,
    });
    if (!valid) {
      fatalIssues.push({
        code: "ml_spread_event_containment",
        detail: `home line ${homeSpread}, win ${homeWinProbability}, cover ${homeCoverProbability}, push ${pushProbability}.`,
      });
    }
    if (moneyline.grade !== spread.grade) {
      explanations.push({
        code: "price_or_threshold_divergence",
        markets: ["moneyline", "spread"],
        detail: `ML ${moneyline.grade} at ${moneyline.price} (EV ${moneyline.expectedValue}); ` +
          `Spread ${spread.grade} ${signed(spread.line)} at ${spread.price} (EV ${spread.expectedValue}).`,
      });
    }
  }

  return {
    release: FOOTBALL_CROSS_MARKET_COHERENCE_RELEASE,
    sport: args.sport,
    providerGameId: args.providerGameId,
    passed: fatalIssues.length === 0,
    fatalIssues,
    explanations,
    checkedMarkets: [...uniqueMarkets].sort(),
  };
}

function selectedForecastSideAtDecision(
  forecast: FootballCoherenceForecast,
  decision: ReturnType<typeof normalizeDecision>,
  probabilityConvention: "half_push" | "exclude_push",
): { pmf: FootballCoherenceSide; mean: FootballCoherenceSide; meanDistance: number } | null {
  if (!decision.selectedSide) return null;
  const expectedMarginHome = forecast.expectedHomePoints - forecast.expectedAwayPoints;
  const expectedTotal = forecast.expectedHomePoints + forecast.expectedAwayPoints;
  if (decision.market === "moneyline") {
    const home = forecast.homeWinProbability;
    return {
      pmf: home >= 0.5 ? "home" : "away",
      mean: expectedMarginHome >= 0 ? "home" : "away",
      meanDistance: Math.abs(expectedMarginHome),
    };
  }
  if (decision.line === null) return null;
  if (decision.market === "total") {
    const over = forecast.pmf && forecast.pmf.length > 0
      ? sideProbability(
          forecast.pmf.map((cell) => ({
            score: cell.home + cell.away - decision.line!,
            probability: cell.probability,
          })),
          probabilityConvention,
        )
      : distributionSideProbability(forecast.totalDistribution, decision.line, probabilityConvention);
    if (over === null) return null;
    return {
      pmf: over >= 0.5 ? "over" : "under",
      mean: expectedTotal >= decision.line ? "over" : "under",
      meanDistance: Math.abs(expectedTotal - decision.line),
    };
  }
  if (decision.selectedSide !== "home" && decision.selectedSide !== "away") return null;
  const homeSpread = decision.selectedSide === "home" ? decision.line : -decision.line;
  const homeCover = forecast.pmf && forecast.pmf.length > 0
    ? sideProbability(
        forecast.pmf.map((cell) => ({
          score: cell.home - cell.away + homeSpread,
          probability: cell.probability,
        })),
        probabilityConvention,
      )
    : distributionSideProbability(forecast.marginDistribution, -homeSpread, probabilityConvention);
  if (homeCover === null) return null;
  return {
    pmf: homeCover >= 0.5 ? "home" : "away",
    mean: expectedMarginHome + homeSpread >= 0 ? "home" : "away",
    meanDistance: Math.abs(expectedMarginHome + homeSpread),
  };
}

/** Exact CFB Total convention: unconditional win plus half refunded push. */
function releasedCfbTotalDecisionMass(forecast: FootballCoherenceForecast, decision: ReturnType<typeof normalizeDecision>): { selectedProbability: number; pushProbability: number } | null {
  if (decision.market !== "total" || decision.line === null || !forecast.pmf?.length ||
      forecast.pmf.some(c => !Number.isInteger(c.home) || !Number.isInteger(c.away) || c.home < 0 || c.away < 0 || !Number.isFinite(c.probability) || c.probability < 0) ||
      Math.abs(forecast.pmf.reduce((s,c) => s+c.probability,0)-1)>0.000002) return null;
  let over=0,under=0,push=0;
  for(const c of forecast.pmf){const d=c.home+c.away-decision.line;if(d>EPSILON)over+=c.probability;else if(d< -EPSILON)under+=c.probability;else push+=c.probability;}
  return { selectedProbability:(decision.selectedSide === "over" ? over : under)+0.5*push,pushProbability:push };
}

/** Verify the actual selected probability and refund mass, not just the name
 * of the more likely side. NFL ML conditions on a decided game with no refund
 * field; spread/total retain their unconditional exact-line refund mass. */
function releasedNflDecisionMass(
  forecast: FootballCoherenceForecast,
  decision: ReturnType<typeof normalizeDecision>,
): { selectedProbability: number; pushProbability: number } | null {
  const rows = forecast.pmf && forecast.pmf.length > 0
    ? forecast.pmf.map(cell => ({ score: decision.market === "total"
        ? cell.home + cell.away : cell.home - cell.away, probability: cell.probability }))
    : (() => {
      const distribution = decision.market === "total" ? forecast.totalDistribution : forecast.marginDistribution;
      return distribution?.values.map((score,index) => ({ score, probability: distribution.probabilities[index]! }));
    })();
  if (!rows?.length || rows.some(row => !Number.isFinite(row.score) || !Number.isFinite(row.probability) || row.probability < 0) ||
      Math.abs(rows.reduce((sum,row) => sum + row.probability,0) - 1) > 0.000002) return null;
  const threshold = decision.market === "moneyline" ? 0 : decision.market === "total" ? decision.line
    : decision.selectedSide === "home" ? -decision.line! : decision.line;
  if (threshold === null || !Number.isFinite(threshold)) return null;
  let positive=0, negative=0, push=0;
  for (const row of rows) {
    if (row.score > threshold + EPSILON) positive += row.probability;
    else if (row.score < threshold - EPSILON) negative += row.probability;
    else push += row.probability;
  }
  const decided=positive+negative;
  if (decided <= EPSILON) return null;
  const first = decision.market === "total" ? decision.selectedSide === "over" : decision.selectedSide === "home";
  return { selectedProbability: (first ? positive : negative) / decided,
    pushProbability: decision.market === "moneyline" ? 0 : push };
}

function distributionSideProbability(
  distribution: FootballCoherenceForecast["marginDistribution"],
  threshold: number,
  probabilityConvention: "half_push" | "exclude_push",
): number | null {
  if (!distribution || !validDistribution(distribution)) return null;
  return sideProbability(
    distribution.values.map((value, index) => ({
      score: value - threshold,
      probability: distribution.probabilities[index]!,
    })),
    probabilityConvention,
  );
}

function sideProbability(
  rows: Array<{ score: number; probability: number }>,
  probabilityConvention: "half_push" | "exclude_push",
): number | null {
  let positive = 0;
  let negative = 0;
  let push = 0;
  for (const row of rows) {
    if (row.score > EPSILON) positive += row.probability;
    else if (row.score < -EPSILON) negative += row.probability;
    else push += row.probability;
  }
  if (probabilityConvention === "exclude_push") {
    const decided = positive + negative;
    return decided > EPSILON ? positive / decided : null;
  }
  return positive + 0.5 * push;
}

export function assertFootballCrossMarketCoherence(
  args: Parameters<typeof auditFootballCrossMarketCoherence>[0],
): FootballCoherenceReport {
  const report = auditFootballCrossMarketCoherence(args);
  if (!report.passed) {
    throw new Error(
      `${args.sport.toUpperCase()} cross-market coherence failed for ${args.providerGameId}: ` +
      report.fatalIssues.map((issue) => `${issue.code}(${issue.detail})`).join("; "),
    );
  }
  return report;
}

function auditForecast(
  forecast: FootballCoherenceForecast,
  issues: FootballCoherenceIssue[],
  allowPmfVerifiedProbabilityEndpoints: boolean,
  verifiedPmfDirectionTolerancePoints: number | null,
): void {
  const probabilities = [forecast.awayWinProbability, forecast.homeWinProbability];
  const endpointsAllowed = allowPmfVerifiedProbabilityEndpoints && Boolean(forecast.pmf);
  if (probabilities.some((value) => !Number.isFinite(value) || value < 0 || value > 1 || (!endpointsAllowed && (value === 0 || value === 1))) ||
      Math.abs(probabilities[0]! + probabilities[1]! - 1) > 0.000002) {
    issues.push({ code: "forecast_probability_mass", detail: `Away/home win probabilities are ${probabilities.join("/")}.` });
  }
  const expectedMargin = forecast.expectedHomePoints - forecast.expectedAwayPoints;
  const forecastDirection = direction(forecast.homeWinProbability - forecast.awayWinProbability);
  const narrowVerifiedPmfMeanMedianCross = Boolean(forecast.pmf) &&
    verifiedPmfDirectionTolerancePoints !== null &&
    Math.abs(expectedMargin) <= verifiedPmfDirectionTolerancePoints;
  if (direction(expectedMargin) !== forecastDirection && !narrowVerifiedPmfMeanMedianCross) {
    issues.push({ code: "forecast_winner_score_disagreement", detail: `Expected margin ${expectedMargin}, home win ${forecast.homeWinProbability}.` });
  }
  const representativeMargin = forecast.representativeScore.home - forecast.representativeScore.away;
  if (direction(representativeMargin) !== forecastDirection && !narrowVerifiedPmfMeanMedianCross) {
    issues.push({ code: "forecast_representative_winner_disagreement", detail: `Representative margin ${representativeMargin}, home win ${forecast.homeWinProbability}.` });
  }
  if (forecast.pmf) auditPmfForecast(forecast, issues);
  if (forecast.marginDistribution && forecast.totalDistribution) auditMarginalForecast(forecast, issues);
}

function auditPmfForecast(forecast: FootballCoherenceForecast, issues: FootballCoherenceIssue[]): void {
  const pmf = forecast.pmf!;
  const mass = pmf.reduce((sum, cell) => sum + cell.probability, 0);
  if (pmf.length === 0 || pmf.some((cell) => !Number.isFinite(cell.probability) || cell.probability < 0) || Math.abs(mass - 1) > 0.000002) {
    issues.push({ code: "forecast_distribution_mass", detail: `Joint PMF mass ${mass}.` });
    return;
  }
  const away = pmf.reduce((sum, cell) => sum + cell.away * cell.probability, 0);
  const home = pmf.reduce((sum, cell) => sum + cell.home * cell.probability, 0);
  const homeWin = pmf.reduce((sum, cell) => sum + (cell.home > cell.away ? 1 : cell.home === cell.away ? 0.5 : 0) * cell.probability, 0);
  if (Math.abs(away - forecast.expectedAwayPoints) > 0.000002 ||
      Math.abs(home - forecast.expectedHomePoints) > 0.000002 ||
      Math.abs(homeWin - forecast.homeWinProbability) > 0.000002) {
    issues.push({
      code: "forecast_expected_score_identity",
      detail: `PMF away/home/win ${away}/${home}/${homeWin}; published ${forecast.expectedAwayPoints}/${forecast.expectedHomePoints}/${forecast.homeWinProbability}.`,
    });
  }
}

function auditMarginalForecast(forecast: FootballCoherenceForecast, issues: FootballCoherenceIssue[]): void {
  const margin = forecast.marginDistribution!;
  const total = forecast.totalDistribution!;
  if (!validDistribution(margin) || !validDistribution(total)) {
    issues.push({ code: "forecast_distribution_mass", detail: "Margin or Total distribution is incomplete." });
    return;
  }
  const expectedMargin = meanDistribution(margin);
  const expectedTotal = meanDistribution(total);
  const away = (expectedTotal - expectedMargin) / 2;
  const home = (expectedTotal + expectedMargin) / 2;
  let homeWins = 0;
  let awayWins = 0;
  margin.values.forEach((value, index) => {
    if (value > 0) homeWins += margin.probabilities[index]!;
    else if (value < 0) awayWins += margin.probabilities[index]!;
  });
  const decided = Math.max(homeWins + awayWins, 1e-12);
  const homeWin = homeWins / decided;
  if (Math.abs(away - forecast.expectedAwayPoints) > 0.000002 ||
      Math.abs(home - forecast.expectedHomePoints) > 0.000002 ||
      Math.abs(homeWin - forecast.homeWinProbability) > 0.000002) {
    issues.push({
      code: "forecast_expected_score_identity",
      detail: `Marginals away/home/win ${away}/${home}/${homeWin}; published ${forecast.expectedAwayPoints}/${forecast.expectedHomePoints}/${forecast.homeWinProbability}.`,
    });
  }
}

function normalizeDecision(args: {
  sport: FootballCoherenceSport;
  awayTeam: string;
  homeTeam: string;
  decision: FootballCoherenceDecision;
  fatalIssues: FootballCoherenceIssue[];
}) {
  const { decision } = args;
  if (!Number.isFinite(decision.modelProbability) || decision.modelProbability <= 0 || decision.modelProbability >= 1) {
    args.fatalIssues.push({ code: "decision_probability", detail: `${decision.market} model probability ${decision.modelProbability}.` });
  }
  if (!Number.isFinite(decision.marketFairProbability) || decision.marketFairProbability <= 0 || decision.marketFairProbability >= 1) {
    args.fatalIssues.push({ code: "decision_fair_probability", detail: `${decision.market} fair probability ${decision.marketFairProbability}.` });
  }
  if (decision.pushProbability !== undefined && (!Number.isFinite(decision.pushProbability) ||
      decision.pushProbability < 0 || decision.pushProbability > 1)) {
    args.fatalIssues.push({ code: "decision_probability", detail: `${decision.market} push probability ${decision.pushProbability}.` });
  }
  const price = decision.evaluatedQuote.price;
  const line = decision.evaluatedQuote.line;
  if (!decision.evaluatedQuote.sportsbook || !Number.isFinite(price) || price === 0 ||
      !Number.isFinite(Date.parse(decision.evaluatedQuote.observedAt)) ||
      (decision.market === "moneyline" ? line !== null : !Number.isFinite(line))) {
    args.fatalIssues.push({ code: "decision_quote", detail: `${decision.market} quote is incomplete.` });
  }
  const selectedSide = decisionSide(args.sport, args.awayTeam, args.homeTeam, decision);
  if (!selectedSide) {
    args.fatalIssues.push({ code: "decision_side_identity", detail: `${decision.market} side ${decision.side} is not a game/market side.` });
  } else if (!sideLineIdentity(args.sport, decision)) {
    args.fatalIssues.push({ code: "decision_side_identity", detail: `${decision.market} side ${decision.side} disagrees with line ${line}.` });
  }
  const recomputedEv = args.sport === "cfb"
    ? cfbExpectedValue(decision.modelProbability, decision.pushProbability ?? 0, price)
    : (1 - (decision.pushProbability ?? 0)) * expectedValue(decision.modelProbability, price);
  if (Number.isFinite(recomputedEv) && Math.abs(recomputedEv - decision.expectedValue) > EV_TOLERANCE) {
    args.fatalIssues.push({ code: "decision_ev_mismatch", detail: `${decision.market} stored/recomputed EV ${decision.expectedValue}/${recomputedEv}.` });
  }
  if (decision.executionStatus === "bet" && decision.expectedValue < -EV_TOLERANCE) {
    args.fatalIssues.push({
      code: "decision_execution_status_mismatch",
      detail: `${decision.market} Bet has negative EV ${decision.expectedValue}.`,
    });
  }
  if (decision.executionStatus === "shop" && decision.expectedValue >= -EV_TOLERANCE) {
    args.fatalIssues.push({
      code: "decision_execution_status_mismatch",
      detail: `${decision.market} Shop has nonnegative EV ${decision.expectedValue}.`,
    });
  }
  const legacyOrDisplayedBet = decision.executionStatus === undefined || decision.executionStatus === "bet";
  if (isActionable(decision.grade) && legacyOrDisplayedBet &&
      (decision.expectedValue < -EV_TOLERANCE || decision.modelProbability <= decision.marketFairProbability)) {
    args.fatalIssues.push({
      code: "actionable_nonpositive_value",
      detail: `${decision.market} ${decision.grade} has EV ${decision.expectedValue} and gap ${decision.modelProbability - decision.marketFairProbability}.`,
    });
  }
  return {
    ...decision,
    selectedSide,
    line,
    price,
  };
}

function decisionSide(
  sport: FootballCoherenceSport,
  awayTeam: string,
  homeTeam: string,
  decision: FootballCoherenceDecision,
): FootballCoherenceSide | null {
  if (decision.market === "total") {
    return decision.side.startsWith("Over ") ? "over" : decision.side.startsWith("Under ") ? "under" : null;
  }
  if (decision.market === "moneyline") {
    return decision.side === homeTeam ? "home" : decision.side === awayTeam ? "away" : null;
  }
  if (sport === "nfl") {
    return decision.side === homeTeam ? "home" : decision.side === awayTeam ? "away" : null;
  }
  return decision.side.startsWith(`${homeTeam} `) ? "home" : decision.side.startsWith(`${awayTeam} `) ? "away" : null;
}

function cfbExpectedValue(probabilityIncludingHalfPush: number, pushProbability: number, price: number): number {
  const winProbability = Math.max(0, probabilityIncludingHalfPush - 0.5 * pushProbability);
  const lossProbability = Math.max(0, 1 - probabilityIncludingHalfPush - 0.5 * pushProbability);
  return winProbability * profitOne(price) - lossProbability;
}

function sideLineIdentity(sport: FootballCoherenceSport, decision: FootballCoherenceDecision): boolean {
  if (decision.market === "moneyline") return decision.evaluatedQuote.line === null;
  const line = decision.evaluatedQuote.line;
  if (line === null) return false;
  if (decision.market === "total") {
    const match = decision.side.match(/^(?:Over|Under)\s+([+-]?\d+(?:\.\d+)?)$/);
    return match !== null && Math.abs(Number(match[1]) - line) <= EPSILON;
  }
  if (sport === "nfl") return true;
  const match = decision.side.match(/\s([+-]?\d+(?:\.\d+)?)$/);
  return match !== null && Math.abs(Number(match[1]) - line) <= EPSILON;
}

function expectedValue(probability: number, price: number): number {
  return probability * profitOne(price) - (1 - probability);
}

function containsSpreadEvent(args: {
  sport: FootballCoherenceSport;
  homeWinProbability: number;
  homeCoverProbability: number;
  homeSpread: number;
  pushProbability: number;
}): boolean {
  if (args.homeSpread === 0) {
    return Math.abs(args.homeCoverProbability - args.homeWinProbability) <= EPSILON;
  }
  if (args.sport === "cfb") {
    const boundary = args.homeSpread > 0
      ? args.homeWinProbability + 0.5 * args.pushProbability
      : args.homeWinProbability - 0.5 * args.pushProbability;
    return args.homeSpread > 0
      ? args.homeCoverProbability + EPSILON >= boundary
      : args.homeCoverProbability <= boundary + EPSILON;
  }
  const nonPush = 1 - args.pushProbability;
  const boundary = args.homeSpread > 0
    ? args.homeWinProbability / nonPush
    : (args.homeWinProbability - args.pushProbability) / nonPush;
  return args.homeSpread > 0
    ? args.homeCoverProbability + EPSILON >= boundary
    : args.homeCoverProbability <= boundary + EPSILON;
}

function spreadPushProbability(forecast: FootballCoherenceForecast, homeSpread: number): number {
  if (forecast.marginDistribution) {
    return forecast.marginDistribution.values.reduce((sum, margin, index) =>
      Math.abs(margin + homeSpread) <= EPSILON
        ? sum + forecast.marginDistribution!.probabilities[index]!
        : sum, 0);
  }
  if (forecast.pmf) {
    return forecast.pmf.reduce((sum, cell) =>
      Math.abs(cell.home - cell.away + homeSpread) <= EPSILON ? sum + cell.probability : sum, 0);
  }
  return 0;
}

function profitOne(price: number): number {
  return price > 0 ? price / 100 : 100 / -price;
}

function isActionable(grade: string): boolean {
  return grade === "Best Angle" || grade === "Lean";
}

function validDistribution(distribution: { values: number[]; probabilities: number[] }): boolean {
  return distribution.values.length > 0 &&
    distribution.values.length === distribution.probabilities.length &&
    distribution.probabilities.every((value) => Number.isFinite(value) && value >= 0) &&
    Math.abs(distribution.probabilities.reduce((sum, value) => sum + value, 0) - 1) <= 0.000002;
}

function meanDistribution(distribution: { values: number[]; probabilities: number[] }): number {
  return distribution.values.reduce((sum, value, index) => sum + value * distribution.probabilities[index]!, 0);
}

function assertOpenProbability(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0 || value >= 1) throw new Error(`${label} must be between zero and one.`);
}

function signed(value: number | null): string {
  if (value === null) return "";
  return value > 0 ? `+${value}` : String(value);
}

function direction(value: number): -1 | 0 | 1 {
  return Math.abs(value) <= EPSILON ? 0 : value > 0 ? 1 : -1;
}
