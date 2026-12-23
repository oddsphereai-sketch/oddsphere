import {cbbProviderStoredSchoolMatches} from "../../cbb/providerInstitutionIdentity";
import type { supabase as SupabaseClient } from "../../db/supabase";
import { CbbBallDontLieClient } from "../../cbb/ballDontLie";
import { assertCbbFixtureRefreshSafe, cbbFixtureIdentityWouldChange, cbbLockedTerminalScore, cbbCanonicalGamePayload, cbbCanonicalStatus,
  cbbCanonicalTeamPayload, type CbbExistingFixture } from "../../cbb/canonicalFixture";
import type { CbbGame, CbbTeam } from "../../cbb/types";
import { cbbRollingSlateDates } from "../../cbb/rollingSlate";
import { fetchCbbTeamIdentities } from "./fetchCbbTeamIdentities";
import { addDaysToSlate, computeSlateDate } from "../../dates/slateDate";
import {CBB_FULL_D1_COVERAGE_START} from "../../cbb/crossDivisionPrior";
import {cbbDivisionOneFixture,CbbDivisionOneIdentityError} from "../../cbb/divisionOneMembership";

export const CBB_FIXTURE_SEED_RELEASE = "cbb_fixture_seed_2026_12_23_r10_fixture_identity_isolation" as const;
export type CbbFixtureQuarantine = {gameId:number;teamIds:number[];reason:string};

/** The same seven Eastern slate dates the member board will display. */
export function cbbFixtureSeedDates(today: string): string[] {
  return cbbRollingSlateDates(today);
}

/** The prior ET slate is included only for canonical result catch-up; the
 * member board still displays the seven forward ET dates. */
export function cbbFixtureRefreshDates(today: string): string[] {
  return [addDaysToSlate(today, -1), ...cbbFixtureSeedDates(today)];
}

type SeedOptions = {
  slateDate: string;
  season: number;
  apiKey: string;
  dryRun: boolean;
  /** Reuse the sole writer's existing bounded provider receipt. */
  capturedGames?: CbbGame[];
  db?: typeof SupabaseClient;
  client?: CbbBallDontLieClient;
  identityFetcher?: typeof fetchCbbTeamIdentities;
};

/** Provider date matching can straddle UTC midnight; the ET date is final. */
export function selectCbbSlateGames(rows: CbbGame[], slateDate: string, season: number,
  options:{allowMissingAbbreviations?:boolean}={}): CbbGame[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slateDate) || !Number.isInteger(season)) {
    throw new Error("Invalid CBB slate date or season");
  }
  if (rows.some(row => row.season !== season)) throw new Error("CBB provider returned a foreign season");
  const games = rows.filter(row => computeSlateDate("cbb", row.date) === slateDate);
  if (new Set(games.map(game => game.id)).size !== games.length) throw new Error("Duplicate CBB fixture ID");
  for (const game of games) {
    cbbCanonicalStatus(game);
    for(const team of [game.home_team,game.visitor_team]){
      if(options.allowMissingAbbreviations&&!team.abbreviation?.trim()){
        if(!Number.isInteger(team.id)||team.id<=0||!team.full_name?.trim())throw Error("Incomplete CBB team identity");
      }else cbbCanonicalTeamPayload(team);
    }
    if (game.home_team.id === game.visitor_team.id) throw new Error("CBB fixture has duplicate participants");
  }
  return games.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
}

function chunks<T>(rows: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, (i + 1) * size));
}

/**
 * Seed only exact CBB team IDs and ET-slate fixtures. No prediction, grade,
 * price, lock, or tracking field is written here. An empty provider response
 * is returned as empty rather than deleting an existing slate.
 */
export async function seedCbbGames(options: SeedOptions) {
  const dates = [addDaysToSlate(options.slateDate, -1), options.slateDate,
    addDaysToSlate(options.slateDate, 1)];
  const client = options.client ?? new CbbBallDontLieClient(options.apiKey, { maxRequests: 25 });
  const expanded=options.slateDate>=CBB_FULL_D1_COVERAGE_START;
  const captured=options.capturedGames??await client.gamesForDates(dates,options.season);
  if(captured.some(game=>game.season!==options.season))throw new Error("CBB provider returned a foreign season");
  const quarantinedFixtures:CbbFixtureQuarantine[]=[],duplicateIds=new Set<number>(),sourceById=new Map<number,CbbGame>();
  for(const game of captured){
    const previous=sourceById.get(game.id);
    if(previous&&JSON.stringify(previous)!==JSON.stringify(game))duplicateIds.add(game.id);
    else sourceById.set(game.id,game);
  }
  for(const id of duplicateIds){const game=sourceById.get(id)!;
    if(computeSlateDate("cbb",game.date)===options.slateDate)quarantinedFixtures.push({gameId:id,teamIds:[game.home_team.id,game.visitor_team.id],reason:"provider_fixture_conflict"});}
  const selected = selectCbbSlateGames([...sourceById.values()].filter(game=>!duplicateIds.has(game.id)),
    options.slateDate, options.season,{allowMissingAbbreviations:expanded});
  const sourceTeams=new Map<number,string>(),conflictingTeams = new Map<number,string>();
  for(const game of selected)for(const team of [game.home_team,game.visitor_team]){
    const previous=sourceTeams.get(team.id);if(previous&&previous!==team.full_name)conflictingTeams.set(team.id,"provider_team_identity_conflict");
    sourceTeams.set(team.id,team.full_name);
  }
  const eligible=selected.filter(game=>{
    const conflicts=[game.home_team.id,game.visitor_team.id].filter(id=>conflictingTeams.has(id));
    if(conflicts.length){quarantinedFixtures.push({gameId:game.id,teamIds:conflicts,reason:"provider_team_identity_conflict"});return false;}
    try{return !expanded||cbbDivisionOneFixture(game).eligible;}catch(error){
      if(!(error instanceof CbbDivisionOneIdentityError))throw error;
      quarantinedFixtures.push({gameId:game.id,teamIds:[error.teamId],reason:"division_one_team_identity_mismatch"});return false;
    }
  });
  const identities = options.identityFetcher && eligible.length ?
    await options.identityFetcher({ games:eligible, slateDate: options.slateDate }) : null;
  let games=selectCbbSlateGames(eligible.map(game=>({...game,...Object.fromEntries(
    (["home_team","visitor_team"] as const).map(side=>{
      const team=game[side],identity=identities?.get(team.id);
      return [side,!team.abbreviation?.trim()&&identity?.officialAbbreviationEvidence&&identity.espnAbbreviation
        ?{...team,abbreviation:identity.espnAbbreviation}:team];}))})),options.slateDate,options.season);
  const teams = new Map<number, CbbTeam>();
  for (const game of games) {
    for (const team of [game.home_team, game.visitor_team]) {
      const previous = teams.get(team.id);
      if (previous && previous.full_name !== team.full_name) conflictingTeams.set(team.id,"provider_team_identity_conflict");
      teams.set(team.id, team);
    }
  }
  const verifiedLogos = [...teams.values()].filter(team => identities?.get(team.id)?.logoUrl).length;
  const preservedLockedConflicts:number[]=[];
  const terminalScoresMappedToLockedIdentity:number[]=[];
  const result = { preservedLockedConflicts, terminalScoresMappedToLockedIdentity, quarantinedFixtures, release: CBB_FIXTURE_SEED_RELEASE, slateDate: options.slateDate,
    season: options.season, providerCalls: client.calls, games: games.length,
    teams: teams.size, verifiedLogos, identitySource: identities ? "espn_catalog_and_exact_event" : "not_requested", written: false };
  if (options.dryRun || !games.length) return result;
  const supabase = options.db ?? (await import("../../db/supabase")).supabase;

  const teamDbIds = new Map<number, number>();
  for (const batch of chunks([...teams.values()].map(team =>
    cbbCanonicalTeamPayload(team, identities?.get(team.id))), 100)) {
    const ids = batch.map(team => team.external_id);
    const before = await supabase.from("teams")
      .select("id,external_id,display_name").eq("sport", "cbb").in("external_id", ids);
    if (before.error) throw new Error(`CBB team lookup failed: ${before.error.message}`);
    const existing = new Map((before.data ?? []).map(row => [Number(row.external_id), row]));
    for (const team of batch) {
      const prior = existing.get(team.external_id);
      if (prior && !cbbProviderStoredSchoolMatches(prior.display_name,{id:team.external_id,full_name:team.display_name,college:team.location})) {
        conflictingTeams.set(team.external_id,"stored_team_identity_mismatch");
      }
    }
    const safeBatch=batch.filter(team=>!conflictingTeams.has(team.external_id));
    if(!safeBatch.length)continue;
    const missing = safeBatch.filter(team => !existing.has(team.external_id));
    if (missing.length) {
      const inserted = await supabase.from("teams")
        .upsert(missing, { onConflict: "sport,external_id", ignoreDuplicates: true });
      if (inserted.error) throw new Error(`CBB team insert failed: ${inserted.error.message}`);
    }
    const after = await supabase.from("teams")
      .select("id,external_id,display_name").eq("sport", "cbb").in("external_id", safeBatch.map(team=>team.external_id));
    if (after.error || !after.data || after.data.length !== safeBatch.length) {
      throw new Error(`CBB team ID resolution failed: ${after.error?.message ?? "incomplete team set"}`);
    }
    for (const row of after.data) {
      const expected = safeBatch.find(team => team.external_id === Number(row.external_id));
      if (!expected)throw new Error("CBB team lookup returned an unrequested identity");
      if (!cbbProviderStoredSchoolMatches(row.display_name,{id:Number(row.external_id),full_name:expected.display_name,college:expected.location})) {
        conflictingTeams.set(Number(row.external_id),"team_identity_changed_during_seed");continue;
      }
      teamDbIds.set(Number(row.external_id), Number(row.id));
    }
  }

  // Hold every fixture using the conflicting exact team ID. Never repair a
  // name automatically or let an unrelated game's publication depend on it.
  games=games.filter(game=>{
    const teamIds=[game.home_team.id,game.visitor_team.id].filter(id=>conflictingTeams.has(id));
    if(!teamIds.length)return true;
    quarantinedFixtures.push({gameId:game.id,teamIds,reason:[...new Set(teamIds.map(id=>conflictingTeams.get(id)!))].join(",")});
    return false;
  });
  result.games=games.length;
  result.teams=new Set(games.flatMap(game=>[game.home_team.id,game.visitor_team.id])).size;
  if(!games.length)return result;

  const externalIds = games.map(game => game.id);
  const existingById = new Map<number, CbbExistingFixture>();
  for (const batch of chunks(externalIds, 100)) {
    const { data, error } = await supabase.from("games")
      .select("id,external_id,season,status,game_date,home_team_id,away_team_id,home_score,away_score")
      .eq("sport", "cbb").in("external_id", batch);
    if (error) throw new Error(`CBB existing fixture lookup failed: ${error.message}`);
    for (const row of data ?? []) existingById.set(Number(row.external_id), row as CbbExistingFixture);
  }
  const lockedDbIds = new Set<number>();
  const lockedMemberIdentities = new Map<number,{home:string;away:string;start:string}>();
  const dbIds = [...existingById.values()].map(row => row.id);
  for (const batch of chunks(dbIds, 100)) {
    const { data, error } = await supabase.from("prediction_records")
      .select("game_id").eq("sport", "cbb").in("game_id", batch).not("locked_at", "is", null);
    if (error) throw new Error(`CBB locked fixture lookup failed: ${error.message}`);
    for (const row of data ?? []) lockedDbIds.add(Number(row.game_id));
  }
  // CBB's member lock lives in its single-writer snapshot, not in the
  // legacy prediction_records table. The fixture seeder must honor it too.
  for (const batch of chunks(externalIds, 100)) {
    const keys = batch.map(id => `cbb::member-game::${id}`);
    const { data, error } = await supabase.from("lab_response_snapshots")
      .select("snapshot_key,payload").in("snapshot_key", keys);
    if (error) throw new Error(`CBB member lock lookup failed: ${error.message}`);
    for (const row of data ?? []) {
      const externalId = Number(String(row.snapshot_key).split("::").at(-1));
      const payload = row.payload as { snapshot?: { gameId?: number; lockedAt?: string | null; startsAt?:string };
        memberGame?:{homeTeamDisplayName?:string;awayTeamDisplayName?:string;gameStartAt?:string;lockedAt?:string|null} } | null;
      if (!Number.isSafeInteger(externalId) || payload?.snapshot?.gameId !== externalId) {
        throw new Error("CBB member lock receipt has inconsistent identity");
      }
      if (payload.snapshot.lockedAt) {
        const prior = existingById.get(externalId);
        if (!prior) throw new Error(`CBB locked member game ${externalId} has no canonical fixture`);
        lockedDbIds.add(prior.id);
        const member=payload.memberGame;
        if(member?.homeTeamDisplayName&&member.awayTeamDisplayName&&member.gameStartAt
          &&Date.parse(member.lockedAt??"")===Date.parse(payload.snapshot.lockedAt)
          &&Date.parse(member.gameStartAt)===Date.parse(payload.snapshot.startsAt??"")) {
          lockedMemberIdentities.set(prior.id,{home:member.homeTeamDisplayName,away:member.awayTeamDisplayName,start:member.gameStartAt});
        }
      }
    }
  }
  const terminalUpdates: Array<{ previous:CbbExistingFixture; values:NonNullable<ReturnType<typeof cbbLockedTerminalScore>> }> = [];
  const payloads = games.map(game => {
    const homeDbId = teamDbIds.get(game.home_team.id), awayDbId = teamDbIds.get(game.visitor_team.id);
    if (!homeDbId || !awayDbId) throw new Error("CBB seed lost an exact team ID");
    const payload = cbbCanonicalGamePayload(game, homeDbId, awayDbId);
    const previous = existingById.get(game.id);
    if(previous&&lockedDbIds.has(previous.id)&&cbbFixtureIdentityWouldChange(previous,payload)){
      const member=lockedMemberIdentities.get(previous.id);
      const originalHome=[...teams.values()].find(team=>teamDbIds.get(team.id)===previous.home_team_id);
      const originalAway=[...teams.values()].find(team=>teamDbIds.get(team.id)===previous.away_team_id);
      const memberIdentityVerified=member&&Date.parse(member.start)===Date.parse(previous.game_date)
        &&originalHome&&originalAway&&cbbProviderStoredSchoolMatches(member.home,originalHome)&&cbbProviderStoredSchoolMatches(member.away,originalAway);
      const terminal = memberIdentityVerified?cbbLockedTerminalScore(previous,payload):null;
      if(terminal){
        terminalScoresMappedToLockedIdentity.push(game.id);
        if(previous.status!=="STATUS_FINAL")terminalUpdates.push({previous,values:terminal});
        return null;
      }
      // Keep the exact public fixture and lock. Report the source conflict,
      // but do not let one changed provider row stop every other game.
      preservedLockedConflicts.push(game.id);
      return null;
    }
    assertCbbFixtureRefreshSafe(previous, payload, previous ? lockedDbIds.has(previous.id) : false);
    return payload;
  });
  for(const update of terminalUpdates){
    const {data,error}=await supabase.from("games").update(update.values)
      .eq("id",update.previous.id).eq("sport","cbb").eq("external_id",update.previous.external_id!)
      .eq("game_date",update.previous.game_date).eq("home_team_id",update.previous.home_team_id!)
      .eq("away_team_id",update.previous.away_team_id!).eq("status",update.previous.status)
      .select("id").maybeSingle();
    if(error||!data)throw new Error(`CBB terminal result continuity failed: ${error?.message??"fixture changed during refresh"}`);
  }
  for (const batch of chunks(payloads.filter((row):row is NonNullable<typeof row>=>row!==null), 100)) {
    const { error } = await supabase.from("games").upsert(batch, { onConflict: "sport,external_id" });
    if (error) throw new Error(`CBB game seed failed: ${error.message}`);
  }
  return { ...result, written: true };
}
