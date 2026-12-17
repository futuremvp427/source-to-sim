-- PROPOSED release migration body, not yet in the migration chain.
-- Review with local CLI, generate a versioned migration, and validate before deployment.
-- Keep RLS enabled and preserve existing service_role grants.
REVOKE ALL PRIVILEGES ON TABLE
  public.tracked_wallets,
  public.paper_experiments,
  public.source_events,
  public.source_position_state,
  public.paper_trades,
  public.paper_positions,
  public.paper_settlements,
  public.worker_checkpoints,
  public.worker_status,
  public.alerts,
  public.experiment_event_state,
  public.experiment_source_position_state
FROM PUBLIC, anon, authenticated;
