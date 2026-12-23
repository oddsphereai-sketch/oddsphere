import assert from 'node:assert/strict';
import { verifiedRepair, repair } from './operator/repair-cbb-wvu-tech-display-name.mjs';
const row = { id: 497590, sport: 'cbb', external_id: 916, slug: 'cbb-916',
  provider_ids: { balldontlie: { id: 916 } }, name: 'Golden Bears', short_display_name: 'Golden Bears',
  abbreviation: 'WVT', location: '', display_name: 'Golden Bears', updated_at: '2026-11-14T05:02:36Z' };
const team = { id: 916, full_name: 'WVU Tech Golden Bears', college: 'WVU Tech', name: 'Golden Bears', abbreviation: 'WVUT' };
const game = { id: 10885154, season: 2026, date: '2026-12-24T00:00:00Z', home_team: { id: 340, full_name: 'Marshall Thundering Herd' }, visitor_team: team };
assert.deepEqual(verifiedRepair(row, team, game), { display_name: 'WVU Tech Golden Bears' });
for (const bad of [{ ...row, external_id: 917 }, { ...row, display_name: 'California Golden Bears' },
  { ...row, provider_ids: { balldontlie: { id: 25 } } }, { ...row, location: 'California' }]) {
  assert.throws(() => verifiedRepair(bad, team, game));
}
assert.throws(() => verifiedRepair(row, { ...team, college: 'California' }, game));
assert.throws(() => verifiedRepair(row, team, { ...game, visitor_team: { ...team, id: 25 } }));
assert.throws(() => verifiedRepair(row, team, { ...game, home_team: { id: 341 } }));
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
assert.equal((await repair({ db: dry, team, game })).writes, 0);
assert.equal(dry.mutations.length, 0);
const db = fakeDb(row);
assert.equal((await repair({ db, team, game, apply: true })).writes, 1);
assert.deepEqual(db.mutations, [{ display_name: 'WVU Tech Golden Bears' }]);
assert.deepEqual(db.stored, { ...row, display_name: 'WVU Tech Golden Bears' });
assert.ok(db.filters.some(([key, value]) => key === 'updated_at' && value === row.updated_at));
assert.ok(db.filters.some(([key, value]) => key === 'display_name' && value === row.display_name));
assert.equal((await repair({ db, team, game, apply: true })).writes, 0, 'Repair is idempotent');
await assert.rejects(repair({ db: fakeDb(row, true), team, game, apply: true }), /compare-and-set/);
const foreign = fakeDb({ ...row, display_name: 'California Golden Bears' });
await assert.rejects(repair({ db: foreign, team, game, apply: true }));
assert.equal(foreign.mutations.length, 0);
console.log('CBB exact metadata repair: identity, scope, dry-run, CAS, idempotency and rejection tests passed');
