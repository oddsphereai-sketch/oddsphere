import type { ComponentProps } from "react";
import type ActualDailyEdgePreview from "../../experience-preview/ActualDailyEdgePreview";
import { GET as readSportActivity } from "@/app/api/lab/daily-edge-sport-activity/route";
import { withReadOnlyPreview } from "./readOnly";
import LiveReaderPreview from "./LiveReaderPreview";
export default async function LiveReaderServer(props:ComponentProps<typeof ActualDailyEdgePreview>){
 const activity=await withReadOnlyPreview(async()=>{const response=await readSportActivity();return response.json()});
 return <LiveReaderPreview {...props} developmentSportActivity={activity.sports}/>;
}
