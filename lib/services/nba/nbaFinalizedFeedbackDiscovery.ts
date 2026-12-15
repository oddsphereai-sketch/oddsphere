import type { SupabaseClient } from "@supabase/supabase-js";

export const NBA_FEEDBACK_DISCOVERY_RELEASE = "nba_feedback_discovery_2026_12_15_r2_complete_native_roots" as const;
const PAGE_SIZE = 250;
const MAX_PAGES = 20;
const MAX_BYTES = 4 * 1024 ** 2;
const FINALIZATION_OVERLAP_MS = 24 * 60 * 60 * 1000;
function timestampKey(value: string): bigint {
  const at = Date.parse(value);
  const match = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.(\d{1,9}))?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!Number.isFinite(at) || !match) throw new Error("Invalid NBA feedback finalization timestamp");
  const submillisecond = (match[1] ?? "").padEnd(9, "0").slice(3);
  return BigInt(at) * BigInt(1_000_000) + BigInt(submillisecond);
}

/** Grades finalize by UPDATE: their row IDs may predate the model checkpoint.
 * Follow the genuine finalization clock, with ID only as the same-clock tie
 * breaker. Inclusive boundaries plus the caller's consumed-original ledger
 * prevent both lost updates and duplicate learning. This function only SELECTs.
 */
export async function visitNbaFinalizedFeedbackRows<T extends { id: number; graded_at: string }>(args: {
  client: SupabaseClient;
  market: "spread" | "total";
  calibrationRelease: string;
  /** Exact root labels only; the caller must validate each original parent receipt. */
  compatibleRootReleases?: readonly string[];
  columns: string;
  since: string;
  through: string;
  consume: (row: T) => void;
}): Promise<void> {
  const checkpoint = Date.parse(args.since), upper = Date.parse(args.through);
  if (![checkpoint, upper].every(Number.isFinite) || checkpoint > upper) throw new Error("Invalid NBA feedback discovery window");
  const roots = args.compatibleRootReleases;
  if (roots && (roots.length < 1 || roots.length > 5 || new Set(roots).size !== roots.length ||
      roots.some(value => typeof value !== "string" || !value.length))) throw new Error("Invalid NBA feedback root membership");
  // Grading stamps its timestamp before the database upsert commits. Revisit
  // one bounded day to catch in-flight updates behind a prior request clock;
  // the consumed-original ledger makes these repeat reads non-learning.
  const lower = checkpoint - FINALIZATION_OVERLAP_MS;
  const since = new Date(lower).toISOString(), through = new Date(upper).toISOString();
  let lastClock = since, lastKey = timestampKey(since), lastId = 0, bytes = 0;
  const lowerKey = timestampKey(since), upperKey = timestampKey(through);
  const signal = AbortSignal.timeout(15_000);
  for (let page = 0; page < MAX_PAGES; page++) {
    let query = args.client.from("prediction_grades").select(args.columns)
      .eq("prediction_records.sport", "nba").eq("prediction_records.market", args.market);
    query = roots ? query.in("prediction_records.calibration_version", [...roots])
      : query.eq("prediction_records.calibration_version", args.calibrationRelease);
    query = query
      .gte("graded_at", since).lte("graded_at", through)
      .order("graded_at", { ascending: true }).order("id", { ascending: true }).limit(PAGE_SIZE).abortSignal(signal);
    if (page > 0) {
      query = query.or(`graded_at.gt.${lastClock},and(graded_at.eq.${lastClock},id.gt.${lastId})`);
    }
    const result = await query;
    if (result.error) throw new Error(`NBA finalized feedback discovery failed: ${result.error.message}`);
    const rows = (result.data ?? []) as unknown as T[];
    bytes += Buffer.byteLength(JSON.stringify(rows));
    if (rows.length > PAGE_SIZE || bytes > MAX_BYTES) throw new Error("NBA finalized feedback discovery budget exceeded");
    for (const row of rows) {
      const key = timestampKey(row.graded_at);
      if (!Number.isSafeInteger(row.id) || row.id <= 0 || key < lowerKey || key > upperKey ||
          key < lastKey || key === lastKey && row.id <= lastId) throw new Error("NBA feedback finalization page identity/order failed");
      lastClock = row.graded_at; lastKey = key; lastId = row.id;
      args.consume(row);
    }
    if (rows.length < PAGE_SIZE) return;
  }
  // No checkpoint may advance when exhaustion has not been proved.
  throw new Error("NBA finalized feedback discovery page budget exceeded");
}
