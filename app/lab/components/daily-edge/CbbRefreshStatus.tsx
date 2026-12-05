import type {DailyEdgeResponse} from "@/app/lab/lib/labTypes";
export function CbbRefreshStatus({progress}:{progress:DailyEdgeResponse["cbbRefreshProgress"]}){
 if(!progress?.deferred)return null;
 return <aside role="status" className="rounded-lg border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-sm text-amber-100">
  <strong>Board refresh in progress.</strong> {progress.evaluated} games updated this cycle. {progress.retained} keep their previous published predictions while the remaining games refresh. Each game retains its original update time.
 </aside>;
}
