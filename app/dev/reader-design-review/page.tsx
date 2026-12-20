import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import ProductAppFrame from "@/app/lab/components/ProductAppFrame";
import ReaderDesignReview from "./ReaderDesignReview";
import type { ReviewDataset } from "./contracts";
import styles from "./review.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "OddSphere Reader Design Review", robots: { index: false, follow: false } };

export default async function ReaderDesignReviewPage() {
  // Owner review only. Even existing experience-preview flags cannot expose
  // these local source captures in a production or Vercel preview build.
  if (process.env.NODE_ENV !== "development") notFound();
  let dataset: ReviewDataset | null = null;
  try {
    dataset = JSON.parse(await readFile(join(process.cwd(), "ops-local/learning-lab/reader-design-review-20261220/review.json"), "utf8"));
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  return <div className={styles.shell}><ProductAppFrame>{dataset ? <ReaderDesignReview dataset={dataset} /> : <div className="rounded-2xl border border-violet-400/30 bg-[#100e18] p-8 text-gray-300"><h1 className="text-xl font-bold text-white">Reader design review</h1><p className="mt-3">Local review captures are not attached. No live provider or model is called by this page.</p></div>}</ProductAppFrame></div>;
}
