import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

// Incident-specific metadata repair. No model, fixture, lock, or forecast writes.
export const REPAIR = 'cbb_slate_display_names_2026_12_23_r1';
export function verifiedRepair(row, team, game, entry) {
  assert.ok(entry, 'Exact incident manifest entry required');
  for (const key of Object.keys(entry.before)) {
    if (!['display_name', 'updated_at'].includes(key)) assert.deepEqual(row[key], entry.before[key]);
  }
  assert.equal(row.sport, 'cbb');
  assert.equal(row.provider_ids?.balldontlie?.id, team.id);
  assert.equal(row.external_id, team.id);
  assert.ok([entry.before.display_name, entry.provider.full_name].includes(row.display_name));
  for (const key of ['id', 'name', 'full_name', 'college', 'abbreviation']) assert.equal(team[key], entry.provider[key]);
  assert.equal(game.id, entry.fixture.id);
  assert.equal(game.season, entry.fixture.season);
  assert.equal(Date.parse(game.date), Date.parse(entry.fixture.date));
  const own = game[entry.fixture.side];
  const other = game[entry.fixture.side === 'home_team' ? 'visitor_team' : 'home_team'];
  assert.equal(other?.id, entry.fixture.otherId);
  assert.equal(other?.full_name, entry.fixture.otherName);
  for (const key of ['id', 'name', 'full_name', 'college', 'abbreviation']) assert.equal(own?.[key], team[key]);
  return Object.freeze({ display_name: team.full_name });
}

export async function repair({ db, team, game, entry, apply = false }) {
  const before = await db.from('teams').select('*').eq('id', entry.before.id).eq('sport', 'cbb').single();
  if (before.error) throw new Error('Cannot read exact CBB team');
  const patch = verifiedRepair(before.data, team, game, entry);
  if (before.data.display_name === patch.display_name) return { release: REPAIR, status: 'already_repaired', writes: 0 };
  if (!apply) return { release: REPAIR, status: 'dry_run', writes: 0, teamId: before.data.id, patch };
  // Compare-and-set: a concurrent metadata edit fails rather than being overwritten.
  const result = await db.from('teams').update(patch)
    .eq('id', before.data.id).eq('sport', 'cbb').eq('external_id', entry.before.external_id)
    .eq('display_name', before.data.display_name).eq('updated_at', before.data.updated_at)
    .eq('abbreviation', before.data.abbreviation).eq('location', before.data.location).eq('name', before.data.name)
    .eq('short_display_name', before.data.short_display_name).eq('slug', before.data.slug)
    .contains('provider_ids', before.data.provider_ids).select('*').single();
  if (result.error || !result.data) throw new Error('CBB metadata compare-and-set failed');
  assert.equal(result.data.display_name, patch.display_name);
  for (const key of Object.keys(before.data)) {
    if (!['display_name', 'updated_at'].includes(key)) assert.deepEqual(result.data[key], before.data[key]);
  }
  return { release: REPAIR, status: 'repaired', writes: 1, teamId: before.data.id, patch };
}

async function main() {
  const { createClient } = await import('@supabase/supabase-js');
  const key = process.env.BALLDONTLIE_API_KEY;
  assert.ok(key, 'Existing provider credential required');
  const read = async path => {
    const response = await fetch(`https://api.balldontlie.io/ncaab/v1/${path}`, {
      headers: { Authorization: key }, signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Provider verification HTTP ${response.status}`);
    return (await response.json()).data;
  };
  const { readFile } = await import('node:fs/promises');
  const manifest = JSON.parse(await readFile(new URL('./cbb-slate-display-name-repair-20261223.json', import.meta.url), 'utf8'));
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } });
  const plans = [];
  // Validate every exact receipt before permitting any write.
  for (const entry of manifest.rows) {
    const team = await read(`teams/${entry.provider.id}`);
    const game = await read(`games/${entry.fixture.id}`);
    const fixture = await db.from('games').select('id,external_id,home_team_id,away_team_id').eq('sport', 'cbb').eq('external_id', game.id).single();
    if (fixture.error) throw new Error('Cannot verify canonical fixture');
    for (const field of ['id', 'external_id', 'home_team_id', 'away_team_id']) assert.equal(fixture.data[field], entry.canonicalFixture[field]);
    await repair({ db, team, game, entry });
    plans.push({ db, team, game, entry });
  }
  for (const plan of plans) console.log(JSON.stringify(await repair({ ...plan, apply: process.argv.includes('--apply') })));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
