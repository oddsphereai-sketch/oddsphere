import assert from 'node:assert/strict';
import { verifiedRepair, repair } from './operator/repair-cbb-slate-display-names.mjs';
import { readFile } from 'node:fs/promises';
const manifest = JSON.parse(await readFile(new URL('./operator/cbb-slate-display-name-repair-20261223.json', import.meta.url), 'utf8'));
const entry = manifest.rows[0];
const row = entry.before, team = entry.provider;
const game = { id: entry.fixture.id, season: entry.fixture.season, date: entry.fixture.date,
  home_team: { id: entry.fixture.otherId, full_name: entry.fixture.otherName }, visitor_team: team };
assert.deepEqual(verifiedRepair(row, team, game, entry), { display_name: 'WVU Tech Golden Bears' });
for (const bad of [{ ...row, external_id: 917 }, { ...row, display_name: 'California Golden Bears' },
  { ...row, provider_ids: { balldontlie: { id: 25 } } }, { ...row, location: 'California' }]) {
  assert.throws(() => verifiedRepair(bad, team, game, entry));
}
assert.throws(() => verifiedRepair(row, { ...team, college: 'California' }, game, entry));
assert.throws(() => verifiedRepair(row, team, { ...game, visitor_team: { ...team, id: 25 } }, entry));
assert.throws(() => verifiedRepair(row, team, { ...game, home_team: { id: 341 } }, entry));
function fakeDb(initial, conflict = false) {
  const db = { stored: structuredClone(initial), mutations: [], filters: [] };
  db.from = table => {
    assert.equal(table, 'teams', 'No forecast, fixture, tracking, snapshot, or locked-record access allowed');
    let patch;
    const q = {
      select() { return q; }, eq(key, value) { db.filters.push([key, value]); return q; },
      contains(key, value) { db.filters.push([key, value]); return q; },
      update(value) { patch = value; db.mutations.push(value); return q; },
      async single() {
        if (patch && conflict) return { error: { message: 'compare-and-set failed' }, data: null };
        if (patch) db.stored = { ...db.stored, ...patch };
        return { error: null, data: structuredClone(db.stored) };
      },
    }; return q;
  }; return db;
}
const dry = fakeDb(row);
assert.equal((await repair({ db: dry, team, game, entry })).writes, 0);
assert.equal(dry.mutations.length, 0);
const db = fakeDb(row);
assert.equal((await repair({ db, team, game, entry, apply: true })).writes, 1);
assert.deepEqual(db.mutations, [{ display_name: 'WVU Tech Golden Bears' }]);
assert.deepEqual(db.stored, { ...row, display_name: 'WVU Tech Golden Bears' });
assert.ok(db.filters.some(([key, value]) => key === 'updated_at' && value === row.updated_at));
assert.ok(db.filters.some(([key, value]) => key === 'display_name' && value === row.display_name));
assert.equal((await repair({ db, team, game, entry, apply: true })).writes, 0, 'Repair is idempotent');
await assert.rejects(repair({ db: fakeDb(row, true), team, game, entry, apply: true }), /compare-and-set/);
const foreign = fakeDb({ ...row, display_name: 'California Golden Bears' });
await assert.rejects(repair({ db: foreign, team, game, entry, apply: true }));
assert.equal(foreign.mutations.length, 0);
console.log('CBB exact metadata repair: identity, scope, dry-run, CAS, idempotency and rejection tests passed');

for (const target of manifest.rows) {
 const fixture = { id: target.fixture.id, date: target.fixture.date, season: target.fixture.season,
  [target.fixture.side]: target.provider,
  [target.fixture.side === 'home_team' ? 'visitor_team' : 'home_team']: { id: target.fixture.otherId, full_name: target.fixture.otherName } };
 const targetDb = fakeDb(target.before);
 assert.equal((await repair({ db: targetDb, team: target.provider, game: fixture, entry: target, apply: true })).writes, 1);
 assert.deepEqual(targetDb.mutations, [{ display_name: target.provider.full_name }]);
 assert.deepEqual(targetDb.stored, { ...target.before, display_name: target.provider.full_name });
}
assert.equal(new Set(manifest.rows.map(r => r.before.id)).size, manifest.rows.length);
console.log(`Verified all ${manifest.rows.length} exact incident targets; only display_name may change`);
