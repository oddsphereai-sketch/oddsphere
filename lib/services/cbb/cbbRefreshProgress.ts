/** Publication scheduling only; never changes a game's numerical inputs. */
export const CBB_REFRESH_PROGRESS_RELEASE="cbb_refresh_progress_2026_12_05_r2_rolling_fair_publication";
export const CBB_EVALUATION_BUDGET_MS=300_000;
export function orderCbbRefreshWork<T extends {game:{id:number;date:string}}>(rows:readonly T[],anchorDate:string,prior:ReadonlyMap<number,{snapshot:{capturedAt:string}}>,slate:(at:string)=>string):T[]{
 // Age must precede slate preference: a larger current-day slate can consume
 // every allocation forever, even after all its games have already refreshed.
 return [...rows].sort((a,b)=>Date.parse(prior.get(a.game.id)?.snapshot.capturedAt??"1970-01-01")-Date.parse(prior.get(b.game.id)?.snapshot.capturedAt??"1970-01-01")||
  Number(slate(a.game.date)!==anchorDate)-Number(slate(b.game.date)!==anchorDate)||
  Date.parse(a.game.date)-Date.parse(b.game.date)||a.game.id-b.game.id);
}
