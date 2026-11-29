/** Read original, checksum-bound receipts without replacing their values.
 * libm transcendental results can differ across execution runtimes. */
export const CBB_STORED_RECEIPT_VALIDATION_RELEASE = "cbb_stored_receipt_validation_2026_11_29_r2_transcendental_roundtrip" as const;
const derived = new Set(["expectedDownside", "assessedNetWinProbability", "stressedNetWinProbability"]);
export function sameCbbStoredConfidenceRisk(recomputed: object, stored: object, verifiedOriginal = false): boolean {
  const original = stored as Record<string, unknown>;
  if (Object.keys(recomputed).length !== Object.keys(stored).length) return false;
  return Object.entries(recomputed).every(([key, value]) => {
    if (!Object.hasOwn(original, key)) return false;
    const previous = original[key];
    if (typeof value === "number" && !Number.isFinite(value) || typeof previous === "number" && !Number.isFinite(previous)) return false;
    if (value === previous) return true;
    return verifiedOriginal && derived.has(key) && typeof value === "number" && typeof previous === "number" &&
      Number.isFinite(value) && Number.isFinite(previous) &&
      Math.abs(value - previous) <= 64 * Number.EPSILON * Math.max(Math.abs(value), Math.abs(previous));
  });
}
