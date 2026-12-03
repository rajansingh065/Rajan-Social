# Finance workflow source snapshots

These files mirror the final server-side SQL definitions currently applied to the connected Supabase project. They are documentation/source snapshots, not a replacement for the complete Supabase migration history.

The live database already contains the earlier finance foundation migrations (20261203090940 through 20261203091415), but their original SQL files were not present in this repository branch and the Supabase migration listing exposes only version/name metadata. The repo's migration folder also lacks several older app migrations. Do not treat this branch as a clean one-command rebuild until that migration drift is reconciled from a verified schema dump or the original migration sources.

- `finance-evidence-storage.sql`: private helper schema and immutable evidence bucket policies.
- `finance-security-hardening.sql`: final owner-helper, audit-chain-head, legacy payout disablement, and wallet-summary security changes.
- `finance-workflow-final-functions.sql`: final service-role-only atomic RPC definitions and grants.
- `supabase/functions/finance-workflow/index.ts`: deployed authenticated Edge Function source.

- `finance-reporting-views.sql`: the four additional security-invoker reporting views for invoices, operating expenses, tax periods, and reconciliation batches.
