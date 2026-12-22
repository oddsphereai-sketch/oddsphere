import {notFound} from "next/navigation";
import {isReaderStagingPreview} from "@/lib/config/readerExperience";
import {readArchivedReader} from "@/lib/services/dailyEdge/reader/archiveSource";
import {readWorldCupArchivedReader} from "@/lib/services/dailyEdge/reader/worldCupArchive";
import ArchivedReader from "@/app/lab/components/daily-edge/reader/ArchivedReader";
import MemberReader from "@/app/lab/components/daily-edge/reader/MemberReader";
import {readNflStarterReconciliationReview} from "@/lib/services/football/nflStarterReconciliationReview";
export const dynamic="force-dynamic";
export default async function ReaderReview({searchParams}:{searchParams:Promise<{sport?:string;date?:string}>}){
 if(!isReaderStagingPreview() && !(process.env.READER_REVIEW_ENABLED==="true" && process.env.VERCEL_ENV!=="production"))notFound();
 const query=await searchParams;
 if(query.sport==="nfl"){
  const fixture=readNflStarterReconciliationReview();if(!fixture)notFound();
  return <><div className="mb-5 rounded-xl border border-violet-400/30 p-3 text-sm text-violet-100"><strong>NFL forecast reconciliation · staging rehearsal</strong><p className="mt-1 text-xs text-gray-400">Canonical writer output · captured {new Date(fixture.capturedAt).toLocaleString("en-US",{timeZone:"America/New_York"})} ET · no production writes. This captured review is separate from the automatically refreshed current board.</p></div><MemberReader snapshot={fixture.snapshot} history={{}} pitcherFirstInningHistory={{}} sport="nfl" freshContractRead={false} reviewMode={false} initialAvailability={fixture.availability}/></>;
 }
 const sport=query.sport==="soccer"?"soccer":query.sport==="wnba"?"wnba":"mlb";
 const data=await (sport==="soccer"?readWorldCupArchivedReader():readArchivedReader(sport,query.date)).catch(()=>null);
 if(data)return <ArchivedReader data={data}/>;
 return <section className="rounded-xl border border-white/15 p-6 text-gray-300"><h1 className="text-lg font-bold text-white">Archived reader review unavailable</h1><p className="mt-2 text-sm">The original stored game and locked evidence could not be loaded together. No forecast has been reconstructed and no paid offseason provider was requested.</p></section>;
}
