import type { ReviewSample } from "../contracts";
export type StatsSupplement = { originalGameSha256:string; history:ReviewSample["history"]; retrievedAt:string; source:string; notice:string; gap?:string };
export type StatsCapture = {sport:string;capturedAt:string;byGame:Record<string,StatsSupplement>};

/** Score ingesters retain provider-native final tokens; scheduled zeroes are not results. */
export function isRecordedFinal(status:string) {
  return ["final","completed","off"].includes(status.trim().toLowerCase().replace(/^status_/,""));
}
