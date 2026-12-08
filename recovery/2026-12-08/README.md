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

The remaining worker failure was traced to Polymarket retiring the legacy Data API `/trades` endpoint (HTTP 410). The source was migrated to Data API v2 and then hardened to use durable-checkpoint-bounded catch-up windows. Application tests, typecheck and production build passed. The separate schema-contract failure seen in CI predates these changes and reproduces on untouched main; it concerns Sports Shadow SELECT grants and was intentionally not altered as part of this recovery.

The repaired main SHA captured by this recovery branch is `f98609e9a521460c5de9fb553875681f8c1053cd`.

Post-deploy verification observed the live workers calling `/v2/trades`, proving the 410 endpoint retirement was no longer the active path. One v2 request returned HTTP 429; the existing host cooldown engaged, and the checkpoint-window hardening was added to reduce that load. A later scheduler-success check should still be used when database access is available.
