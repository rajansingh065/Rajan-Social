# Rajan Social — Finance Ledger Foundation

Status: finance database foundation and authenticated recordkeeping workflows are deployed to Supabase project `rajan social` (project ref `shctljlyjkthyqqnvooa`). The read-only finance dashboard is mounted in the Expo app source. Full device testing, migration-source reconciliation, backup/restore drills, and external accounting review are still pending.

## Goals

Track who advertises whose app, business, platform, or creator profile; which creator ran the campaign; where the ad appeared; how many days it ran; what was agreed, invoiced, received, spent, paid, refunded, or remains due.

## Database tables

- `finance_advertisers`: advertiser/business/creator-advertiser account and account owner.
- `finance_campaigns`: immutable campaign brief, target type (business/app/creator/platform/other), optional promoted creator, budget, fee rate, schedule, destination, and terms snapshot.
- `finance_campaign_status_events`: append-only campaign status history.
- `finance_campaign_creators`: creator assigned to campaign, agreed fee, currency, and deliverables.
- `finance_ad_deliveries`: day-level delivery evidence, content reference, active minutes, billable day fraction, impressions, clicks, views, and proof object path.
- `finance_creator_expenses`: creator-submitted expense claim and receipt reference.
- `finance_creator_expense_status_events`: append-only expense review/reimbursement history.
- `finance_payment_events`: payer, payee, direction, campaign, exact calculated amount, actual settled amount, provider reference, idempotency key, and receipt reference.
- `finance_payment_status_events`: append-only payment status history.
- `finance_invoices` and `finance_invoice_events`: immutable invoice facts and append-only invoice status history.
- `finance_platform_expenses`: hosting, operations, vendor, and other platform costs.
- `finance_tax_entries`: tax calculation/period records linked to source transactions and journals.
- `finance_reconciliation_batches` and `finance_reconciliation_items`: imported provider statements and transaction-by-transaction matching.
- `finance_approval_events`: append-only review and approval decisions.
- `finance_journals` and `finance_journal_lines`: double-entry accounting journal with debit/credit lines.
- `finance_audit_events`: append-only audit events with SHA-256 hash chaining.
- `finance_audit_chain_head`: private chain-head state used by the audit trigger.

Three reporting views are available: `finance_campaign_financial_summary`, `finance_creator_account_summary`, and `finance_advertiser_account_summary`.

## Precision and INR settlement

- Internal calculated amounts, creator fees, expenses, delivery fractions, and fee rates use PostgreSQL `NUMERIC` (up to 12 decimal places); binary floating point is not used.
- Actual INR settlement is recorded separately to 2 decimal places because rupee payment rails settle to paise.
- Do not silently round internal values. Store the calculated amount and the actual settled amount separately; any settlement difference must be explicitly accounted for.
- Example precision check: `0.0000001` is retained exactly as `0.000000100000`.
- Currency is currently restricted to INR. Add FX tables and conversion evidence before supporting other currencies.

## Integrity and access

- Financial source rows and journal rows are append-only: database triggers reject UPDATE and DELETE.
- Corrections must be new reversal/adjustment entries; original entries remain visible.
- Each inserted financial record produces an audit event. Audit events are hash-chained using SHA-256 with a serialized chain-head lock.
- RLS is enabled on all new finance tables. Authenticated clients have SELECT access only, constrained to the advertiser/creator involved or registered platform owner. Authenticated INSERT/UPDATE/DELETE grants on finance tables and reporting views are zero.
- Backend service role is the only intended writer; never expose its key in the mobile app.
- The chain and database controls provide tamper evidence and strong access restrictions, not a mathematical guarantee against a fully privileged infrastructure administrator. Independent encrypted backups and externally retained signed checkpoints remain operational work.

## Important unfinished work

1. Add server-side, authenticated RPC/Edge Functions for advertiser onboarding, campaign creation, creator assignment, daily delivery evidence, expense submission/review, payment status ingestion, and balanced journal posting.
2. The deferred journal-balance constraint is installed. Add a controlled posting function and automated tests before enabling journal writes.
3. Add private evidence-upload rules for invoices, creator receipts, and delivery proof; store only object paths and metadata, never bank passwords, UPI PINs, or full card data.
4. Add payment-provider webhook signature verification, idempotency, duplicate detection, refunds, chargebacks, reconciliation automation, and payout approvals. No provider is connected and no money moves from this schema alone.
5. Connect the reporting views to owner, advertiser, and creator dashboards.
6. Add accounting-period close, tax reports validated by an accountant, backup/restore drills, and independent audit export.
7. Integrate the workflows into the Expo app only after the existing app build environment can start and be tested. The current Ronda dev sandbox previously failed at startup with Node heap out-of-memory; do not claim app UI completion until verified.
8. Keep real payment collection, custody, and payouts disabled until a legally eligible adult/business owns the required merchant and payout accounts and a compliant payment provider is configured.

## Verification completed

- Supabase project is ACTIVE_HEALTHY.
- 20 finance tables and 7 reporting views are present.
- 38 append-only triggers, 18 insert-audit triggers, and 19 RLS policies were verified.
- Authenticated INSERT/UPDATE/DELETE grants on finance tables and reporting views: 0.
- All seven reporting views compile successfully.
- Numeric precision test retained `0.0000001` exactly.
- Existing legacy campaign, earnings, payout-request, and wallet tables were left untouched; their row counts were zero at inspection time.


## Work completed on 2026-12-03

- Moved the three finance row-visibility helper functions from the exposed `public` schema into the non-exposed `private` schema. Authenticated users retain only the execute rights needed by RLS; anonymous users cannot execute them through the Data API.
- Created a private `finance-evidence` Storage bucket (20 MiB per object; PDF, JPEG, PNG, WebP, CSV). Authenticated users can upload/read only inside their own user-ID folder. Client-side update/delete is not permitted. Owner-side review is intended to use the trusted backend.
- Added service-role-only atomic RPCs for campaign creation + initial status, creator assignment, daily delivery evidence, creator expense submission + status, expense review, campaign status history, and balanced journal posting.
- Journal posting requires 2–100 balanced lines, INR, owner registry membership, and a unique idempotency key. A SHA-256 request hash prevents the same idempotency key being reused with different journal lines. The unique constraint handles concurrent duplicate requests.
- Expense review cannot mark an expense as reimbursed. Reimbursement is not a status that this system may claim until a separately verified settlement integration exists.
- Deployed Edge Function `finance-workflow`, version 6, with JWT verification enabled. It verifies the user session, keeps the service-role key server-side, checks owner membership, and requires an AAL2 session for owner-only actions.
- Added a read-only `FinanceLedger` app component and mounted it under the signed-in home screen. It reads the three reporting views and displays exact database decimal strings without converting currency to JavaScript floating-point values.

## Finance workflow actions

The Edge Function accepts authenticated POST JSON actions:
- `get_evidence_url` (owner-only cross-user evidence access uses a 5-minute signed URL and checks that the object is linked to a finance record)
- `create_advertiser`
- `create_campaign`
- `assign_creator`
- `record_delivery`
- `submit_expense`
- `set_campaign_status`
- `review_expense`
- `create_invoice_draft`
- `set_invoice_status` (paid statuses blocked)
- `record_platform_expense`
- `record_tax_entry` (accountant review required)
- `create_reconciliation_batch` (all imported items start as needs_review)
- `post_journal`

Money amounts must be supplied as decimal strings (up to 12 decimal places). There is intentionally no collect-money, transfer-money, refund-money, or payout action. A campaign status of `refunded` and an expense status of `reimbursed` cannot be created through these workflows.

## Verification and remaining limitations

- Edge Function is ACTIVE at version 6 with JWT verification enabled.
- The finance RPCs are executable by `service_role` only; checks show `anon` and `authenticated` have no EXECUTE permission on those RPCs.
- The finance helper functions are no longer in the exposed `public` schema. Remaining security-advisor warnings are from pre-existing non-finance app functions, plus the project-wide leaked-password protection setting.
- The audit chain is still empty because no real/sample financial records have been inserted. The hash-chain head remains the all-zero initial hash.
- The read-only finance dashboard source is mounted in the signed-in app home screen. It has not yet passed a clean typecheck or been run on a physical Android device. The previous development sandbox ran out of Node heap; do not claim device verification.
- The existing repository migration folder contains only nine earlier social migrations while the connected database has many more historical migrations. The four original finance foundation migrations were applied before their SQL source was committed. This migration-history drift must be reconciled before claiming a clean, reproducible full database rebuild.
- Independent encrypted offsite backups, externally signed audit checkpoints, backup-restore drills, invoice/tax workflows, provider statement import automation, and accountant review remain pending.
- No payment provider is connected. No money has been collected, held, transferred, refunded, or paid out.
- Real payment operations remain disabled until a legally eligible adult/business controls the merchant and payout accounts and a compliant provider is configured.


## Additional hardening

- Moved `is_registered_platform_owner()` into the non-exposed `private` schema. The two owner-roster/security-audit RLS policies continue to use the same function object, and authenticated execution is granted only for policy evaluation.
- Moved the audit-chain head into `private`, removed all client/service-role table grants, and disabled RLS on that private control table. The hash trigger is a fixed-search-path SECURITY DEFINER trigger function; its direct EXECUTE grant is revoked.
- Disabled the legacy `request_creator_payout(bigint)` RPC for anon and authenticated roles. No payout request or transfer path is available from the app.
- Changed the legacy creator wallet summary RPC to SECURITY INVOKER; it now relies on the existing own-row RLS policies.
- Updated the legacy creator earnings screen so it no longer calculates a purported total balance from only the latest 20 wallet rows. It displays recent historical entries as exact decimal strings instead.
- The Supabase security advisor now reports five remaining SECURITY DEFINER app RPCs (follow-request flows and owner staff actions). They have explicit caller/ownership checks; the owner staff actions require AAL2. The only remaining RLS-without-policy info finding is the unrelated study-tutor usage table. Leaked-password protection is still disabled and requires a project Auth settings change that is not available through the connected database tools.
- A rollback-only database test inserted a temporary audit event, confirmed a 64-character SHA-256 hash and matching chain-head update, then rolled the transaction back. No test event persisted and the chain head returned to its zero initial hash.


## Invoice, tax, operating-expense and reconciliation workflow

- Added owner/AAL2-only atomic RPCs and Edge Function actions for draft invoice creation, invoice status history, platform operating expenses, tax-entry recording, and statement reconciliation batch import.
- Invoice totals must equal subtotal + tax; invoices begin as `draft`. The workflow cannot mark invoices paid or partially paid.
- Reconciliation imports require 1–500 items, decimal-string totals, exact credit/debit sum agreement, an idempotency key, and statement evidence. Every imported item is forced to `needs_review`; this workflow does not auto-match or create payment events.
- Tax entries are recordkeeping only. The system does not calculate tax liability or file tax returns; an accountant must review tax treatment and amounts.
- Payment events, settlement status ingestion, refunds, chargebacks and payouts remain unavailable because no verified payment provider/webhook is connected.
- Reconciliation idempotency uses a unique nullable key (multiple NULLs allowed) and a SHA-256 payload hash; concurrent duplicate imports with the same key return the original batch only if the payload matches.


## Reporting views added

The reporting layer now includes seven `security_invoker=true` views: campaign financial summary, creator account summary, advertiser account summary, invoice status summary, platform expense summary, tax-period summary, and reconciliation summary. They inherit underlying table RLS and are read-only to authenticated clients. The app's FinanceLedger panel displays available summaries without calculating money from JavaScript floating-point values.


## Latest engineering updates — 2026-12-03

- Generated and committed current Supabase TypeScript schema types at `types/database.types.ts`, including all seven finance reporting views and the private audit-chain control schema.
- Typed the app's Supabase client with the generated `Database` type.
- Fixed the tax-period date validator in `finance-workflow`; valid ISO dates such as `2026-12-03` are accepted. The corrected function is deployed as version 6 with JWT verification still enabled.
- Added a GitHub Actions TypeScript validation workflow and a finance workflow test plan. The first run exposed package-lock drift: `package.json` and `package-lock.json` are not currently in sync. CI was adjusted to resolve dependencies with `npm install` before typechecking; a committed, reproducible lockfile update is still required.
- Fixed the creator earnings INR grouping expression.
- Verified all seven finance reporting views exist in the connected database. No sample or real financial rows were inserted during these checks.
