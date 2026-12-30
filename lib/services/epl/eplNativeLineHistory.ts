import type { SupabaseClient } from "@supabase/supabase-js";
import type { DailyEdgeResponse } from "@/app/lab/lib/labTypes";
import type { EplStoredPriceObservation } from "./buildEplDailyEdgePreview";
import { readEplStoredPriceHistory, persistEplLineHistory } from "./eplLineHistoryStore";
import { EPL_EXTERNAL_ID_OFFSET } from "./eplProductionPipeline";

const NATIVE_CONTRACTS = { exactTotalContracts: true, atomicMarketCaptures: true } as const;

/** Keep real same-book contract/clock families for the existing EPL writer.
 * Historical partial captures remain partial; no opposite side is invented. */
export function readEplNativePriceHistory(providerIds: number[], options: { client?: SupabaseClient } = {}) {
  return readEplStoredPriceHistory(providerIds, EPL_EXTERNAL_ID_OFFSET, "EPL", { ...options, ...NATIVE_CONTRACTS });
}

export function persistEplNativePriceHistory(input: {
  response: DailyEdgeResponse; allBookPrices?: EplStoredPriceObservation[];
  apply: boolean; client?: SupabaseClient;
}) {
  return persistEplLineHistory({ ...input, externalIdOffset: EPL_EXTERNAL_ID_OFFSET, label: "EPL", ...NATIVE_CONTRACTS });
}

/** The displayed wager is Over/Under2.5. Other real contracts inform the model
 * through their own line and paired price, never this execution-price trail. */
export function eplCanonicalDisplayHistory(rows: readonly EplStoredPriceObservation[]) {
  return rows.filter(row => row.market !== "total" || row.line === 2.5);
}
