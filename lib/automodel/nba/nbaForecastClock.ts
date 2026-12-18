/** Exact source/finalization ordering, including PostgreSQL sub-millisecond clocks. */
export function nbaForecastTimestampKey(value: string): bigint {
  const at = Date.parse(value);
  const match = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.(\d{1,9}))?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!Number.isFinite(at) || !match) throw new Error("Invalid NBA feedback finalization timestamp");
  const submillisecond = (match[1] ?? "").padEnd(9, "0").slice(3);
  return BigInt(at) * BigInt(1_000_000) + BigInt(submillisecond);
}
