# Mirror Trader Dashboard Recovery Runbook

Snapshot prepared: 2026-12-08

## What is preserved

- Complete application source code in this branch.
- Database schema and migrations committed in the repository.
- Lovable project metadata:
  - project: Mirror Trader Dashboard
  - project id: 4b638e7d-0e5f-4bf3-92cc-48cb757308fc
  - workspace id: 55jDbK5Ew52fdQEeVVT9
- Critical non-secret application state:
  - `recovery/2026-12-08/critical-state.json`
- Production database table/size inventory:
  - `recovery/2026-12-08/database-inventory.json`
- Incident/recovery manifest:
  - `docs/RECOVERY_SNAPSHOT_2026-12-08.md`

## What is intentionally NOT stored in Git

Do not store private keys, service-role keys, API credentials, auth tokens, or customer/account secrets in this repository.

At minimum the server backend expects these values to be recreated securely:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Other provider credentials must be recreated from the provider account or rotated when rebuilding.

## Historical database data

The live database contains multiple gigabytes of event, telemetry, copyability, audit, and paper-ledger data. The connected Lovable interface does not expose a server-side pg_dump/export action, so those multi-GB tables are NOT copied into Git.

The schema is reproducible from migrations and critical configuration is snapshotted above. A full historical-data recovery requires a native PostgreSQL/Supabase database dump from the database provider or dashboard.

Do not mistake the recovery-state JSON for a complete historical database dump.

## Rebuild outline outside Lovable

1. Clone `futuremvp427/source-to-sim`.
2. Check out this recovery branch.
3. Provision PostgreSQL/Supabase.
4. Apply the committed migrations from a clean database.
5. Restore the critical state snapshot as needed.
6. Restore a native database dump if preservation of historical paper/event data is required.
7. Configure server-side secrets securely; never commit them.
8. Run:
   - dependency install
   - full test suite
   - TypeScript typecheck
   - production build
   - schema-contract/integration checks
9. Keep live-order submission disabled until separately reviewed and explicitly enabled.

## Current outage/fix status at snapshot time

The prior Cloudflare error 1016 was traced to a paused backend/database and was resolved by resuming it.

The remaining worker failure was independently traced to Polymarket retiring the legacy Data API `/trades` endpoint (HTTP 410). A separate fix branch/PR migrates ingestion to Data API v2. Do not assume that patch is production-ready unless its full CI gate passes and worker `last_success_at` advances after deployment.
