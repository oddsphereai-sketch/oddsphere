import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

// Incident-specific metadata repair. No model, fixture, lock, or forecast writes.
export const REPAIR = 'cbb_wvu_tech_display_name_2026_12_23_r1';
export function verifiedRepair(row, team, game) {
  assert.equal(row.id, 497590);
  assert.equal(row.sport, 'cbb');
  assert.equal(row.external_id, 916);
  assert.equal(row.slug, 'cbb-916');
  assert.equal(row.provider_ids?.balldontlie?.id, 916);
  assert.equal(row.name, 'Golden Bears');
  assert.equal(row.short_display_name, 'Golden Bears');
  assert.equal(row.abbreviation, 'WVT');
  assert.equal(row.location, '');
  assert.ok(['Golden Bears', 'WVU Tech Golden Bears'].includes(row.display_name));
  assert.equal(team.id, 916);
  assert.equal(team.full_name, 'WVU Tech Golden Bears');
  assert.equal(team.college, 'WVU Tech');
  assert.equal(team.name, 'Golden Bears');
  assert.equal(team.abbreviation, 'WVUT');
  assert.equal(game.id, 10885154);
  assert.equal(game.season, 2026);
  assert.equal(Date.parse(game.date), Date.parse('2026-12-24T00:00:00Z'));
  assert.equal(game.home_team?.id, 340);
  assert.equal(game.home_team?.full_name, 'Marshall Thundering Herd');
  for (const key of ['id', 'name', 'full_name', 'college', 'abbreviation']) {
    assert.equal(game.visitor_team?.[key], team[key]);
  }
  return Object.freeze({ display_name: team.full_name });
}

export async function repair({ db, team, game, apply = false }) {
  const before = await db.from('teams').select('*').eq('id', 497590).eq('sport', 'cbb').single();
  if (before.error) throw new Error('Cannot read exact CBB team');
  const patch = verifiedRepair(before.data, team, game);
  if (before.data.display_name === patch.display_name) return { release: REPAIR, status: 'already_repaired', writes: 0 };
  if (!apply) return { release: REPAIR, status: 'dry_run', writes: 0, teamId: before.data.id, patch };
  // Compare-and-set: a concurrent metadata edit fails rather than being overwritten.
  const result = await db.from('teams').update(patch)
    .eq('id', before.data.id).eq('sport', 'cbb').eq('external_id', 916)
    .eq('display_name', before.data.display_name).eq('updated_at', before.data.updated_at)
    .eq('abbreviation', 'WVT').eq('location', '').eq('name', 'Golden Bears')
    .eq('short_display_name', 'Golden Bears').eq('slug', 'cbb-916')
    .contains('provider_ids', { balldontlie: { id: 916 } }).select('*').single();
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
  const team = await read('teams/916');
  const game = await read('games/10885154');
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } });
  console.log(JSON.stringify(await repair({ db, team, game, apply: process.argv.includes('--apply') })));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
