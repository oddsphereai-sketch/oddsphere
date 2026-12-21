import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { OddsTrailStopDto } from "../app/lab/lib/labTypes";
import { average, landmarks, lineKind, pairedObservations, priceMovement, quoteStops, ratio, readerMatchupStats, resolveReviewMarket, REVIEW_SPORTS, SPORT_CONTRACTS, storedHistory, type ReviewDataset } from "../app/dev/reader-design-review/contracts";

// CSS is owned by Next in the actual browser; SSR tests need class names only.
const extensions = (Module as unknown as { _extensions: Record<string, (m: { exports: unknown }) => void> })._extensions;
extensions[".css"] = module => { module.exports = { __esModule: true, default: new Proxy({}, { get: (_, name) => String(name) }) }; };
function freeze(value: unknown) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
}
async function main() {
  const { MarketPanel, ModelPanel, NflStats, SelectedRead, StatsPanel, outcomeTapes } = await import("../app/dev/reader-design-review/ReaderDesignReview");
  const dataset = JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/review.json", "utf8")) as ReviewDataset;
  const original = JSON.stringify(dataset);
  freeze(dataset);
  assert.deepEqual(Object.keys(SPORT_CONTRACTS).sort(), [...REVIEW_SPORTS].sort());
  for (const sport of REVIEW_SPORTS) {
    assert.equal(lineKind(sport, "moneyline"), null);
    assert.equal(lineKind(sport, "total"), "total");
    assert.equal(lineKind(sport, "first_inning"), ["mlb", "soccer", "ucl"].includes(sport) ? null : "spread");
  }
  const stop = (price: number, line: number | null, at: string, book = "circa"): OddsTrailStopDto => ({ american: price, line, observedAt: at, sportsbook: book, source: "line_history", label: "move" });
  const a = stop(-110, -3, "2026-12-19T10:00:00Z"), b = stop(-120, -3, "2026-12-19T11:00:00Z"), c = stop(-105, -3.5, "2026-12-19T12:00:00Z");
  const tape = Object.freeze([a, b, c]);
  assert.equal(landmarks(tape, "american").prior, b);
  assert.equal(landmarks(tape, "line").prior, b);
  assert.equal(priceMovement([a, b]), "Shorter");
  assert.equal(priceMovement([b, c]), "Different quoted lines");
  assert.equal(priceMovement([a, { ...b, sportsbook: "pinnacle" }]), "Different sources");
  assert.deepEqual(quoteStops(tape, "pinnacle"), []);
  assert.equal(average([{ n: null }, { n: 10 }], r => r.n), 10, "Missing values cannot become zero");
  assert.equal(ratio([{ n: 1, d: 2 }, { n: 9, d: 10 }], r => r.n, r => r.d), 10 / 12, "Rates use summed denominators");
  assert.equal(ratio([{ n: null, d: 2 }], r => r.n, r => r.d), null);
  const paired = pairedObservations([{ stops: [a, { ...a, line: -3.5 }, { ...a, american: -115 }] }, { stops: [{ ...a, line: 3 }] }], "spread");
  assert.equal(paired.flatMap(([, r]) => r.quotes.filter(Boolean)).length, 4, "Full history retains same-time, different-line and duplicate-identity receipts");
  assert.equal(paired.filter(([, r]) => r.quotes[0] && r.quotes[1]).length, 1, "Only original paired observations share a row");

  assert.equal(resolveReviewMarket("double_chance", dataset.sports.find(s => s.sport === "nfl")!.samples[0].game), "moneyline", "A soccer-only choice cannot crash the next sport/game");
  let markets = 0, locked = 0;
  for (const source of dataset.sports) for (const sample of source.samples) {
    if (sample.game.lockState === "locked") locked++;
    const keys = ["moneyline", "total", "first_inning", ...(sample.game.soccerDoubleChanceMarket ? ["double_chance"] : [])] as const;
    for (const key of keys) {
      const m = key === "double_chance" ? sample.game.soccerDoubleChanceMarket! : sample.game.markets[key as "moneyline" | "total" | "first_inning"];
      const props = { sample, sport: source.sport, marketKey: key as "moneyline" | "total" | "first_inning" | "double_chance" };
      const market = renderToStaticMarkup(<MarketPanel {...props}/>), model = renderToStaticMarkup(<ModelPanel {...props}/>), top = renderToStaticMarkup(<SelectedRead sample={sample} marketKey={props.marketKey}/>);
      assert.equal((market.match(/data-review-chart/g) ?? []).length, 1, "Exactly one comparison surface per market");
      assert((market.match(/<svg/g) ?? []).length <= 1, "A second spread/total graph cannot appear below the comparison");
      const kind = key === "double_chance" ? null : lineKind(source.sport, key as "moneyline" | "total" | "first_inning");
      assert.equal((market.match(/aria-label="(?:spread|total) line tracking"/g) ?? []).length, kind ? 1 : 0, "One shared point-line tracker, none for ML/BTTS/first inning/DC");
      assert(top.includes(m.verdict.label), "Stored verdict label retains precedence");
      const evaluated = m.gradePriceAmerican ?? m.priceAmerican;
      if (evaluated !== null && evaluated !== undefined) assert(top.includes(`>${evaluated > 0 ? "+" : ""}${evaluated}<`), "Exact stored evaluated price, never a current-price replacement");
      if (m.modelProb !== null) assert(model.includes(`${(m.modelProb * 100).toFixed(1)}%`), "Exact-price probability is preserved");
      if (m.soccerPriceBoard) assert.equal(outcomeTapes(m).length, m.soccerPriceBoard.rows.length, "All soccer outcomes survive, including the draw");
      if (sample.charts?.[key as "moneyline"]) assert(!market.includes("+52855.93"), "Kalshi volume is not an American price");
      assert(!market.includes("NaN") && !model.includes("NaN"));
      markets++;
    }
    const stats = renderToStaticMarkup(<StatsPanel sample={sample} sport={source.sport} marketKey="first_inning"/>);
    assert(stats.includes("Injuries &amp; availability"));
    if (source.sport === "nba" && sample.game.markets.first_inning.keyStats.length) {
      const shared = readerMatchupStats(sample.game, "nba", "moneyline");
      assert(shared.some(row => row.stat.label === "Adjusted net rating"), "NBA matchup ratings remain reachable from Moneyline");
      assert(shared.every(row => Object.values(sample.game.markets).some(market => market.keyStats.includes(row.stat))), "Shared stats reference exact native rows, never recalculated values");
    }
    if (source.sport === "nhl" || source.sport === "soccer" || source.sport === "ucl") {
      assert(readerMatchupStats(sample.game, source.sport, "moneyline").every(row => row.stat.source === "feature_snapshot"), "Computed forecast probabilities cannot masquerade as recent matchup stats");
    }
    if (source.sport === "nfl" || source.sport === "cfb") {
      assert.equal(readerMatchupStats(sample.game, source.sport, "moneyline").length, 0, "Frozen football priors never fill missing current box-score stats");
    }
    if (source.sport === "cbb") {
      const collision = { ...sample, history: { [sample.game.awayTeam]: [{ date: "2026-01-01", opponent: "Wrong school", runsFor: 999, runsAgainst: 0, totalRuns: 999, firstInningRuns: null, won: true }] } };
      assert(!storedHistory(collision, "away").some(r => r.runsFor === 999), "CBB exact school-ID history beats abbreviation collisions");
    }
  }
  const nfl = dataset.sports.find(s => s.sport === "nfl")!.samples.find(s => s.id.endsWith("approved-capture"))!;
  if (nfl) {
    const last5 = renderToStaticMarkup(<NflStats sample={nfl} period={5}/>), last10 = renderToStaticMarkup(<NflStats sample={nfl} period={10}/>), season = renderToStaticMarkup(<NflStats sample={nfl} period="season"/>);
    assert(last5.includes("252.2") && last5.includes("210.8") && last5.includes("59.5%"));
    assert(last10.includes("8 QB appearances / 10 team games"), "Missing QB games cannot inflate the sample");
    assert(season.includes("10 QB appearances / 13 team games"));
    assert(last5.includes("Defensive matchup") && last5.includes("Third-down rate allowed"));
  }
  assert.equal(JSON.stringify(dataset), original, "Every locked and unlocked input field remains byte-identical after all views render");
  const route = readFileSync("app/dev/reader-design-review/page.tsx", "utf8"), collector = readFileSync("scripts/operator/capture-reader-design-review.mjs", "utf8");
  assert(route.includes('process.env.NODE_ENV !== "development") notFound()'), "Production and preview builds fail closed");
  assert(!/\.(?:insert|update|upsert|delete|rpc)\s*\(/.test(collector.replace(/createHash[^\n]+/g, "")), "Capture has no writer or RPC path");
  assert(!/refresh|runModel/.test(route), "Review page cannot trigger provider/model refresh");
  console.log(`PASS reader design review: ${markets} real market views; ${locked} locked examples; nine sport contracts; paired prices, single lines/chart, stats denominators, CBB IDs, exact evaluated tuples and immutable source payloads. MLB/WNBA populated views remain unverified.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
