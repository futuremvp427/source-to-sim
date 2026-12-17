# Independent operator deployment — release checklist

Status: development only. No production transfer, account creation, credential exchange, or live execution. A future operator must own and control their deployment, verify applicable local law and platform terms independently, and use the service only where permitted. No proxy, geolocation masking, nominee operator, shared account, or remote execution on another person's behalf.

## Current dependencies (verified in repository)
- package.json and vite.config.ts: TanStack Start/Vite/Nitro; @lovable.dev/vite-tanstack-config 2.28.0 provides plugins and defaults to Cloudflare for production builds. A successful build does not establish standalone hosting portability.
- src/server.ts: SSR fetch wrapper; preserve server error handling.
- src/integrations/supabase/client.ts and client.server.ts: environment-driven browser and server clients; browser storage uses Lovable preview broker only on recognized preview surfaces, otherwise ordinary local storage.
- src/integrations/supabase/auth-middleware.ts and src/lib/admin-auth.ts: bearer validation and explicit admin role via has_role RPC.
- src/routes/auth.tsx: currently permits sign-up and states that dashboard reads are public. Private operator deployments require an explicit access-policy review; do not assume admin-only mutations make read data private.
- supabase/config.toml: existing project reference; do not link or push a new installation to that project accidentally.
- src/routes/api/public/hooks/ingest.ts: POST-only ingest, dedicated shared scheduler secret (also accepted in apikey header), paper ledger and diagnostic notifications.
- src/lib/notify.server.ts and ingest-heartbeat.server.ts: optional Telegram and external heartbeat.

## Independent deployment gate
1. Select an independently controlled repository, hosting account and database project. Confirm permissions and intended paper-only use. Keep old production separate; never copy its credentials or auth sessions.
2. Install from the committed lockfile (CI uses bun install --frozen-lockfile). Run the existing audit CI, including clean local migration replay, typecheck and production build. Select and test a deployment adapter in staging; Lovable removal is a separate task, not completed here.
3. Provision a fresh database using verified migrations only. Audit migrations for existing host URLs, Vault references, cron tasks, seeded wallet identities and privileged grants. Do not apply against the old project. Disable all scheduled ingestion in staging until configuration and isolation checks pass.
4. Configure server-only secret store and browser-safe build variables using docs/OPERATOR_ENV.example. Create independent authentication users through the new project's authorized administrator workflow; assign minimal roles. Disable public self-registration at the provider if deployment is private, verify redirect settings, and verify read access policy for all server functions, tables, and RPCs. Do not transfer existing sessions.
5. Validate authorized/unauthorized reads and writes, RLS and grants, sign-in/out, environment isolation, simulated accounting and retired sports endpoints. Verify output bundles contain no server secrets.
6. Review every scheduler job, destination and secret, and verify only intended wallet-research ingest jobs are enabled. Make sure retired sports schedules cannot invoke a worker. Use a staging endpoint and a unique scheduler secret. No automatic discovery activation before evidence validation.
7. Test encrypted backup and restoration in isolated staging. Record schema version, commit SHA, paper ledger reconciliation, restore results and incident/rollback owner. Transfer only approved, necessary research records, not secrets or authentication data. Keep historical archive read-only where appropriate.
8. Independent operator signs off on infrastructure, compliance, security and paper-only operation. Only then consider a separately authorized deployment. No live trading is included.

## Current blockers
No production runtime, database project, scheduler configuration, backup, or operator account has been verified or changed by this checklist. Existing dashboard reads may be public; production authentication and authorization need full audit. Latest development revision must pass CI and browser smoke tests. Discovery and qualification integration and settlement evidence remain unfinished.
