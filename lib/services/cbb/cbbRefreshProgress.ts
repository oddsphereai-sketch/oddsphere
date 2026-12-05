/** Publication scheduling only; never changes a game's numerical inputs. */
export const CBB_REFRESH_PROGRESS_RELEASE="cbb_refresh_progress_2026_12_05_r1_bounded_fair_publication";
export const CBB_EVALUATION_BUDGET_MS=300_000;
export function orderCbbRefreshWork<T extends {game:{id:number;date:string}}>(rows:readonly T[],anchorDate:string,prior:ReadonlyMap<number,{snapshot:{capturedAt:string}}>,slate:(at:string)=>string):T[]{
 return [...rows].sort((a,b)=>Number(slate(a.game.date)!==anchorDate)-Number(slate(b.game.date)!==anchorDate)||
  Date.parse(prior.get(a.game.id)?.snapshot.capturedAt??"1970-01-01")-Date.parse(prior.get(b.game.id)?.snapshot.capturedAt??"1970-01-01")||
  Date.parse(a.game.date)-Date.parse(b.game.date)||a.game.id-b.game.id);
}
