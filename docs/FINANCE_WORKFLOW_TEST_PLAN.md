# Finance workflow verification plan

This is a test-only checklist. Use synthetic records and test identities only. Do not use real bank statements, government IDs, payment credentials, or real funds.

## Current deployed components

- Supabase project: Rajan Social
- Edge Function: `finance-workflow` (JWT verification enabled)
- Finance evidence bucket: private, 20 MiB maximum object size, PDF/JPEG/PNG/WebP/CSV
- Seven read-only finance reporting views are present.
- Creator and finance summary screens are already integrated into the Expo app source.
- Finance ledger and source records are append-only; corrections are separate reversal/adjustment entries.

## Verified status snapshot (2026-12-03)

The following checks were observed directly against the connected Supabase project and GitHub Actions. These are structural checks, not end-to-end acceptance tests.

- GitHub Actions App checks for commit `29fe33ee77ca8d707a630b74249521d8691a8ef1`: **passed**. Expo dependency compatibility, Expo Doctor, web export, Android export, iOS export, TypeScript, and both Supabase Edge Function Deno checks completed successfully.
- GitHub Actions App checks and Validate workflow for commit `314708e74fc42aa8e406cd8575a733f258e069cd`: **both passed**.
- Supabase schema inventory: 19 `finance_*` base tables, 7 `finance_*` reporting views, 59 triggers attached to finance tables, and 16 `finance_*` public functions.
- Current finance source-record count checked across payment events, journals, invoices, tax entries, and reconciliation batches: **0**. This is an empty test ledger, not proof of posted transactions.
- RLS is enabled on all 19 finance base tables. The authenticated role has SELECT access and no direct INSERT, UPDATE, or DELETE table privileges on those tables.
- `finance-evidence` exists as a private bucket with a 20 MiB object limit and PDF/JPEG/PNG/WebP/CSV MIME allowlist. Upload/download and expiring signed-URL tests remain pending.
- Supabase Security Advisor reports no critical issues in the latest available check. Remaining warnings: leaked-password protection is disabled; five existing social/owner `SECURITY DEFINER` RPCs are callable by authenticated users; and six social tables have multiple permissive policies.
- The five flagged authenticated `SECURITY DEFINER` RPCs were reviewed individually. Follow-request functions scope work to `auth.uid()`; owner staff functions require both the registered owner identity and an AAL2 session. Their authenticated execution is intentional for these app workflows, so they were retained rather than blindly revoked. Separately, three finance trigger functions that still used `search_path=public, pg_temp` were hardened to an empty `search_path` by migration `20261203103402_harden_finance_trigger_search_paths`; direct catalog verification confirms the setting on all three.
- One exact duplicate SELECT policy on `public.conversation_members` was removed. The remaining six multiple-policy findings have distinct predicates that implement separate access cases; they were not merged without broader behavior tests.
- All 38 uncovered foreign-key columns in the public schema now have leading-column indexes. A direct catalog check confirms **0 uncovered public foreign keys** after applied migration version `20261203102015`. The repository migration filename has been aligned to `supabase/migrations/20261203102015_index_uncovered_public_foreign_keys.sql`; managed `auth` and `storage` schemas were intentionally left untouched.
- The finance Edge Function no longer imports a remote Supabase Edge Runtime type declaration; Deno checks reuse the npm-installed dependency tree. The full App checks rerun passed on commit `29fe33ee77ca8d707a630b74249521d8691a8ef1`.
- The new migration source for the duplicate policy cleanup is recorded at `supabase/migrations/20261203101449_remove_duplicate_conversation_members_read_policy.sql`. The foreign-key index migration uses the live-applied version `20261203102015`, and finance trigger search-path hardening is recorded at `supabase/migrations/20261203103402_harden_finance_trigger_search_paths.sql`. The repository's full historical migration source is still incomplete relative to migrations already applied to the live database. Do not reconstruct missing SQL from migration names or apply duplicate migrations.
- GitHub Actions App checks (Expo Doctor, web/Android/iOS exports, TypeScript, and both Deno Edge Function checks) and the separate Validate workflow both passed on PR head `e60d25023e72f7e9e7b2842e282bd301af8e13d5`.
- A full backup/restore drill, finance workflow integration tests, and physical Android device testing have not yet passed.

The CI workflow currently uses `npm install --no-audit --no-fund` followed by `npm run typecheck`; it does **not** use `npm ci` until the checked-in lockfile is reconciled. A green typecheck is not a release approval.

## Automated checks

- GitHub Actions runs `npm install --no-audit --no-fund`, dependency vulnerability checks, Expo compatibility/doctor, web/Android/iOS exports, TypeScript, and Supabase Edge Function Deno checks on the App checks workflow.
- The Validate workflow runs dependency installation and `npm run typecheck`.
- Tax-period validation accepts an ISO date such as `2026-12-03` and rejects malformed input.
- Internal numeric amounts are sent as decimal strings, never JavaScript floating-point values.
- INR settlement amounts remain paise precision; internal calculation columns retain their configured decimal precision.

## Required integration tests before any real-world use

1. **Authentication**
   - Missing, expired, malformed, and invalid JWTs are rejected.
   - Normal creator actions cannot act as another creator.
   - Owner-only actions reject non-owners and require a recent AAL2 session.
2. **Advertisers and campaigns**
   - Create a synthetic advertiser.
   - Create a campaign under that advertiser.
   - Verify another account cannot view or modify that campaign.
   - Assign a synthetic creator and verify only that creator can record their own delivery.
3. **Delivery evidence**
   - Upload a synthetic proof file to a UUID-scoped path.
   - Reject path traversal, wrong-user paths, unsupported MIME types, and oversized files.
   - Confirm signed evidence URLs expire after five minutes.
4. **Expenses and reviews**
   - Submit a synthetic creator expense.
   - Verify the owner review is append-only and the creator cannot approve their own expense.
   - Verify rejected expenses remain visible in history.
5. **Invoices and taxes**
   - Create an invoice draft with synthetic values.
   - Check subtotal + tax = total.
   - Exercise valid and invalid tax-period dates.
   - Do not treat a tax entry as a filed tax return; accountant review remains required.
6. **Journal integrity**
   - Post a synthetic journal with at least two lines and equal debit/credit totals.
   - Reject unbalanced journals, zero-sided lines, invalid account codes, and duplicate idempotency keys.
   - Verify concurrent retries create only one journal.
   - Verify corrections are recorded as reversals/adjustments, never edits.
7. **Reconciliation**
   - Import a synthetic statement with duplicate, unmatched, mismatched, and matched rows.
   - Verify idempotent re-import does not duplicate a batch.
   - Ensure all unresolved rows remain marked for review.
8. **Reporting**
   - Confirm advertiser, creator, invoice, tax, expense, campaign, and reconciliation views respect row-level access.
   - Compare view totals against source rows and balanced journals.
9. **Recovery and audit**
   - Produce an encrypted backup and restore it into a separate test project.
   - Verify audit-chain hashes and retain an independently stored signed checkpoint.
   - Confirm a restore does not overwrite production data.

## Deliberately disabled

- Payment gateway collection, payment webhooks from a real provider, bank transfers, UPI transfers, creator payouts, and custody of funds.
- Do not enable these until an eligible adult/legal business owns the accounts, provider onboarding and compliance are complete, and the workflow has been independently reviewed.

## Release gate

Do not mark finance as production-ready until every required integration test has evidence, the backup restore succeeds, the security review is clear, and the app passes Android device testing.
