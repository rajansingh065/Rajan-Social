-- Reporting views; all use security_invoker=true so base-table RLS remains in force.
CREATE OR REPLACE VIEW public.finance_invoice_summary WITH (security_invoker=true) AS
SELECT i.id AS invoice_id,i.advertiser_id,i.campaign_id,i.invoice_number,i.issued_at,i.due_at,
       i.subtotal,i.tax_amount,i.total_amount,i.currency,
       latest.status AS latest_status,latest.effective_at AS latest_status_at,i.created_at
FROM public.finance_invoices i
LEFT JOIN LATERAL (
  SELECT e.status,e.effective_at
  FROM public.finance_invoice_events e
  WHERE e.invoice_id=i.id
  ORDER BY e.effective_at DESC,e.created_at DESC
  LIMIT 1
) latest ON true;

CREATE OR REPLACE VIEW public.finance_platform_expense_summary WITH (security_invoker=true) AS
SELECT date_trunc('month',e.incurred_at)::date AS expense_month,e.expense_category,
       count(*) AS expense_count,sum(e.amount) AS total_amount,sum(e.tax_amount) AS total_tax_amount
FROM public.finance_platform_expenses e
GROUP BY date_trunc('month',e.incurred_at)::date,e.expense_category;

CREATE OR REPLACE VIEW public.finance_tax_period_summary WITH (security_invoker=true) AS
SELECT t.tax_period,t.tax_type,t.direction,count(*) AS entry_count,
       sum(t.taxable_amount) AS total_taxable_amount,sum(t.tax_amount) AS total_tax_amount
FROM public.finance_tax_entries t
GROUP BY t.tax_period,t.tax_type,t.direction;

CREATE OR REPLACE VIEW public.finance_reconciliation_summary WITH (security_invoker=true) AS
SELECT b.id AS batch_id,b.provider_name,b.statement_reference,b.statement_date,
       b.opening_balance,b.closing_balance,b.total_credits,b.total_debits,
       count(i.id) AS item_count,
       count(i.id) FILTER (WHERE i.match_status='needs_review') AS needs_review_count,
       count(i.id) FILTER (WHERE i.match_status='unmatched') AS unmatched_count,
       count(i.id) FILTER (WHERE i.match_status='amount_mismatch') AS mismatch_count,
       count(i.id) FILTER (WHERE i.match_status='duplicate') AS duplicate_count,
       b.imported_at
FROM public.finance_reconciliation_batches b
LEFT JOIN public.finance_reconciliation_items i ON i.batch_id=b.id
GROUP BY b.id;

GRANT SELECT ON public.finance_invoice_summary TO authenticated;
GRANT SELECT ON public.finance_platform_expense_summary TO authenticated;
GRANT SELECT ON public.finance_tax_period_summary TO authenticated;
GRANT SELECT ON public.finance_reconciliation_summary TO authenticated;
