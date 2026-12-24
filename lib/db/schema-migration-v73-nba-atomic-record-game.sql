-- Same sport-scoped writer; all official markets commit or none do.
CREATE OR REPLACE FUNCTION public.commit_nba_prediction_record_game_v1(
 p_game_id bigint,p_inserts jsonb,p_updates jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE
 item jsonb; patch jsonb; prior public.prediction_records; gid public.games;
 cnt integer; inserted integer:=0; updated integer:=0; cols text; vals text;
 sources jsonb; expected integer; actual_ids bigint[]; planned_ids bigint[];
BEGIN
 IF jsonb_typeof(p_inserts)<>'array' OR jsonb_typeof(p_updates)<>'array' THEN RAISE EXCEPTION 'NBA capture requires arrays'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('nba-record-game:'||p_game_id::text,0));
 SELECT * INTO STRICT gid FROM public.games WHERE id=p_game_id AND sport='nba';
 IF gid.game_date IS NULL OR clock_timestamp()>=gid.game_date THEN RAISE EXCEPTION 'NBA capture cannot write after tip'; END IF;
 -- A concurrent lock takes precedence over the entire proposed game.
 PERFORM id FROM public.prediction_records WHERE game_id=p_game_id AND sport='nba' FOR UPDATE;
 SELECT count(*) INTO cnt FROM public.prediction_records WHERE game_id=p_game_id AND sport='nba' AND locked_at IS NOT NULL;
 IF cnt>0 THEN RETURN jsonb_build_object('inserted',0,'updated',0,'locked',jsonb_array_length(p_inserts)+jsonb_array_length(p_updates)); END IF;
 expected:=CASE WHEN gid.slate_date>='2026-10-20'::date THEN 3 ELSE 2 END;
 sources:=p_inserts || COALESCE((SELECT jsonb_agg(to_jsonb(r)||(x->'payload')) FROM jsonb_array_elements(p_updates) x JOIN public.prediction_records r ON r.id=(x->>'id')::bigint),'[]'::jsonb);
 IF jsonb_array_length(sources)<>expected THEN RAISE EXCEPTION 'Incomplete NBA game capture'; END IF;
 SELECT count(DISTINCT x->>'market') INTO cnt FROM jsonb_array_elements(sources) x;
 -- UPDATE patches deliberately retain immutable identity; validate through old rows below.
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(sources) x WHERE x->>'market' NOT IN ('moneyline','spread','total')) OR cnt<>expected THEN RAISE EXCEPTION 'NBA official markets differ'; END IF;
 SELECT array_agg(id ORDER BY id) INTO actual_ids FROM public.prediction_records WHERE game_id=p_game_id AND sport='nba';
 SELECT array_agg((x->>'id')::bigint ORDER BY (x->>'id')::bigint) INTO planned_ids FROM jsonb_array_elements(p_updates) x;
 IF actual_ids IS DISTINCT FROM planned_ids OR COALESCE(cardinality(planned_ids),0)+jsonb_array_length(p_inserts)<>expected THEN RAISE EXCEPTION 'NBA source identity changed'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(sources) x WHERE
   (x->>'game_date')::timestamptz IS DISTINCT FROM gid.game_date OR
   (x->>'published_at')::timestamptz>=gid.game_date OR (x->>'published_at')::timestamptz>clock_timestamp() OR
   x->>'published_at' IS NULL OR x->>'model_version' IS NULL OR
   jsonb_typeof(x->'snapshot_json'->'nba_game_dto_at_capture') IS DISTINCT FROM 'object' OR
   jsonb_typeof(x->'snapshot_json'->'nba_daily_edge_game_at_capture') IS DISTINCT FROM 'object' OR
   x->'snapshot_json'->>'nba_prediction_record_writer_release' IS DISTINCT FROM 'nba_prediction_record_writer_2026_12_24_r3_atomic_game_scope') THEN RAISE EXCEPTION 'Invalid NBA capture clock or writer'; END IF;
 IF (SELECT count(DISTINCT x->>'published_at') FROM jsonb_array_elements(sources) x)<>1 OR
    (SELECT count(DISTINCT x->>'model_version') FROM jsonb_array_elements(sources) x)<>1 OR
    (SELECT count(DISTINCT x->'snapshot_json'->'nba_game_dto_at_capture') FROM jsonb_array_elements(sources) x)<>1 OR
    (SELECT count(DISTINCT x->'snapshot_json'->'nba_daily_edge_game_at_capture') FROM jsonb_array_elements(sources) x)<>1 THEN RAISE EXCEPTION 'NBA capture sources differ'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_inserts) LOOP
   IF item->>'sport'<>'nba' OR (item->>'game_id')::bigint<>p_game_id OR item ? 'id' OR item ? 'created_at' THEN RAISE EXCEPTION 'Invalid NBA insert identity'; END IF;
   SELECT string_agg(quote_ident(key),',' ORDER BY key),string_agg('r.'||quote_ident(key),',' ORDER BY key) INTO cols,vals FROM jsonb_object_keys(item) key;
   EXECUTE format('INSERT INTO public.prediction_records (%s) SELECT %s FROM jsonb_populate_record(NULL::public.prediction_records,$1) r',cols,vals) USING item;
   inserted:=inserted+1;
 END LOOP;
 FOR item IN SELECT value FROM jsonb_array_elements(p_updates) LOOP
   patch:=item->'payload';
   IF patch ?| ARRAY['id','game_id','sport','market','slate_date','created_at','external_id','game_prediction_id'] THEN RAISE EXCEPTION 'NBA update cannot replace immutable identity'; END IF;
   SELECT * INTO STRICT prior FROM public.prediction_records WHERE id=(item->>'id')::bigint AND game_id=p_game_id AND sport='nba';
   SELECT string_agg(quote_ident(key),',' ORDER BY key),string_agg('r.'||quote_ident(key),',' ORDER BY key) INTO cols,vals FROM jsonb_object_keys(patch) key;
   EXECUTE format('UPDATE public.prediction_records SET (%s)=(SELECT %s FROM jsonb_populate_record($1,$2) r) WHERE id=$3 AND locked_at IS NULL',cols,vals) USING prior,patch,prior.id;
   GET DIAGNOSTICS cnt=ROW_COUNT;
   IF cnt<>1 THEN RAISE EXCEPTION 'NBA lock acquired during capture'; END IF;
   updated:=updated+1;
 END LOOP;
 IF clock_timestamp()>=gid.game_date THEN RAISE EXCEPTION 'NBA capture crossed tip during commit'; END IF;
 RETURN jsonb_build_object('inserted',inserted,'updated',updated,'locked',0);
END $$;
REVOKE ALL ON FUNCTION public.commit_nba_prediction_record_game_v1(bigint,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commit_nba_prediction_record_game_v1(bigint,jsonb,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
