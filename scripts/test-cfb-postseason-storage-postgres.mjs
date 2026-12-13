// Disposable PostgreSQL proof only. Local mode accepts a PGlite module path;
// CI mode requires the explicit disposable localhost PostgreSQL contract.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const modulePath = process.argv[2];
if (!modulePath || modulePath.includes("://")) throw Error("Supply an isolated PostgreSQL module path");
let db;
if (process.argv.includes("--ci-disposable")) {
  const url = new URL(process.env.MARKET_BRAIN_POSTGRES_URL ?? "http://invalid");
  if (process.env.MARKET_BRAIN_POSTGRES_PROOF_DISPOSABLE !== "YES" ||
      url.protocol !== "postgresql:" || url.hostname !== "127.0.0.1" ||
      url.port !== "5432" || url.pathname !== "/oddsphere_market_brain_test") {
    throw Error("Refusing a database outside the explicit disposable CI contract");
  }
  const { default: pg } = await import(pathToFileURL(modulePath).href);
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  db = { query: (sql, values) => client.query(sql, values), exec: sql => client.query(sql), close: () => client.end() };
} else {
  const { PGlite } = await import(pathToFileURL(modulePath).href);
  db = new PGlite();
}
try {
  await db.exec(`CREATE TEMP TABLE cfb_forward_evidence_snapshots (
    id bigint PRIMARY KEY, week integer NOT NULL,
    payload jsonb NOT NULL, payload_sha256 text NOT NULL,
    locked_at timestamptz,
    CONSTRAINT cfb_forward_evidence_snapshots_week_check CHECK(week BETWEEN 0 AND 20)
  ); CREATE INDEX cfb_postseason_original_index ON cfb_forward_evidence_snapshots(id);
  INSERT INTO cfb_forward_evidence_snapshots VALUES
   (1,0,'{"original":"opening"}','literal-opening-hash',NULL),
   (2,20,'{"original":"locked","price":-110}','literal-lock-hash','2026-12-12T19:00:59Z');`);
  const original = (await db.query("SELECT * FROM cfb_forward_evidence_snapshots ORDER BY id")).rows;
  const metadataSql = `SELECT c.relacl,c.relrowsecurity,c.relforcerowsecurity,
    (SELECT count(*)::int FROM pg_index i WHERE i.indrelid=c.oid) AS indexes
    FROM pg_class c WHERE c.oid='pg_temp.cfb_forward_evidence_snapshots'::regclass`;
  const metadata = (await db.query(metadataSql)).rows;
  // Reproduce the real all-or-nothing failure: one CFP game rejects its batch.
  await assert.rejects(db.exec(`INSERT INTO cfb_forward_evidence_snapshots VALUES
    (3,1,'{"bowl":true}','bowl',NULL),(4,999,'{"cfp":true}','cfp',NULL)`), /week_check/);
  assert.deepEqual((await db.query("SELECT * FROM cfb_forward_evidence_snapshots ORDER BY id")).rows, original);
  const migration = readFileSync("lib/db/schema-migration-cfb-postseason-week-999-20261213.sql", "utf8");
  assert(!/\b(?:UPDATE|DELETE|TRUNCATE|GRANT|REVOKE)\b/i.test(migration), "constraint-only repair");
  const isolatedMigration = migration.replaceAll("public.cfb_forward_evidence_snapshots", "pg_temp.cfb_forward_evidence_snapshots");
  await db.exec(isolatedMigration);
  await db.exec(isolatedMigration);
  assert.deepEqual((await db.query("SELECT * FROM cfb_forward_evidence_snapshots ORDER BY id")).rows, original,
    "every original locked payload, hash, clock and regular week stays exact");
  assert.deepEqual((await db.query(metadataSql)).rows, metadata, "permissions, RLS and indexes stay unchanged");
  const games = JSON.parse(readFileSync("scripts/fixtures/cfb-dec15-21-provider-games-20261213.json", "utf8"));
  assert.equal(games.length, 13);
  assert.equal(games.filter(game => game.week === 999).length, 4);
  const batch = games.map(game => `(${game.id},${game.week},'${JSON.stringify(game).replaceAll("'", "''")}'::jsonb,'provider-${game.id}',NULL)`).join(",");
  await db.exec(`INSERT INTO cfb_forward_evidence_snapshots VALUES ${batch}`);
  const accepted = (await db.query("SELECT id::text,week,payload FROM cfb_forward_evidence_snapshots WHERE id>2 ORDER BY id")).rows;
  assert.equal(accepted.length, 13, "all next-week games append in one successful batch");
  for (const game of games) {
    const stored = accepted.find(row => row.id === String(game.id));
    assert.equal(stored.week, game.week, "literal provider week999 is never remapped");
    assert.deepEqual(stored.payload, game, "complete source survives PostgreSQL JSONB");
  }
  for (const week of [-1, 21, 998, 1000]) {
    await assert.rejects(db.exec(`INSERT INTO cfb_forward_evidence_snapshots VALUES(9,${week},'{}','invalid',NULL)`), /week_check/);
  }
  console.log("PASS CFB original batch failure, exact constraint migration/rerun, 13-game postseason slate including four literal week999 CFP games, invalid-week refusal and unchanged original locks/payloads/hashes/indexes/permissions.");
} finally { await db.close(); }
