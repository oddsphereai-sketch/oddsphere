/** Pure invocation-local ordering. A source-only earlier cohort may share the
 * next review cohort's preparation fence, but no source is omitted and no paid
 * claim is authorized here. Native order within each original cohort survives.
 */
export function propsPreparationCohorts<T extends {id:string}>(groups:readonly (readonly T[])[],potentiallyDue:ReadonlySet<string>,canRefreshAfterReview:(game:T)=>boolean=()=>false){
  const result:{games:T[];deferredSourceIds:Set<string>;afterReview:T[]}[]=[];
  let sourceOnly:T[]=[];
  for(const group of groups){
    if(group.some(game=>potentiallyDue.has(game.id))){
      const afterReview=sourceOnly.filter(canRefreshAfterReview);
      result.push({games:[...sourceOnly.filter(game=>!afterReview.includes(game)),...group],deferredSourceIds:new Set(sourceOnly.map(game=>game.id)),afterReview});
      sourceOnly=[];
    }else sourceOnly.push(...group);
  }
  if(sourceOnly.length)result.push({games:sourceOnly,deferredSourceIds:new Set(),afterReview:[]});
  return result;
}
