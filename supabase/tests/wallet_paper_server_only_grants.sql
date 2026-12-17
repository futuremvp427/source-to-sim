-- Assert applied migration grants after a clean local database replay; do not repair the database in this test.
BEGIN;
DO $$
DECLARE t text; r text; p text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'tracked_wallets','paper_experiments','source_events','source_position_state',
    'paper_trades','paper_positions','paper_settlements','worker_checkpoints',
    'worker_status','alerts','experiment_event_state','experiment_source_position_state'
  ] LOOP
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      FOREACH p IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
        IF has_table_privilege(r,'public.' || t,p) THEN
          RAISE EXCEPTION 'Unexpected % privilege % on %',r,p,t;
        END IF;
      END LOOP;
    END LOOP;
    FOREACH p IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE'] LOOP
      IF NOT has_table_privilege('service_role','public.' || t,p) THEN
        RAISE EXCEPTION 'Missing server privilege % on %',p,t;
      END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'Applied wallet/paper server-only grants verified on all twelve tables';
END $$;
ROLLBACK;
