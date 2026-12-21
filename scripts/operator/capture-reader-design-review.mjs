/** Read-only capture for the development-only reader design review.
 * Run with the existing environment file. All output stays in ignored local
 * artifacts; no provider, model, refresh, RPC, insert, update or upsert runs.
 * --offline repacks previously captured *-stored.json files without a DB call.
 */
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const dir = join(process.cwd(), "ops-local/learning-lab/reader-design-review-20261220");
const sports = ["nfl", "cfb", "nba", "cbb", "wnba", "nhl", "mlb", "soccer", "ucl"];
const offline = process.argv.includes("--offline");
const boardDate = process.argv.find(arg => /^--date=\d{4}-\d{2}-\d{2}$/.test(arg))?.slice(7) ?? new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const db = offline ? null : createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const load = name => readFile(join(dir, name), "utf8").then(JSON.parse);
const save = (name, value) => writeFile(join(dir, name), JSON.stringify(value));
const decode = payload => payload?.encoding && payload?.payload ? JSON.parse(gunzipSync(Buffer.from(payload.payload, "base64")).toString()) : payload;
await mkdir(dir, { recursive: true });
let previousDataset;
if (offline) try { previousDataset = await load("review.json"); } catch { /* No previous history capture. */ }

async function capture(sport) {
  if (!db) return load(`${sport}-stored.json`);
  const prefix = sport === "ucl" ? "soccer::uefa_champions_league::current-week" : sport === "soccer" ? "soccer::english_premier_league::current-week" : `${sport}::%`;
  const { data: inventory, error } = await db.from("lab_response_snapshots").select("snapshot_key,generated_at,slate_date").like("snapshot_key", prefix).order("generated_at", { ascending: false }).limit(100);
  if (error) throw Error(error.message);
  // Football's member reader uses the sport-owned weekly fixture. Its generic
  // daily cache can legitimately contain an empty compatibility response.
  const weekly = ["nfl", "cfb"].includes(sport) ? inventory.find(r => r.snapshot_key.includes("::daily-edge::")) : null;
  const source = weekly ?? inventory.find(r => r.snapshot_key === `${sport}::${boardDate}::current-only::live-copy` || r.snapshot_key.endsWith("current-week"));
  if (!source) return null;
  const { data, error: readError } = await db.from("lab_response_snapshots").select("payload").eq("snapshot_key", source.snapshot_key).single();
  if (readError) throw Error(readError.message);
  const captured = { source, payload: decode(data.payload) };
  const archive = join(dir, "captures");
  await mkdir(archive, { recursive: true });
  await writeFile(join(archive, `${sport}-${hash(captured)}.json`), JSON.stringify(captured), { flag: "wx" }).catch(error => { if (error.code !== "EEXIST") throw error; });
  await save(`${sport}-stored.json`, captured);
  return captured;
}
function selectGames(games) {
  const weight = g => Object.values(g.markets).reduce((n, m) => n + (m.oddsTrail?.length ?? 0) + m.keyStats.length, 0);
  const ordered = games.slice().sort((a, b) => weight(b) - weight(a));
  return [...new Map([ordered[0], ordered.find(g => g.lockState === "locked"), ordered.find(g => g.lockState !== "locked"), ordered.find(g => Object.values(g.markets).some(m => m.held || !m.pick))].filter(Boolean).map(g => [g.id, g])).values()].slice(0, 4);
}
function availability(game, fixture) {
  if (fixture.availability?.[game.id]) return fixture.availability[game.id];
  if (game.soccerAvailability) {
    const report = game.soccerAvailability;
    return { eventId: String(game.external_id), awayTeam: game.awayTeam, homeTeam: game.homeTeam, source: "stored_soccer_availability", sourceLabel: "Stored soccer availability · row timestamps shown", sourceUrl: null, reportUpdatedAt: null, teams: ["away", "home"].map(side => ({ abbreviation: game[side + "Team"], teamName: game[side + "TeamDisplayName"] ?? game[side + "Team"], players: report[side].injuries.map(p => ({ name: p.name, position: null, status: p.status, detail: p.injury, reportedAt: p.updatedAt })) })) };
  }
  if (!game.nbaAvailability) return null;
  const report = game.nbaAvailability;
  const teams = ["away", "home"].map(side => ({ abbreviation: game[side + "Team"], teamName: game[side + "TeamDisplayName"] ?? game[side + "Team"], players: report[side].players.map(p => ({ name: p.name, position: p.position, status: p.status, detail: p.injuryType, reportedAt: p.reportedAt })) }));
  return { eventId: String(game.external_id), awayTeam: game.awayTeam, homeTeam: game.homeTeam, source: report.source, sourceLabel: `${report.source} · stored exact-game NBA availability`, sourceUrl: null, reportUpdatedAt: teams.flatMap(t => t.players).map(p => p.reportedAt).filter(Boolean).sort().at(-1) ?? null, teams };
}
async function history(game, sport, asOf) {
  if (!db) return previousDataset?.sports.flatMap(s => s.samples).find(s => s.game.id === game.id && s.payloadSha256 === hash(game) && s.asOf === asOf)?.history ?? {};
  if (sport === "cbb" || sport === "nfl") return {};
  const storedSport = sport === "ucl" ? "soccer" : sport;
  const competition = game.soccerCompetitionContext?.competition;
  let query = db.from("teams").select("id,abbreviation").eq("sport", storedSport).in("abbreviation", [game.awayTeam, game.homeTeam]);
  if (competition) query = query.eq("league", competition);
  const { data: teams, error } = await query;
  if (error) throw Error(error.message);
  // Abbreviations that still collide after sport/competition scoping cannot
  // choose an arbitrary team. CBB uses the exact IDs embedded in its payload.
  if (teams.length !== 2 || new Set(teams.map(t => t.abbreviation)).size !== 2) return {};
  const ids = teams.map(t => t.id), byId = new Map(teams.map(t => [t.id, t.abbreviation]));
  const cutoff = new Date(Math.min(Date.parse(asOf), Date.parse(game.gameStartAt ?? asOf), Date.parse(game.lockedAt ?? asOf))).toISOString();
  const { data: rows, error: gameError } = await db.from("games").select("game_date,home_team_id,away_team_id,home_score,away_score,total_runs,first_inning_runs").eq("sport", storedSport).eq("status", "final").lt("game_date", cutoff).not("home_score", "is", null).not("away_score", "is", null).or(`home_team_id.in.(${ids.join(",")}),away_team_id.in.(${ids.join(",")})`).order("game_date", { ascending: false }).limit(250);
  if (gameError) throw Error(gameError.message);
  const opponentIds = [...new Set(rows.flatMap(r => [r.home_team_id, r.away_team_id]))].filter(id => !byId.has(id));
  if (opponentIds.length) {
    const { data: opponents, error: opponentError } = await db.from("teams").select("id,abbreviation").eq("sport", storedSport).in("id", opponentIds);
    if (opponentError) throw Error(opponentError.message);
    for (const team of opponents) byId.set(team.id, team.abbreviation);
  }
  const result = {};
  for (const team of teams) result[team.abbreviation] = [];
  for (const row of rows) for (const side of ["away", "home"]) {
    const other = side === "away" ? "home" : "away", own = byId.get(row[side + "_team_id"]);
    if (!own || !result[own] || result[own].length >= 10) continue;
    const pf = row[side + "_score"], pa = row[other + "_score"];
    result[own].push({ date: row.game_date, opponent: byId.get(row[other + "_team_id"]) ?? `Team ${row[other + "_team_id"]}`, runsFor: pf, runsAgainst: pa, totalRuns: row.total_runs ?? pf + pa, firstInningRuns: row.first_inning_runs, won: pf > pa, drawn: pf === pa });
  }
  return result;
}
if(process.argv.includes("--histories-only")){
  if(!db)throw Error("Historical status verification requires a SELECT connection");
  const review=await load("review.json");
  for(const source of review.sports){
    const original=await load(`${source.sport}-stored.json`);
    const originalHistory=original.payload.fixture?.history;
    for(const sample of source.samples){
      if(["nfl","cbb"].includes(source.sport)||sample.originalRecords)continue;
      if(originalHistory&&Object.keys(originalHistory).length){sample.history=originalHistory;continue;}
      sample.history=await history(sample.game,source.sport,sample.asOf);
      if(sample.game.lockState==="locked")sample.historyNotice="Separate historical lookup from completed stored final scores; these recent-form summaries were not frozen in the original locked DTO and do not replace any stored lock field.";
    }
  }
  await save("review.json",review);
  console.log("Reverified generic histories against exact team IDs, pre-cutoff dates and final status. Source game payloads preserved.");
  process.exit(0);
}
let nflState;
if (db) {
  const { data, error } = await db.from("lab_response_snapshots").select("payload").eq("snapshot_key", "nfl::player-props-current-season::2026").maybeSingle();
  if (error) throw Error(error.message);
  nflState = data?.payload;
  if (nflState) await save("nfl-current-season.json", nflState);
} else {
  try { nflState = await load("nfl-current-season.json"); } catch { /* Honest coverage gap. */ }
}
function nflContext(game) {
  if (!nflState) return undefined;
  const teams = [game.awayTeam, game.homeTeam];
  const games = nflState.games.filter(g => teams.includes(g.awayTeam) || teams.includes(g.homeTeam));
  const ids = new Set(games.map(g => g.gameId));
  return { release: nflState.release, updatedAt: nflState.updatedAt, completeThroughWeek: nflState.completeThroughWeek, games, teamStats: nflState.teamStats.filter(r => ids.has(r.gameId)), quarterbacks: nflState.stats.filter(r => teams.includes(r.team) && r.passing_attempts > 0) };
}
const dataset = { baseSha: execFileSync("git", ["merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim(), capturedAt: new Date().toISOString(), sports: [] };
for (const sport of sports) {
  const raw = await capture(sport);
  const fixture = raw?.payload.fixture ?? {}, snapshot = fixture.snapshot ?? raw?.payload ?? { games: [] };
  const samples = [];
  for (const game of selectGames(snapshot.games)) {
    const h = Object.keys(fixture.history ?? {}).length ? fixture.history : await history(game, sport, snapshot.as_of);
    samples.push({ id: game.id, label: game.lockState === "locked" ? "Stored locked example" : "Stored pregame example", game, asOf: snapshot.as_of, sourceKey: raw.source.snapshot_key, sourceGeneratedAt: raw.source.generated_at, payloadSha256: hash(game), history: h, availability: availability(game, fixture), ...(sport === "nfl" ? { nflContext: nflContext(game) } : {}) });
  }
  // Earlier owner-reviewed capture is retained as its own explicit historical
  // example. It never replaces or overlays a more recent game/lock payload.
  if (sport === "nfl") {
    try {
      const approved = await load("nfl-approved-capture.json");
      samples.unshift({ id: `${approved.game.id}-approved-capture`, label: "Approved historical design example", game: approved.game, asOf: approved.capturedAt, sourceKey: "Local Dec 17 exact member capture", sourceGeneratedAt: approved.capturedAt, payloadSha256: hash(approved.game), history: {}, availability: approved.availability, nflContext: approved.currentContext, charts: approved.marketCharts });
    } catch { /* Optional original design evidence is never invented. */ }
  }
  const gaps = [];
  if (!snapshot.games.length) gaps.push("Populated offseason example required");
  if (sport !== "nfl") gaps.push("Source-matched exchange chart capture required");
  if (sport === "nfl" || sport === "cfb") gaps.push("Recent box-score context is not wired into the member reader");
  if (sport === "cfb") gaps.push("QB performance / defensive box-score source required");
  if (samples.length && samples.every(s => !s.availability)) gaps.push("Verified injury report not attached to these examples");
  dataset.sports.push({ sport, sourceKey: raw?.source.snapshot_key ?? "No source captured", sourceGeneratedAt: raw?.source.generated_at ?? dataset.capturedAt, gameCount: snapshot.games.length, samples, gaps });
  console.log(`${sport}: ${snapshot.games.length} captured games; ${samples.length} exact review examples; ${gaps.length} open coverage checks`);
}
await save("review.json", dataset);
console.log(`Saved local-only review data: ${dir}/review.json`);
