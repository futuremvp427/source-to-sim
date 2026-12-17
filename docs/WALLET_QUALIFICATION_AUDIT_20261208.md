# Wallet qualification audit — 2026-12-08

Scope: public wallet research and simulated paper records only. No trade execution or production changes.

## Findings from repository inspection
- Candidate research fetches two pages of up to 250 trades and a single up-to-250 position response. Neither is evidence of lifetime completeness. Candidate trade pagination currently accepts malformed responses as empty and stops silently on repeated cursors; unify its parser with the validated wallet-ingestion transport after confirming the current provider contract.
- Seed candidates are from a user-observed weekly weather leaderboard snapshot, not a fresh category-independent discovery feed.
- The legacy composite allocates 35% to similarity with the reference weather wallet. Retain this as a diagnostic, not an all-category qualification criterion. Do not overwrite historical scores with an unversioned formula.
- The current phase makes sample P&L unavailable when required fields are missing, avoids inferring settlement from a zero mark, and rejects ROI with unknown basis. A redeemable flag is still a public API indicator, not independent settlement proof. Realized P&L is only a visible-position sample. The existing field name pnlAllTime is legacy and needs a UI-label audit.
- The drawdown calculation is based on dated position results, not a marked equity curve. Slippage sampling uses four trades; historical prices do not establish executable depth or fees. The existing robustness calculator also needs its missing-input and share-weighted-cost assumptions reviewed.
- Promotion creates an isolated disabled paper experiment; keep this invariant. Existing weather-only promotion is intentional until category-scope design is reviewed.

## Required next steps
1. Validate existing source transport, candidate pagination, position and closed-position coverage, stable wallet identity, and non-trade activity.
2. Separate verified cash-flow/settlement evidence, bounded sample estimates, unknown fields, and paper results. Do not use stale or incomplete evidence for qualification.
3. Design versioned, category-neutral evidence gates and a separate forward-paper cohort; require complete accounting, actual observations, and clearly stated sample sizes. No automatic activation.
4. Fix CI regressions without weakening protections: legacy sports endpoint tests assert the old active behavior; replace with explicit retirement tests and preserve archive-module tests. Investigate schema-contract failure separately; do not loosen the frozen contract.
5. Review production schedules, permissions, secrets and backup/restore before deployment.

## Validation state
Audit CI run 48102676525 on prior branch head 7dcc45a failed both validate and schema-contract. Test suite reported 132 passed files, 3 failed files, 1 skipped; typecheck and build skipped. This report does not claim passing tests on the subsequent changes. Main and production remain untouched.
