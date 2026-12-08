# Wallet research-only transition

## Scope
Mirror Trader is a read-only public-wallet research system with a deterministic paper simulator. Preserve original source-event identities, checkpoints, independent paper ledgers, settlement provenance, and data-health indicators. Label simulated trades and stale, unknown or sample data explicitly. No signing, wallet credentials, order execution, real funds or location-restriction bypass.

## First pass
- Remove Sports Shadow from desktop and mobile navigation.
- Retire its legacy dashboard with an explicit notice.
- Return HTTP 410 from all three sports scheduler POST endpoints without invoking workers or doing network/database work.
- Preserve historical research and migrations for auditability. Do not delete production data.

## Before merging or deploying
- Review all remaining sports-specific imports, server functions, scheduled jobs, secrets, dependencies and database objects. Remove obsolete callers and disable scheduled jobs through authorized administration; verify that the wallet ingest schedule remains intact. No schema drops in this pass.
- Review the pending Polymarket Data API migration independently. Verify wallet identity before normalizing events, preserve deduplication and checkpoints, and test bounded pagination, rate limits and failure handling.
- Review the ALL scope separately: retain source history, but explicitly define which categories are eligible for paper simulation. No venue matching or sports-specific simulation in the initial product.
- Run npm ci, npm test, npm run lint, npm run build, and browser smoke tests. Review legacy tests affected by the retirement, and add tests proving all three retired endpoints perform no work. Verify main wallet ingestion, historical P&L, auth, responsive navigation, and unknown/stale-data treatment.
- Require review before merging; never deploy automatically from an untested branch.

## Independent operator transfer checklist
- Inventory repository, hosting, Lovable workspace, Supabase, scheduled jobs, domains, backups, billing and recovery contacts.
- Establish named operator accounts and least-privilege roles; no shared logins. Verify recovery access and MFA, rotate credentials through the respective provider, and revoke obsolete access only after a successful handover.
- Keep source code, configuration templates without secrets, migration history, restore instructions and operating runbooks under version control. Validate backup and restore in an isolated environment.
- Independently verify platform terms, local legal eligibility and any relevant licensing before enabling any future regulated activity. An operator must genuinely control their own account and funds; no nominee, remote trading on behalf of a restricted user, shared credentials or location masking. This branch remains paper-only.
