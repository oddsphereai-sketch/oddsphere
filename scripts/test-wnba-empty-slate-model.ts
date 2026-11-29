import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { runWnbaModel } from "../lib/services/wnba/runWnbaModel";

async function main() {
  let providerCalls = 0;
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.BALLDONTLIE_API_KEY;
  process.env.BALLDONTLIE_API_KEY = "test-only";
  globalThis.fetch = async () => { providerCalls++; throw new Error("test model loader reached"); };
  const reads: string[] = [];
  function client(data: unknown[], error: { message: string } | null = null) {
    const result = { data, error };
    const query = {
      select() { return this; }, eq() { return this; }, gte() { return this; },
      lte() { return Promise.resolve(result); },
    };
    return { from(table: string) {
      reads.push(table);
      assert.equal(table, "games", "an empty slate must not load features, locks, or write rows");
      return query;
    } } as unknown as SupabaseClient;
  }
  try {
    const empty = await runWnbaModel({ supabase: client([]), apply: false });
    assert.deepEqual(empty, { apply: false, gamesScheduled: 0, gamesWithOdds: 0, gamesPredicted: 0,
      skippedLocked: 0, written: 0, missingMarkets: [], predictions: [], errors: [] });
    assert.equal(providerCalls, 0, "an empty slate must make zero historical-provider calls");
    const insideLock = await runWnbaModel({ supabase: client([
      { game_date: new Date(Date.now() + 30 * 60_000).toISOString() },
      { game_date: new Date(Date.now() - 60_000).toISOString() },
    ]), apply: false });
    assert.equal(insideLock.written, 0);
    assert.equal(providerCalls, 0, "ineligible games must not load history or alter locks");
    await assert.rejects(runWnbaModel({ supabase: client([], { message: "database unavailable" }), apply: false }),
      /WNBA scheduled games read failed: database unavailable/);
    assert.equal(providerCalls, 0, "failed reads must fail before provider/model work");
    await assert.rejects(runWnbaModel({ supabase: client([
      { game_date: new Date(Date.now() + 2 * 60 * 60_000).toISOString() },
    ]), apply: false }), /test model loader reached/);
    assert.equal(providerCalls, 1, "an eligible slate must still reach the authoritative model loader");
    assert.deepEqual(reads, ["games", "games", "games", "games"]);
    console.log("WNBA empty-slate model tests passed: no history/write on empty or locked slates; read failures fail closed; eligible slate retains model loader.");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.BALLDONTLIE_API_KEY;
    else process.env.BALLDONTLIE_API_KEY = originalKey;
  }
}
void main();
