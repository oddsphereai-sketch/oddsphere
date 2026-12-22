import type {ReviewSample} from "./contracts";
export type ReaderStatsSupplement=Pick<ReviewSample,"history"|"historyNotice"|"availability"|"nflContext"|"cfbContext"|"cfbPassingContext"|"nhlReaderContext"|"seasonTeamStats">;
/** A stats receipt cannot replace any stored projection, market or original evidence. */
export function applyReaderStats(sample:ReviewSample,s:ReaderStatsSupplement):ReviewSample{
 return {...sample,
  history:Object.keys(s.history).length?s.history:sample.history,
  historyNotice:s.historyNotice??sample.historyNotice,
  availability:s.availability??sample.availability,
  nflContext:s.nflContext,cfbContext:s.cfbContext,cfbPassingContext:s.cfbPassingContext,
  nhlReaderContext:s.nhlReaderContext,seasonTeamStats:s.seasonTeamStats,
 };
}
