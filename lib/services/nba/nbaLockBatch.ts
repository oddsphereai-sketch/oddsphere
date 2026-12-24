export const NBA_LOCK_BATCH_RELEASE = 'nba_lock_batch_2026_12_24_r1_two_game_fair_scope' as const;
export const NBA_LOCK_BATCH_SIZE = 2;
/** Bounded native-law work in the existing minute sweep. Rotation ensures a
 * permanently failing game cannot starve the rest of a same-tip slate. */
export function selectNbaLockBatch<T extends {game_id:number;game_date?:string|null}>(games:readonly T[],now:Date):T[]{
 if(!Number.isFinite(now.getTime()))throw new Error('Invalid NBA lock batch clock');
 const sorted=[...games].sort((a,b)=>Date.parse(a.game_date??'')-Date.parse(b.game_date??'')||a.game_id-b.game_id);
 if(sorted.length<=NBA_LOCK_BATCH_SIZE)return sorted;
 const offset=(Math.floor(now.getTime()/60_000)*NBA_LOCK_BATCH_SIZE)%sorted.length;
 return Array.from({length:NBA_LOCK_BATCH_SIZE},(_,i)=>sorted[(offset+i)%sorted.length]!);
}
