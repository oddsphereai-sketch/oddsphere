import type{SupabaseClient}from'@supabase/supabase-js';
export const NBA_TRACKING_CREATION_SCOPE_RELEASE='nba_tracking_creation_scope_2026_12_24_r1_pregame_only' as const;
/** Settlement must not rerun the forecast pipeline for a completed slate.
 * Keep future coverage exact, including rescheduled games on an older date. */
export async function loadNbaUpcomingTrackingScope(client:SupabaseClient,date:string,now=new Date()):Promise<number[]>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(now.getTime()))throw Error('Invalid NBA tracking scope clock');
 const{data,error}=await client.from('games').select('external_id').eq('sport','nba').eq('slate_date',date).gt('game_date',now.toISOString()).limit(33);
 if(error)throw Error('NBA upcoming tracking scope read failed: '+error.message);
 const ids=(data??[]).map(row=>Number(row.external_id));
 if(ids.length>32||new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<=0))throw Error('Incomplete or ambiguous NBA upcoming tracking scope');
 return ids;
}
