# Rajan Social — Finance Ledger Foundation

Status: additive database foundation applied to Supabase project `rajan social` (project ref `shctljlyjkthyqqnvooa`). This is database groundwork only. The app screens, server workflows, provider integration, and real payouts are not complete.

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
- 20 finance tables and 3 reporting views are present.
- 38 append-only triggers, 18 insert-audit triggers, and 19 RLS policies were verified.
- Authenticated INSERT/UPDATE/DELETE grants on finance tables and reporting views: 0.
- All three reporting views compile successfully.
- Numeric precision test retained `0.0000001` exactly.
- Existing legacy campaign, earnings, payout-request, and wallet tables were left untouched; their row counts were zero at inspection time.
