import { notFound } from "next/navigation";
import ProductAppFrame from "@/app/lab/components/ProductAppFrame";
import SiteReaderPreview from "./SiteReaderPreview";
import { loadSiteReaderData } from "./siteData";
import styles from "@/app/lab/components/daily-edge/reader/reader.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "OddSphere · Private reader preview", robots: { index: false, follow: false } };
export default async function SiteReaderPreviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const query = await searchParams;
  const sport = typeof query.sport === "string" ? query.sport : undefined;
  const league = typeof query.league === "string" ? query.league : undefined;
  const archive=query.archive==="1";
  const data = await loadSiteReaderData(sport, league,archive,typeof query.date==="string"?query.date:undefined);
  return <div className={styles.shell}><ProductAppFrame><SiteReaderPreview key={`${data.reviewSport}-${league ?? ""}-${archive}`} data={data} /></ProductAppFrame></div>;
}
