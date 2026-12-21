import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export default function ReaderDesignReviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  redirect("/dev/reader-design-review/site");
}
