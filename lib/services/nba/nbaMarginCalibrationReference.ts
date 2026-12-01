import { readNbaAttestedPriceFrames, type NbaMarketConsequenceContext } from "./nbaMarketConsequence";
import { nbaResidualQuantile, type NbaPriceCoordinateLaw } from "./nbaPricedMarketMovement";

export const NBA_MARGIN_REFERENCE_RELEASE = "nba_margin_reference_2026_12_01_r1_attested_spread_pair" as const;
export type NbaMarginCalibrationReference = {
  release: typeof NBA_MARGIN_REFERENCE_RELEASE;
  role: "named_book_reference";
  sportsbook: string; provider: string; providerEventId: string; ingestionRunId: string;
  observedAt: string; capturedAt: string; line: number; fairHome: number;
  mean: number; low: number; high: number;
};

export function selectNbaMarginCalibrationReference(args: {
  context: NbaMarketConsequenceContext; law: NbaPriceCoordinateLaw;
}): NbaMarginCalibrationReference | null {
  const { context, law } = args;
  if (!context.pricesTrusted || (context.disabledMarkets?.includes("spread") || context.disabledMarkets?.includes("moneyline"))) return null;
  const at = Date.parse(context.evaluatedAt);
  if (!Number.isFinite(at)) throw new Error("Invalid NBA Margin reference clock");
  const frames = readNbaAttestedPriceFrames(context).frames.filter(f => f.market === "spread");
  type Frame = (typeof frames)[number];
  const lanes = new Map<string, Frame>();
  for (const frame of frames) {
    const lane = `${frame.book}|${frame.provider}`, previous = lanes.get(lane);
    if (previous && (Date.parse(frame.sourceAt) < Date.parse(previous.sourceAt) ||
        frame.sourceAt === previous.sourceAt && (frame.threshold !== previous.threshold || Math.abs(frame.fair - previous.fair) > 1e-9))) continue;
    lanes.set(lane, frame);
  }
  const current = [...lanes.values()].filter(f => at - Date.parse(f.captureAt) <= 120 * 60000 &&
    f.fair > 0 && f.fair < 1);
  const choose = (book: string) => current.filter(f => f.book === book).sort((a, b) =>
    Date.parse(b.captureAt) - Date.parse(a.captureAt) || Number(b.provider === "owls") - Number(a.provider === "owls"))[0];
  const selected = ["pinnacle", "circa", "bookmaker"].map(choose).find(Boolean);
  if (!selected) return null;
  const location = (p: number) => selected!.threshold + nbaResidualQuantile("spread", p, law);
  const mean = location(selected.fair), low = location(selected.fairLow), high = location(selected.fairHigh);
  if (![mean, low, high].every(Number.isFinite) || low > mean || mean > high) throw new Error("Invalid NBA Margin quote coordinate");
  return { release: NBA_MARGIN_REFERENCE_RELEASE, role: "named_book_reference", sportsbook: selected.book, provider: selected.provider,
    providerEventId: selected.event, ingestionRunId: selected.run, observedAt: selected.sourceAt,
    capturedAt: selected.captureAt, line: selected.threshold, fairHome: selected.fair, mean, low, high };
}
