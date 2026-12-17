-- Local CI only. Check effective wallet/paper schema protections after all migrations.
BEGIN;
DO $$
DECLARE
  t text;
  r text;
  f text;
  oid_value oid;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'tracked_wallets','paper_experiments','source_events','source_position_state',
    'paper_trades','paper_positions','paper_settlements','worker_checkpoints',
    'worker_status','alerts','experiment_event_state','experiment_source_position_state'
  ] LOOP
    oid_value := to_regclass('public.' || t);
    IF oid_value IS NULL OR NOT COALESCE((SELECT relrowsecurity FROM pg_class WHERE oid = oid_value), false) THEN
      RAISE EXCEPTION 'Missing RLS protection on public.%', t;
    END IF;
    IF EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND permissive = 'PERMISSIVE'
        AND roles && ARRAY['public','anon','authenticated']::name[]
        AND (COALESCE(qual, '') NOT IN ('false','(false)') OR
             (with_check IS NOT NULL AND with_check NOT IN ('false','(false)')))
    ) THEN
      RAISE EXCEPTION 'Unexpected permissive browser-role policy on public.%', t;
    END IF;
    IF NOT has_table_privilege('service_role', oid_value, 'SELECT') THEN
      RAISE EXCEPTION 'Server read access missing on public.%', t;
    END IF;
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      -- Report grants separately: RLS is not equivalent to revoked privileges.
      RAISE NOTICE 'public.% role %: SELECT %, INSERT %, UPDATE %, DELETE %, TRUNCATE %',
        t,r,has_table_privilege(r,oid_value,'SELECT'),has_table_privilege(r,oid_value,'INSERT'),
        has_table_privilege(r,oid_value,'UPDATE'),has_table_privilege(r,oid_value,'DELETE'),
        has_table_privilege(r,oid_value,'TRUNCATE');
    END LOOP;
  END LOOP;
  FOREACH f IN ARRAY ARRAY[
    'acquire_worker_lease(text,text,integer)',
    'process_source_event_atomic(text,text,integer,uuid,jsonb)',
    'get_pending_experiment_source_events(uuid,integer)',
    'get_experiment_source_positions(uuid,text[])'
  ] LOOP
    oid_value := to_regprocedure('public.' || f);
    IF oid_value IS NULL THEN RAISE EXCEPTION 'Missing critical RPC public.%', f; END IF;
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF has_function_privilege(r,oid_value,'EXECUTE') THEN
        RAISE EXCEPTION 'Unexpected % EXECUTE on public.%', r,f;
      END IF;
    END LOOP;
    IF NOT has_function_privilege('service_role',oid_value,'EXECUTE') THEN
      RAISE EXCEPTION 'Server execute access missing on public.%', f;
    END IF;
  END LOOP;
  RAISE NOTICE 'Wallet/paper RLS and selected critical RPC checks passed';
END $$;
ROLLBACK;
