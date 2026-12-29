import type {TrackingRefreshSummary} from './trackingRefreshService';

export const TRACKING_REFRESH_HEALTH_RELEASE='tracking_refresh_health_2026_12_29_r1_persist_failure_reasons';
/** Bounded operator diagnostics; never alter a prediction or a result. */
export function trackingRefreshFailureMessage(summary:Pick<TrackingRefreshSummary,'totals'|'perDate'|'globalErrors'>):string|null{
 if(summary.totals.errors===0)return null;
 const errors=[...summary.perDate.flatMap(row=>row.errors.map(error=>`${row.date}: ${error}`)),...summary.globalErrors];
 return (`tracking_refresh_errors:${summary.totals.errors}:`+(errors.length?errors.slice(0,8).join('; '):'details unavailable')).slice(0,1800);
}
