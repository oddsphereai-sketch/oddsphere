import { notFound } from "next/navigation";
import { connection } from "next/server";
import CandidateDailyEdgePage from "@/app/lab/daily-edge/CandidateDailyEdgePage";
import ProductAppFrame from "@/app/lab/components/ProductAppFrame";
import LiveReaderServer from "./LiveReaderServer";
import {rememberLiveBoard} from "./snapshotRegistry";
import type {ReviewSport} from "../contracts";
import { withReadOnlyPreview } from "./readOnly";
import styles from "@/app/lab/components/daily-edge/reader/reader.module.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "OddSphere · Live reader preview", robots: { index: false, follow: false } };
export default async function LiveReaderPage({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  await connection();
  const query=await searchParams;
  const effectiveQuery=query.sport==="soccer"&&!query.league?{...query,league:"epl"}:query;
  const board = await withReadOnlyPreview(() => CandidateDailyEdgePage({searchParams:Promise.resolve(effectiveQuery), developmentReader: LiveReaderServer,developmentSnapshotObserver:(snapshot,context)=>{if(effectiveQuery.league!=="world-cup")return rememberLiveBoard(effectiveQuery.league==="ucl"||effectiveQuery.sport==="ucl"?"ucl":snapshot.sport as ReviewSport,snapshot,context)}}));
  return <div className={styles.shell}><ProductAppFrame>{board}</ProductAppFrame></div>;
}
