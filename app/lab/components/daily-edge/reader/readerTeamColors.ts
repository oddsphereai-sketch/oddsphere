import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { SplitSideDisplay } from "@/lib/types/domain/RecommendationDecision";
import { cfbTeamIdentity } from "@/lib/services/football/cfbTeamIdentity";
import { eplTeamLogo } from "@/lib/services/epl/eplTeamAssets";
import { uclTeamAsset } from "@/lib/services/ucl/uclTeamAssets";
import { canonicalNbaAbbreviation } from "@/lib/services/nba/espnNbaInjuries";
import { FALLBACK_TEAM_COLOR, teamPrimaryColor } from "../teamColors";
import branding from "./teamBranding.json";
import type { ReviewMarketKey, ReviewSport } from "./contracts";

type Brand = { name: string; color: string };
const catalogs: Record<"cbb" | "epl", Record<string, Brand>> = { cbb: branding.cbb, epl: branding.epl };
const validColor = (color: string | null | undefined) => color && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color) ? color : null;
const nameKey = (name: string) => name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const names = Object.fromEntries(Object.entries(catalogs).map(([league, teams]) => {
  const index = new Map<string, (Brand & { id: string }) | null>();
  for (const [id, brand] of Object.entries(teams)) {
    const key = nameKey(brand.name);
    index.set(key, index.has(key) ? null : { ...brand, id });
  }
  return [league, index];
})) as Record<"cbb" | "epl", Map<string, (Brand & { id: string }) | null>>;

function catalogColor(league: "cbb" | "epl", logo: string | null | undefined, name: string | null | undefined) {
  const kind = league === "cbb" ? "ncaa" : "soccer";
  // Scope numeric IDs to the correct ESPN league. College abbreviations are not unique.
  const id = logo?.match(new RegExp(`^https://a\\.espncdn\\.com/i/teamlogos/${kind}/(?:500|500-dark)/([0-9]+)\\.png(?:\\?.*)?$`))?.[1];
  return (id ? catalogs[league][id]?.color : null) ?? (name ? names[league].get(nameKey(name))?.color : null) ?? null;
}

/** Same verified team identity as split colors; unknown identities keep the existing monogram. */
export function readerTeamLogo(game: DailyEdgeGameDto, sport: ReviewSport, side: "away" | "home"): string | null {
  const supplied = side === "away" ? game.awayTeamLogo : game.homeTeamLogo;
  if (supplied?.trim()) return supplied;
  const code = side === "away" ? game.awayTeam : game.homeTeam;
  const name = side === "away" ? game.awayTeamDisplayName : game.homeTeamDisplayName;
  if (sport === "ucl" || game.soccerCompetitionContext?.competition === "uefa_champions_league") {
    const id = uclTeamAsset(code)?.espnId;
    return id ? `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` : null;
  }
  if (sport === "soccer" && game.soccerCompetitionContext?.competition === "english_premier_league") return eplTeamLogo(code);
  if (sport === "cfb") {
    const known = cfbTeamIdentity(code)?.logoUrl;
    if (known) return known;
  }
  if ((sport === "cfb" || sport === "cbb") && name) {
    const brand = names.cbb.get(nameKey(name));
    if (brand) return `https://a.espncdn.com/i/teamlogos/ncaa/500/${brand.id}.png`;
  }
  return null;
}

/** Presentation only: supplied branding first, then sport-scoped identity. No runtime requests. */
export function readerTeamColor(game: DailyEdgeGameDto, sport: ReviewSport, side: "away" | "home"): string {
  const supplied = side === "away" ? game.awayTeamPrimaryColor : game.homeTeamPrimaryColor;
  if (validColor(supplied)) return supplied!;
  const code = (side === "away" ? game.awayTeam : game.homeTeam).trim().toUpperCase();
  const logo = side === "away" ? game.awayTeamLogo : game.homeTeamLogo;
  const name = side === "away" ? game.awayTeamDisplayName : game.homeTeamDisplayName;
  if (sport === "cbb") return catalogColor("cbb", logo, name) ?? FALLBACK_TEAM_COLOR;
  if (sport === "cfb") return cfbTeamIdentity(code)?.primaryColor ?? catalogColor("cbb", logo, name) ?? FALLBACK_TEAM_COLOR;
  if (sport === "ucl" || game.soccerCompetitionContext?.competition === "uefa_champions_league") return uclTeamAsset(code)?.primaryColor ?? FALLBACK_TEAM_COLOR;
  if (sport === "soccer" && game.soccerCompetitionContext?.competition !== "fifa_world_cup") {
    // Older EPL DTOs have crests but no competition context. A verified club ID
    // can identify them without treating a national-team abbreviation as a club.
    const clubColor = catalogColor("epl", logo ?? (game.soccerCompetitionContext?.competition === "english_premier_league" ? eplTeamLogo(code) : null), name);
    if (clubColor) return clubColor;
    if (game.soccerCompetitionContext?.competition === "english_premier_league") return FALLBACK_TEAM_COLOR;
  }
  const aliases: Partial<Record<ReviewSport, Record<string, string>>> = {
    nfl: { WAS: "WSH", LA: "LAR" },
    nhl: { LA: "LAK", SJ: "SJS", TB: "TBL", NJ: "NJD", UTAH: "UTA" },
    mlb: { WAS: "WSH", AZ: "ARI", CHW: "CWS" },
    wnba: { NYL: "NY", WAS: "WSH", LAS: "LA", LVA: "LV", GSV: "GS", GSW: "GS", CONN: "CON" },
  };
  return teamPrimaryColor(sport === "nba" ? canonicalNbaAbbreviation(code) : aliases[sport]?.[code] ?? code, sport);
}

/** Keep non-team outcomes distinct; never paint Over/Under, BTTS or first-inning runs as teams. */
export function readerSplitColor(game: DailyEdgeGameDto, sport: ReviewSport, marketKey: ReviewMarketKey, side: SplitSideDisplay["side"]): string {
  const teamMarket = marketKey === "moneyline" || (marketKey === "first_inning" && !["mlb", "soccer", "ucl"].includes(sport));
  if (teamMarket && (side === "away" || side === "home")) return readerTeamColor(game, sport, side);
  return ({ away: "#B99CF4", home: "#70D0EF", draw: "#8E8799", over: "#B99CF4", under: "#70D0EF", yes: "#B99CF4", no: "#70D0EF" })[side];
}
