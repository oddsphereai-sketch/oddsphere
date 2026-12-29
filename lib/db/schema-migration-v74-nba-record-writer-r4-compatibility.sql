-- NBA capture schema compatibility R2. No stored record is updated.
-- Retain the exact installed atomic function and every clock, lock, identity,
-- permission and three-market guard; extend only its version allow-list.
DO $migration$
DECLARE
 definition text := pg_get_functiondef('public.commit_nba_prediction_record_game_v1(bigint,jsonb,jsonb)'::regprocedure);
 old_guard text := $guard$x->'snapshot_json'->>'nba_prediction_record_writer_release' IS DISTINCT FROM 'nba_prediction_record_writer_2026_12_24_r3_atomic_game_scope'$guard$;
 new_guard text := $guard$(x->'snapshot_json'->>'nba_prediction_record_writer_release' IS NULL OR x->'snapshot_json'->>'nba_prediction_record_writer_release' NOT IN ('nba_prediction_record_writer_2026_12_24_r3_atomic_game_scope','nba_prediction_record_writer_2026_12_29_r4_unpriced_future_admission'))$guard$;
BEGIN
 IF strpos(definition, old_guard)>0 THEN
   EXECUTE replace(definition, old_guard, new_guard);
 ELSIF strpos(definition, new_guard)=0 THEN
   RAISE EXCEPTION 'NBA capture writer guard changed; review installed function before migration';
 END IF;
END $migration$;
NOTIFY pgrst,'reload schema';
