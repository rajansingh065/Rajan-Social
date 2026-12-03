# Rajan Social — Finance Ledger Foundation

Status: database foundation applied to Supabase project `rajan social` (project ref `shctljlyjkthyqqnvooa`). This document records the scope and safety boundaries. It does not claim that the app UI, payment-provider integration, or real payouts are complete.

## Goals

Track each advertiser, campaign, creator assignment, delivery day, performance record, creator expense, incoming payment, outgoing payment, refund, and accounting journal. Preserve enough evidence to answer who paid whom, for which campaign, how much, and for what delivery period.

## Database tables

- `finance_advertisers`: advertiser/business account identity and owner.
- `finance_campaigns`: immutable campaign brief, agreed INR budget, fee rate, schedule, and terms snapshot.
- `finance_campaign_status_events`: append-only status history; do not overwrite the original campaign.
- `finance_campaign_creators`: creator assigned to a campaign, agreed fee, currency, and deliverables.
- `finance_ad_deliveries`: day-level delivery evidence, content reference, active minutes, billable day fraction, impressions, clicks, views, and proof object path.
- `finance_creator_expenses`: creator-submitted expense claim and receipt reference.
- `finance_creator_expense_status_events`: append-only expense review/reimbursement history.
- `finance_payment_events`: payer, payee, direction, campaign, exact calculated amount, actual settled amount, provider reference, idempotency key, and receipt reference.
- `finance_payment_status_events`: append-only payment status history.
- `finance_journals` and `finance_journal_lines`: double-entry accounting journal with debit/credit lines.
- `finance_audit_events`: append-only audit events with SHA-256 hash chaining.
- `finance_audit_chain_head`: private chain-head state used by the audit trigger.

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
- RLS is enabled on all new finance tables. Authenticated clients have SELECT access only, constrained to the advertiser/creator involved or registered platform owner. Authenticated INSERT/UPDATE/DELETE grants are zero.
- Backend service role is the only intended writer; never expose its key in the mobile app.
- The chain and database controls provide tamper evidence and strong access restrictions, not a mathematical guarantee against a fully privileged infrastructure administrator. Keep independent encrypted backups and externally retained signed checkpoints as a later operational control.

## Important unfinished work

1. Add server-side, authenticated RPC/Edge Functions for advertiser onboarding, campaign creation, creator assignment, daily delivery evidence, expense submission/review, payment status ingestion, and balanced journal posting.
2. Enforce journal balancing before commit; the deferred database constraint is installed. Add a controlled posting function and tests before enabling journal writes.
3. Add evidence upload rules for invoices, creator receipts, and delivery proof; store only private object paths and metadata, never bank passwords, UPI PINs, or full card data.
4. Add payment-provider webhook signature verification, idempotency, duplicate detection, refunds, chargebacks, reconciliation, and payout approvals. No provider is connected and no money moves from this schema alone.
5. Add owner, advertiser, and creator dashboards backed by the reporting views:
   - `finance_campaign_financial_summary`
   - `finance_creator_account_summary`
   - `finance_advertiser_account_summary`
6. Add daily reconciliation, tax reports, invoice numbering, accounting-period close, backup/restore drills, and independent audit export.
7. Integrate these views and workflows into the Expo app only after the existing app build environment can start and be tested. The current Ronda dev sandbox previously failed at startup with Node heap out-of-memory; do not claim app UI completion until verified.
8. Keep real payment collection, custody, and payouts disabled until a legally eligible adult/business owns the required merchant and payout accounts and a compliant payment provider is configured.

## Verification completed

- Supabase project is ACTIVE_HEALTHY.
- 13 `finance_*` tables were created.
- 24 append-only triggers, 11 insert-audit triggers, and 12 RLS policies were verified.
- Authenticated INSERT/UPDATE/DELETE grants on `finance_*` tables: 0.
- Campaign, creator, and advertiser reporting views compile successfully.
- Numeric precision test retained `0.0000001` exactly.
- Existing legacy campaign, earnings, payout-request, and wallet tables were left untouched; their current row counts were zero at inspection time.
