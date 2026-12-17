-- Test proposed grants correction only in disposable local CI; always roll back.
BEGIN;
\ir ../release-review/wallet_paper_server_only_grants.sql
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
  RAISE NOTICE 'Proposed wallet/paper grants correction passed; transaction will roll back';
END $$;
ROLLBACK;
