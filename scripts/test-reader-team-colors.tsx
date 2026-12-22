import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";
import type { MarketSplitDisplaySection } from "../lib/types/domain/RecommendationDecision";
import { readerSplitColor, readerTeamColor } from "../app/lab/components/daily-edge/reader/readerTeamColors";
import { FALLBACK_TEAM_COLOR } from "../app/lab/components/daily-edge/teamColors";
import { REVIEW_SPORTS } from "../app/lab/components/daily-edge/reader/contracts";

const extensions = (Module as unknown as { _extensions: Record<string, (m: { exports: unknown }) => void> })._extensions;
extensions[".css"] = module => { module.exports = { __esModule: true, default: new Proxy({}, { get: (_, name) => String(name) }) }; };
const team = (code: string, extra: Partial<DailyEdgeGameDto> = {}) => ({ awayTeam: code, homeTeam: "BUF", ...extra }) as DailyEdgeGameDto;
assert.equal(readerTeamColor(team("BOS"), "nba", "away"), "#007A33");
assert.equal(readerTeamColor(team("BOS"), "mlb", "away"), "#BD3039");
assert.equal(readerTeamColor(team("BOS"), "nhl", "away"), "#FFB81C");
for (const [code, canonical] of [["GS", "GSW"], ["NO", "NOP"], ["NY", "NYK"], ["UTAH", "UTA"], ["WSH", "WAS"]]) assert.equal(readerTeamColor(team(code), "nba", "away"), readerTeamColor(team(canonical), "nba", "away"));
assert.equal(readerTeamColor(team("NYL"), "wnba", "away"), "#86CEBC");
const ohio = team("MIA", { awayTeamLogo: "https://a.espncdn.com/i/teamlogos/ncaa/500/193.png" });
const florida = team("MIA", { awayTeamLogo: "https://a.espncdn.com/i/teamlogos/ncaa/500/2390.png", awayTeamPrimaryColor: "#005030" });
assert.equal(readerTeamColor(ohio, "cbb", "away"), "#C41230");
assert.equal(readerTeamColor(team("MIA", { awayTeamLogo: "https://a.espncdn.com/i/teamlogos/ncaa/500/2390.png" }), "cbb", "away"), "#F47423", "Miami Florida and Miami Ohio remain distinct despite the same provider abbreviation");
assert.equal(readerTeamColor(florida, "cbb", "away"), "#005030", "Published valid branding takes precedence");
assert.equal(readerTeamColor(team("MIA"), "cbb", "away"), FALLBACK_TEAM_COLOR, "An ambiguous college abbreviation must not guess a team");
assert.equal(readerTeamColor(team("UNO", { awayTeamDisplayName: "New Orleans Privateers" }), "cbb", "away"), FALLBACK_TEAM_COLOR, "Unverified renamed school identity stays neutral");
assert.equal(readerTeamColor(team("UNKNOWN", { awayTeamPrimaryColor: "url(evil)" }), "nba", "away"), FALLBACK_TEAM_COLOR);
const arsenal = team("ARS", { soccerCompetitionContext: { competition: "english_premier_league", stage: null, leg: null, aggregateBefore: null, neutralVenue: null, regulationTime: true, advancementMarket: false, provenance: "Test original context" } });
assert.equal(readerTeamColor(arsenal, "soccer", "away"), "#E20520");
assert.equal(readerTeamColor(team("ARS", { awayTeamLogo: "https://a.espncdn.com/i/teamlogos/soccer/500/359.png" }), "soccer", "away"), "#E20520", "Legacy EPL crests retain exact club identity without competition metadata");
assert.notEqual(readerTeamColor(team("GER"), "soccer", "away"), FALLBACK_TEAM_COLOR, "World Cup identities retain the country table");
assert.equal(readerSplitColor(ohio, "cbb", "moneyline", "away"), "#C41230");
assert.equal(readerSplitColor(ohio, "cbb", "first_inning", "away"), "#C41230");
for (const sport of REVIEW_SPORTS) {
  assert.equal(readerSplitColor(ohio, sport, "total", "over"), "#B99CF4");
  assert.equal(readerSplitColor(ohio, sport, "total", "under"), "#70D0EF");
  assert.equal(readerSplitColor(ohio, sport, "moneyline", "draw"), "#8E8799");
}
for (const sport of ["mlb", "soccer", "ucl"] as const) assert.equal(readerSplitColor(ohio, sport, "first_inning", "yes"), "#B99CF4");

async function main() {
  const { SplitCard } = await import("../app/lab/components/daily-edge/reader/ReaderPanels");
  const game = Object.freeze(team("CHI", { awayTeamPrimaryColor: "#0B162A", homeTeamPrimaryColor: "#00338D" }));
  const section: MarketSplitDisplaySection = { label: "Sharp Book Splits", signal: "mixed", lastUpdated: null, rows: [{ side: "home", label: "BUF", moneyPct: 93, betsPct: 34 }, { side: "away", label: "CHI", moneyPct: 7, betsPct: 66 }] };
  const before = JSON.stringify(section);
  Object.freeze(section.rows); section.rows.forEach(Object.freeze); Object.freeze(section);
  for (const title of ["Public consensus", "Sharp book splits"]) {
    const html = renderToStaticMarkup(<SplitCard title={title} game={game} sport="nfl" marketKey="moneyline" section={section}/>);
    assert(html.includes("width:7%;background-color:#0B162A") && html.includes("width:93%;background-color:#00338D"), "Color follows side identity, not provider order or selected pick");
    assert(html.indexOf(">CHI ") < html.indexOf(">BUF "));
    assert.equal((html.match(/class="splitSwatch"/g) ?? []).length, 4);
  }
  const partial = { ...section, rows: [{ ...section.rows[0], moneyPct: null }, { ...section.rows[1], moneyPct: 0 }] };
  const html = renderToStaticMarkup(<SplitCard title="Partial" game={game} sport="nfl" marketKey="moneyline" section={partial}/>);
  assert(html.includes("Incomplete published breakdown") && html.includes("not reported") && html.includes("0%"));
  assert.equal(JSON.stringify(section), before, "Locked evidence and percentages remain byte-identical");
  const coverage = {} as Record<string, { teams: number; neutral: string[] }>;
  for (const sport of REVIEW_SPORTS) {
    const raw = JSON.parse(readFileSync(`ops-local/learning-lab/reader-design-review-20261220/${sport}-stored.json`, "utf8"));
    const games: DailyEdgeGameDto[] = (raw.payload.fixture?.snapshot ?? raw.payload).games ?? [];
    const neutral = new Set<string>();
    for (const game of games) for (const side of ["away", "home"] as const) if (readerTeamColor(game, sport, side) === FALLBACK_TEAM_COLOR) neutral.add(side === "away" ? game.awayTeamDisplayName ?? game.awayTeam : game.homeTeamDisplayName ?? game.homeTeam);
    coverage[sport] = { teams: games.length * 2, neutral: [...neutral] };
  }
  console.log("PASS shared split branding: sport/identity/alias scoping, both sources, labels, non-team outcomes, sparse data and immutable original percentages.");
  console.log(JSON.stringify(coverage));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
