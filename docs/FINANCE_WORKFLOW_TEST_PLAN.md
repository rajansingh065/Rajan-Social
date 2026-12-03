# Finance workflow verification plan

This is a test-only checklist. Use synthetic records and test identities only. Do not use real bank statements, government IDs, payment credentials, or real funds.

## Current deployed components

- Supabase project: Rajan Social
- Edge Function: `finance-workflow` (JWT verification enabled)
- Finance evidence bucket: private, 20 MiB maximum object size, PDF/JPEG/PNG/WebP/CSV
- Seven read-only finance reporting views are present.
- Creator and finance summary screens are already integrated into the Expo app source.
- Finance ledger and source records are append-only; corrections are separate reversal/adjustment entries.

## Automated checks

- GitHub Actions runs `npm ci` and `npm run typecheck` on pushes and pull requests.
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
