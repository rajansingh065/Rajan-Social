ALTER TABLE public.finance_reconciliation_batches
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS request_hash text;
CREATE UNIQUE INDEX IF NOT EXISTS finance_reconciliation_batches_idempotency_key_uidx
  ON public.finance_reconciliation_batches(idempotency_key);

CREATE OR REPLACE FUNCTION public.finance_assign_creator_atomic(p_actor_user_id uuid, p_campaign_id uuid, p_creator_user_id uuid, p_agreed_fee numeric, p_deliverables jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.finance_campaigns c
    join public.finance_advertisers a on a.id=c.advertiser_id
    where c.id=p_campaign_id and (
      a.owner_user_id=p_actor_user_id or exists (
        select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
      )
    )
  ) then
    raise exception 'not_authorized_for_campaign' using errcode = '42501';
  end if;
  if p_creator_user_id is null or p_agreed_fee is null or p_agreed_fee < 0 then
    raise exception 'invalid_creator_assignment';
  end if;
  insert into public.finance_campaign_creators(
    campaign_id,creator_user_id,agreed_fee,currency,deliverables,assigned_by
  ) values (
    p_campaign_id,p_creator_user_id,p_agreed_fee,'INR',coalesce(p_deliverables,'{}'::jsonb),p_actor_user_id
  ) returning id into v_id;
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_create_campaign_atomic(p_actor_user_id uuid, p_advertiser_id uuid, p_campaign_name text, p_campaign_type text, p_objective text, p_agreed_budget numeric, p_platform_fee_rate numeric, p_planned_start_at timestamp with time zone, p_planned_end_at timestamp with time zone, p_promotion_target_type text, p_promoted_creator_user_id uuid, p_promoted_target_name text, p_destination_url text, p_terms jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.finance_advertisers a
    where a.id = p_advertiser_id
      and (a.owner_user_id = p_actor_user_id or exists (
        select 1 from public.platform_owner_registry o where o.owner_id = p_actor_user_id
      ))
  ) then
    raise exception 'not_authorized_for_advertiser' using errcode = '42501';
  end if;
  if p_agreed_budget is null or p_agreed_budget < 0 or p_platform_fee_rate < 0 or p_platform_fee_rate > 100 then
    raise exception 'invalid_campaign_amount_or_fee';
  end if;
  if p_destination_url is not null and p_destination_url !~ '^https://[^[:space:]]+$' then
    raise exception 'destination_url_must_use_https';
  end if;
  insert into public.finance_campaigns(
    advertiser_id,campaign_name,campaign_type,objective,currency,agreed_budget,
    platform_fee_rate,planned_start_at,planned_end_at,terms,created_by,
    promotion_target_type,promoted_creator_user_id,promoted_target_name,destination_url
  ) values (
    p_advertiser_id,btrim(p_campaign_name),coalesce(nullif(p_campaign_type,''),'sponsored_content'),
    p_objective,'INR',p_agreed_budget,p_platform_fee_rate,p_planned_start_at,p_planned_end_at,
    coalesce(p_terms,'{}'::jsonb),p_actor_user_id,coalesce(nullif(p_promotion_target_type,''),'business'),
    p_promoted_creator_user_id,p_promoted_target_name,p_destination_url
  ) returning id into v_id;
  insert into public.finance_campaign_status_events(campaign_id,status,reason,changed_by)
  values (v_id,'pending_review','Campaign submitted through the authenticated workflow',p_actor_user_id);
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_create_invoice_draft_atomic(p_actor_user_id uuid, p_advertiser_id uuid, p_campaign_id uuid, p_invoice_number text, p_subtotal numeric, p_tax_amount numeric, p_total_amount numeric, p_bill_to_snapshot jsonb, p_line_items jsonb, p_invoice_file_path text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then raise exception 'platform_owner_only' using errcode='42501'; end if;
  if p_subtotal < 0 or p_tax_amount < 0 or p_total_amount <> p_subtotal + p_tax_amount then
    raise exception 'invoice_total_must_equal_subtotal_plus_tax';
  end if;
  if p_invoice_file_path is not null and p_invoice_file_path not like p_actor_user_id::text || '/invoice/%' then
    raise exception 'invoice_file_must_be_in_owner_invoice_folder';
  end if;
  if jsonb_typeof(p_line_items) <> 'array' or jsonb_array_length(p_line_items)=0 then
    raise exception 'invoice_requires_line_items';
  end if;
  insert into public.finance_invoices(
    advertiser_id,campaign_id,invoice_number,subtotal,tax_amount,total_amount,
    currency,bill_to_snapshot,line_items,invoice_file_path,issued_by
  ) values (
    p_advertiser_id,p_campaign_id,btrim(p_invoice_number),p_subtotal,p_tax_amount,p_total_amount,
    'INR',coalesce(p_bill_to_snapshot,'{}'::jsonb),p_line_items,p_invoice_file_path,p_actor_user_id
  ) returning id into v_id;
  insert into public.finance_invoice_events(invoice_id,status,reason,changed_by)
  values (v_id,'draft','Draft invoice created; not issued or paid',p_actor_user_id);
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_create_reconciliation_batch_atomic(p_actor_user_id uuid, p_provider_name text, p_statement_reference text, p_statement_date date, p_opening_balance numeric, p_closing_balance numeric, p_total_credits numeric, p_total_debits numeric, p_statement_object_path text, p_idempotency_key text, p_items jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id uuid;
  v_hash text;
  v_existing_hash text;
  v_item jsonb;
  v_count integer;
  v_credits numeric;
  v_debits numeric;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then raise exception 'platform_owner_only' using errcode='42501'; end if;
  if p_statement_object_path is not null and p_statement_object_path not like p_actor_user_id::text || '/reconciliation/%' then
    raise exception 'statement_path_must_be_in_owner_reconciliation_folder';
  end if;
  if length(btrim(p_idempotency_key)) < 12 or length(p_idempotency_key) > 160 then
    raise exception 'invalid_idempotency_key';
  end if;
  if jsonb_typeof(p_items) <> 'array' then raise exception 'reconciliation_items_must_be_array'; end if;
  select count(*) into v_count from jsonb_array_elements(p_items);
  if v_count < 1 or v_count > 500 then raise exception 'reconciliation_batch_requires_1_to_500_items'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) x
    where x->>'direction' not in ('credit','debit')
       or coalesce((x->>'amount')::numeric,-1) < 0
       or coalesce(length(btrim(x->>'match_status')),0)=0
       or x->>'match_status' not in ('needs_review','unmatched','amount_mismatch','duplicate')
  ) then raise exception 'invalid_reconciliation_item'; end if;
  select coalesce(sum((x->>'amount')::numeric) filter(where x->>'direction'='credit'),0),
         coalesce(sum((x->>'amount')::numeric) filter(where x->>'direction'='debit'),0)
    into v_credits,v_debits
  from jsonb_array_elements(p_items) x;
  if v_credits <> p_total_credits or v_debits <> p_total_debits then
    raise exception 'statement_item_totals_do_not_match_batch_totals';
  end if;
  v_hash := encode(extensions.digest(convert_to(
    jsonb_build_object(
      'provider',p_provider_name,'statement_reference',p_statement_reference,
      'statement_date',p_statement_date,'opening_balance',p_opening_balance,
      'closing_balance',p_closing_balance,'total_credits',p_total_credits,
      'total_debits',p_total_debits,'items',p_items
    )::text,'UTF8'),'sha256'),'hex');

  insert into public.finance_reconciliation_batches(
    provider_name,statement_reference,statement_date,currency,opening_balance,
    closing_balance,total_credits,total_debits,statement_object_path,imported_by,
    idempotency_key,request_hash
  ) values (
    btrim(p_provider_name),p_statement_reference,p_statement_date,'INR',p_opening_balance,
    p_closing_balance,p_total_credits,p_total_debits,p_statement_object_path,p_actor_user_id,
    p_idempotency_key,v_hash
  )
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    select id,request_hash into v_id,v_existing_hash
    from public.finance_reconciliation_batches where idempotency_key=p_idempotency_key;
    if v_existing_hash is distinct from v_hash then raise exception 'idempotency_key_payload_mismatch'; end if;
    return v_id;
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.finance_reconciliation_items(
      batch_id,payment_event_id,external_reference,transaction_date,direction,amount,match_status,notes
    ) values (
      v_id,null,nullif(v_item->>'external_reference',''),
      nullif(v_item->>'transaction_date','')::timestamptz,
      v_item->>'direction',(v_item->>'amount')::numeric,'needs_review',nullif(v_item->>'notes','')
    );
  end loop;
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_post_journal_atomic(p_actor_user_id uuid, p_event_type text, p_source_type text, p_source_id text, p_idempotency_key text, p_memo text, p_lines jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_journal_id uuid;
  v_hash text;
  v_existing_hash text;
  v_debits numeric;
  v_credits numeric;
  v_count integer;
  v_line jsonb;
  v_line_number integer := 0;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then
    raise exception 'platform_owner_only' using errcode = '42501';
  end if;
  if coalesce(length(btrim(p_idempotency_key)),0) < 12 or length(p_idempotency_key) > 160 then
    raise exception 'invalid_idempotency_key';
  end if;
  if jsonb_typeof(p_lines) <> 'array' then
    raise exception 'journal_lines_must_be_array';
  end if;
  select count(*) into v_count from jsonb_array_elements(p_lines);
  if v_count < 2 or v_count > 100 then
    raise exception 'journal_requires_2_to_100_lines';
  end if;
  select coalesce(sum((x->>'debit')::numeric),0),
         coalesce(sum((x->>'credit')::numeric),0)
    into v_debits,v_credits
  from jsonb_array_elements(p_lines) x;
  if v_debits <= 0 or v_debits <> v_credits then
    raise exception 'journal_debits_must_equal_credits';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_lines) x
    where coalesce(length(btrim(x->>'account_code')),0)=0
       or ((coalesce((x->>'debit')::numeric,0) > 0) = (coalesce((x->>'credit')::numeric,0) > 0))
       or coalesce((x->>'debit')::numeric,0) < 0
       or coalesce((x->>'credit')::numeric,0) < 0
  ) then
    raise exception 'invalid_journal_line';
  end if;
  v_hash := encode(extensions.digest(convert_to(p_lines::text,'UTF8'),'sha256'),'hex');

  insert into public.finance_journals(
    event_type,source_type,source_id,idempotency_key,currency,memo,actor_id,request_hash
  ) values (
    p_event_type,p_source_type,p_source_id,p_idempotency_key,'INR',p_memo,p_actor_user_id,v_hash
  )
  on conflict (idempotency_key) do nothing
  returning id into v_journal_id;

  if v_journal_id is null then
    select id,request_hash into v_journal_id,v_existing_hash
    from public.finance_journals where idempotency_key=p_idempotency_key;
    if v_existing_hash is distinct from v_hash then
      raise exception 'idempotency_key_payload_mismatch';
    end if;
    return v_journal_id;
  end if;

  for v_line in select value from jsonb_array_elements(p_lines)
  loop
    v_line_number := v_line_number + 1;
    insert into public.finance_journal_lines(
      journal_id,line_number,account_code,party_user_id,debit,credit,currency,line_memo
    ) values (
      v_journal_id,v_line_number,btrim(v_line->>'account_code'),
      nullif(v_line->>'party_user_id','')::uuid,
      coalesce((v_line->>'debit')::numeric,0),
      coalesce((v_line->>'credit')::numeric,0),
      'INR',nullif(v_line->>'line_memo','')
    );
  end loop;
  return v_journal_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_record_delivery_atomic(p_actor_user_id uuid, p_campaign_id uuid, p_creator_user_id uuid, p_content_post_id uuid, p_delivery_date date, p_live_started_at timestamp with time zone, p_live_ended_at timestamp with time zone, p_active_minutes integer, p_billable_days numeric, p_impressions bigint, p_clicks bigint, p_views bigint, p_proof_object_path text, p_external_reference text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid; v_is_owner boolean;
begin
  select exists(select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id)
  into v_is_owner;
  if p_actor_user_id is null or (p_actor_user_id <> p_creator_user_id and not v_is_owner) then
    raise exception 'not_authorized_for_delivery' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.finance_campaign_creators cc
    where cc.campaign_id=p_campaign_id and cc.creator_user_id=p_creator_user_id
  ) then
    raise exception 'creator_not_assigned_to_campaign';
  end if;
  if p_proof_object_path is not null and p_proof_object_path not like p_creator_user_id::text || '/campaign-proof/%' then
    raise exception 'proof_path_must_be_in_creator_folder';
  end if;
  insert into public.finance_ad_deliveries(
    campaign_id,creator_user_id,content_post_id,delivery_date,live_started_at,live_ended_at,
    active_minutes,billable_days,impressions,clicks,views,proof_object_path,external_reference,recorded_by
  ) values (
    p_campaign_id,p_creator_user_id,p_content_post_id,p_delivery_date,p_live_started_at,p_live_ended_at,
    coalesce(p_active_minutes,0),coalesce(p_billable_days,0),coalesce(p_impressions,0),
    coalesce(p_clicks,0),coalesce(p_views,0),p_proof_object_path,p_external_reference,p_actor_user_id
  ) returning id into v_id;
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_record_platform_expense_atomic(p_actor_user_id uuid, p_vendor_name text, p_expense_category text, p_description text, p_amount numeric, p_tax_amount numeric, p_vendor_invoice_number text, p_receipt_object_path text, p_incurred_at timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then raise exception 'platform_owner_only' using errcode='42501'; end if;
  if p_amount <= 0 or p_tax_amount < 0 then raise exception 'invalid_platform_expense_amount'; end if;
  if p_receipt_object_path is not null and p_receipt_object_path not like p_actor_user_id::text || '/invoice/%' then
    raise exception 'receipt_path_must_be_in_owner_invoice_folder';
  end if;
  insert into public.finance_platform_expenses(
    vendor_name,expense_category,description,amount,tax_amount,currency,
    vendor_invoice_number,receipt_object_path,incurred_at,recorded_by
  ) values (
    btrim(p_vendor_name),btrim(p_expense_category),btrim(p_description),p_amount,p_tax_amount,'INR',
    p_vendor_invoice_number,p_receipt_object_path,p_incurred_at,p_actor_user_id
  ) returning id into v_id;
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_record_tax_entry_atomic(p_actor_user_id uuid, p_source_type text, p_source_id text, p_tax_type text, p_direction text, p_taxable_amount numeric, p_tax_rate numeric, p_tax_amount numeric, p_tax_period date, p_journal_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then raise exception 'platform_owner_only' using errcode='42501'; end if;
  if p_direction not in ('payable','input_credit','withheld','refund') then raise exception 'invalid_tax_direction'; end if;
  if p_taxable_amount < 0 or p_tax_rate < 0 or p_tax_rate > 100 or p_tax_amount < 0 then
    raise exception 'invalid_tax_amount_or_rate';
  end if;
  insert into public.finance_tax_entries(
    source_type,source_id,tax_type,direction,taxable_amount,tax_rate,tax_amount,
    tax_period,currency,journal_id,recorded_by
  ) values (
    btrim(p_source_type),btrim(p_source_id),btrim(p_tax_type),p_direction,
    p_taxable_amount,p_tax_rate,p_tax_amount,p_tax_period,'INR',p_journal_id,p_actor_user_id
  ) returning id into v_id;
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_review_expense_atomic(p_actor_user_id uuid, p_expense_id uuid, p_status text, p_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_event_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then
    raise exception 'platform_owner_only' using errcode = '42501';
  end if;
  if p_status not in ('under_review','approved','rejected') then
    raise exception 'invalid_expense_review_status_no_payout_status';
  end if;
  if not exists(select 1 from public.finance_creator_expenses e where e.id=p_expense_id) then
    raise exception 'expense_not_found';
  end if;
  insert into public.finance_creator_expense_status_events(expense_id,status,reason,changed_by)
  values (p_expense_id,p_status,p_reason,p_actor_user_id) returning id into v_event_id;
  return v_event_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_set_campaign_status_atomic(p_actor_user_id uuid, p_campaign_id uuid, p_status text, p_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_event_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then
    raise exception 'platform_owner_only' using errcode = '42501';
  end if;
  if p_status not in ('approved','rejected','scheduled','live','paused','completed','cancelled') then
    raise exception 'invalid_campaign_status';
  end if;
  if not exists(select 1 from public.finance_campaigns c where c.id=p_campaign_id) then
    raise exception 'campaign_not_found';
  end if;
  insert into public.finance_campaign_status_events(campaign_id,status,reason,changed_by)
  values (p_campaign_id,p_status,p_reason,p_actor_user_id) returning id into v_event_id;
  return v_event_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_set_invoice_status_atomic(p_actor_user_id uuid, p_invoice_id uuid, p_status text, p_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.platform_owner_registry o where o.owner_id=p_actor_user_id
  ) then raise exception 'platform_owner_only' using errcode='42501'; end if;
  if p_status not in ('issued','sent','overdue','voided','credited') then
    raise exception 'invoice_paid_status_requires_verified_payment_provider';
  end if;
  if not exists(select 1 from public.finance_invoices i where i.id=p_invoice_id) then
    raise exception 'invoice_not_found';
  end if;
  insert into public.finance_invoice_events(invoice_id,status,reason,changed_by)
  values (p_invoice_id,p_status,p_reason,p_actor_user_id) returning id into v_id;
  return v_id;
end;
$function$


CREATE OR REPLACE FUNCTION public.finance_submit_expense_atomic(p_actor_user_id uuid, p_campaign_id uuid, p_expense_category text, p_description text, p_amount numeric, p_receipt_object_path text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from public.finance_campaign_creators cc
    where cc.campaign_id=p_campaign_id and cc.creator_user_id=p_actor_user_id
  ) then
    raise exception 'creator_not_assigned_to_campaign' using errcode = '42501';
  end if;
  if p_receipt_object_path is not null and p_receipt_object_path not like p_actor_user_id::text || '/creator-receipt/%' then
    raise exception 'receipt_path_must_be_in_creator_folder';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'expense_amount_must_be_positive';
  end if;
  insert into public.finance_creator_expenses(
    creator_user_id,campaign_id,expense_category,description,amount,currency,receipt_object_path,submitted_by
  ) values (
    p_actor_user_id,p_campaign_id,btrim(p_expense_category),btrim(p_description),p_amount,'INR',
    p_receipt_object_path,p_actor_user_id
  ) returning id into v_id;
  insert into public.finance_creator_expense_status_events(expense_id,status,reason,changed_by)
  values (v_id,'submitted','Creator expense submitted',p_actor_user_id);
  return v_id;
end;
$function$



REVOKE ALL ON FUNCTION public.finance_create_campaign_atomic(uuid,uuid,text,text,text,numeric,numeric,timestamptz,timestamptz,text,uuid,text,text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_assign_creator_atomic(uuid,uuid,uuid,numeric,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_record_delivery_atomic(uuid,uuid,uuid,uuid,date,timestamptz,timestamptz,integer,numeric,bigint,bigint,bigint,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_submit_expense_atomic(uuid,uuid,text,text,numeric,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_review_expense_atomic(uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_set_campaign_status_atomic(uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_post_journal_atomic(uuid,text,text,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_create_invoice_draft_atomic(uuid,uuid,uuid,text,numeric,numeric,numeric,jsonb,jsonb,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_set_invoice_status_atomic(uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_record_platform_expense_atomic(uuid,text,text,text,numeric,numeric,text,text,timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_record_tax_entry_atomic(uuid,text,text,text,text,numeric,numeric,numeric,date,uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finance_create_reconciliation_batch_atomic(uuid,text,text,date,numeric,numeric,numeric,numeric,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finance_create_campaign_atomic(uuid,uuid,text,text,text,numeric,numeric,timestamptz,timestamptz,text,uuid,text,text,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_assign_creator_atomic(uuid,uuid,uuid,numeric,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_record_delivery_atomic(uuid,uuid,uuid,uuid,date,timestamptz,timestamptz,integer,numeric,bigint,bigint,bigint,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_submit_expense_atomic(uuid,uuid,text,text,numeric,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_review_expense_atomic(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_set_campaign_status_atomic(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_post_journal_atomic(uuid,text,text,text,text,text,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_create_invoice_draft_atomic(uuid,uuid,uuid,text,numeric,numeric,numeric,jsonb,jsonb,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_set_invoice_status_atomic(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_record_platform_expense_atomic(uuid,text,text,text,numeric,numeric,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_record_tax_entry_atomic(uuid,text,text,text,text,numeric,numeric,numeric,date,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.finance_create_reconciliation_batch_atomic(uuid,text,text,date,numeric,numeric,numeric,numeric,text,text,jsonb) TO service_role;
