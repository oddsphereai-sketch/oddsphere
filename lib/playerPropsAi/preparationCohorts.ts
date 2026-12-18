/** Pure invocation-local ordering. A source-only earlier cohort may share the
 * next review cohort's preparation fence, but no source is omitted and no paid
 * claim is authorized here. Native order within each original cohort survives.
 */
export function propsPreparationCohorts<T extends {id:string}>(groups:readonly (readonly T[])[],potentiallyDue:ReadonlySet<string>){
  const result:{games:T[];deferredSourceIds:Set<string>}[]=[];
  let sourceOnly:T[]=[];
  for(const group of groups){
    if(group.some(game=>potentiallyDue.has(game.id))){
      result.push({games:[...sourceOnly,...group],deferredSourceIds:new Set(sourceOnly.map(game=>game.id))});
      sourceOnly=[];
    }else sourceOnly.push(...group);
  }
  if(sourceOnly.length)result.push({games:sourceOnly,deferredSourceIds:new Set()});
  return result;
}
