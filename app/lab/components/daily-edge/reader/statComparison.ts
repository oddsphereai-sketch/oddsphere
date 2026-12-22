/** Descriptive display semantics only. Never used by a model, grade or writer. */
export type StatDirection = "higher" | "lower";
export type StatComparisonResult = { direction: StatDirection | null; status: "better" | "worse" | "equal" | "neutral" };

const key = (label: string) => label.toLowerCase().split("·")[0].trim().replace(/\s+/g, " ");
const higher = [
  "Adjusted net rating", "Adjusted offensive efficiency", "Offensive rating", "Net rating",
  "Season offensive rating", "Season net rating", "Offensive rating (per 100 possessions)",
  "Effective field goal percentage", "Field goal percentage", "3-point percentage", "Free throw percentage", "True shooting percentage",
  "Offensive rebound percentage", "Defensive rebound percentage", "Total rebound percentage", "Offensive rebound rate",
  "Assists / game", "Steals / game", "Blocks / game", "Offensive rebounds / game", "Defensive rebounds / game", "Total rebounds / game", "Assist percentage", "Assists / turnover",
  "Runs scored / game", "Points per game", "Points / game", "Points scored / game", "Scored / game", "Average scoring margin", "Won or drew", "Team scored", "Clean sheets",
  "EPA / play", "First downs created / play", "Yards / drive", "Passing EPA / play", "Rushing EPA / play", "Line yards / carry", "Rushing opportunity rate",
  "Early-down EPA / play", "Early-down EPA success rate", "Third-down EPA success rate", "Red-zone EPA success rate", "Special-teams EPA / play",
  "Primary-passer success rate", "Primary-passer EPA / attempt", "Yards / play", "Offensive yards / play", "Rush yards / game", "Pass yards / game", "Net pass yards / game",
  "Third-down rate", "Third-down conversion", "Fourth-down conversion rate", "Red-zone scoring rate", "First downs / game", "Takeaways / game", "Sacks / game",
  "Team passer rating", "Passer rating", "Completion", "Completion percentage", "Yards / attempt",
  "Goals scored / game", "Shots for / game", "Power-play conversion", "Penalty-kill success", "Save percentage", "Goals saved above expected / 60",
  "Expected goal share (xG%)", "Goalie xGSAA / 60", "Power play xG%", "Penalty kill xG%", "xG for / 60",
  "Avg big chances", "Avg xG created", "Recent xG created", "Expected goals / match", "Shots / match",
  "Lineup OPS", "Top-of-order OPS",
];
const lower = [
  "Adjusted defensive efficiency", "Defensive rating", "Season defensive rating", "Defensive rating (per 100 possessions)",
  "Turnover percentage", "Turnover rate", "Turnovers / game", "Points allowed per game", "Points allowed / game", "Allowed / game",
  "Opponent EPA / play", "Opponent first downs created / play", "Opponent EPA explosive-play rate", "Opponent passing EPA / play", "Opponent rushing EPA / play",
  "Opponent third-down EPA success rate", "Opponent red-zone EPA success rate", "Rushing stuff rate", "Penalty yards / scrimmage play",
  "Sacks allowed / game", "First downs allowed / game", "Red-zone scoring rate allowed", "Fourth-down conversion rate allowed",
  "Yards / play allowed", "Rush yards allowed / game", "Net pass yards allowed / game", "Third-down rate allowed",
  "Goals allowed / game", "Shots against / game", "Goals against average", "xG against / 60", "Avg xG allowed", "Recent xG allowed", "Expected goals conceded / match",
  "Starter ERA", "Starter WHIP", "Bullpen ERA", "Starter 1st-inning ERA", "Starter 1st-inning WHIP", "Starter first-inning ERA", "Starter first-inning WHIP",
];
const directions = new Map<string, StatDirection>([...higher.map(label => [key(label), "higher"] as const), ...lower.map(label => [key(label), "lower"] as const)]);

/** Unknown metrics, pace, rest, samples, cumulative workload and betting frequencies stay neutral. */
export function statDirection(label: string): StatDirection | null { return directions.get(key(label)) ?? null; }

export function statNumber(value: string | null | undefined): { value: number; unit: string } | null {
  if (!value) return null;
  const text = value.trim().replace(/[−–]/g, "-");
  const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(text);
  if (fraction) {
    const a = Number(fraction[1]), b = Number(fraction[2]);
    return b > 0 && a <= b ? { value: a / b, unit: "fraction" } : null;
  }
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(%|pts|goals|runs|yds|yards)?$/.exec(text);
  if (!match) return null;
  const n = Number(match[1]), unit = match[2] ?? "number";
  return Number.isFinite(n) && (unit !== "%" || n >= 0 && n <= 100) ? { value: n, unit } : null;
}

export function compareStatValues(label: string, value: string, opponent: string | null | undefined): StatComparisonResult {
  const direction = statDirection(label), own = statNumber(value), other = statNumber(opponent);
  if (!direction || !own || !other || own.unit !== other.unit) return { direction, status: "neutral" };
  if (Math.abs(own.value - other.value) < 1e-10) return { direction, status: "equal" };
  const better = direction === "higher" ? own.value > other.value : own.value < other.value;
  return { direction, status: better ? "better" : "worse" };
}

/** A shared zero-inclusive axis, never a share of money/tickets or a probability. */
export function statBarPair(away: string, home: string) {
 const a=statNumber(away),b=statNumber(home);
 if(!a||!b||a.unit!==b.unit)return null;
 const min=Math.min(0,a.value,b.value),max=a.unit==="%"?100:a.unit==="fraction"?1:Math.max(0,a.value,b.value);
 if(max===min)return null;
 const zero=(0-min)/(max-min)*100;
 const bar=(n:number)=>{const end=(n-min)/(max-min)*100;return {left:Math.min(zero,end),width:Math.abs(end-zero)}};
 return {zero,away:bar(a.value),home:bar(b.value)};
}
