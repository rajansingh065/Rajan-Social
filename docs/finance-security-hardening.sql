-- Security hardening source snapshot; apply only after the base finance schema exists.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

ALTER FUNCTION public.finance_is_owner() SET SCHEMA private;
ALTER FUNCTION public.is_registered_platform_owner() SET SCHEMA private;
ALTER TABLE public.finance_audit_chain_head SET SCHEMA private;

CREATE OR REPLACE FUNCTION private.finance_is_owner()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(private.is_registered_platform_owner(), false)
$function$


CREATE OR REPLACE FUNCTION private.is_registered_platform_owner()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.platform_owner_registry por
    where por.owner_id = auth.uid()
  );
$function$


CREATE OR REPLACE FUNCTION public.finance_hash_audit_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  prior_hash text;
  payload text;
begin
  select last_hash into prior_hash
  from private.finance_audit_chain_head
  where singleton = true
  for update;

  new.previous_hash := coalesce(prior_hash, repeat('0',64));
  payload := new.previous_hash || '|' || new.event_type || '|' ||
             new.source_table || '|' || new.source_id || '|' ||
             coalesce(new.actor_id::text,'') || '|' ||
             new.event_data::text || '|' || new.occurred_at::text;
  new.event_hash := encode(extensions.digest(convert_to(payload,'UTF8'),'sha256'),'hex');

  update private.finance_audit_chain_head
  set last_hash = new.event_hash
  where singleton = true;

  return new;
end;
$function$


CREATE OR REPLACE FUNCTION public.get_creator_wallet_summary()
 RETURNS TABLE(total_approved_paise bigint, pending_paise bigint, available_paise bigint, requested_paise bigint, paid_paise bigint)
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  with earned as (
    select
      coalesce(sum(amount_paise) filter (where status in ('approved','paid')),0)::bigint as total_approved,
      coalesce(sum(amount_paise) filter (where status = 'pending'),0)::bigint as pending
    from public.creator_earnings where user_id = (select auth.uid())
  ), payouts as (
    select
      coalesce(sum(amount_paise) filter (where status in ('pending','processing')),0)::bigint as requested,
      coalesce(sum(amount_paise) filter (where status = 'paid'),0)::bigint as paid
    from public.creator_payout_requests where user_id = (select auth.uid())
  )
  select earned.total_approved, earned.pending,
    greatest(earned.total_approved - payouts.requested - payouts.paid,0)::bigint,
    payouts.requested, payouts.paid
  from earned cross join payouts
$function$



GRANT EXECUTE ON FUNCTION private.finance_is_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_registered_platform_owner() TO authenticated;
REVOKE ALL ON FUNCTION public.finance_hash_audit_event() FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE private.finance_audit_chain_head DISABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.finance_audit_chain_head FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.platform_owner_registry DISABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.platform_owner_registry FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.platform_owner_registry TO service_role;

REVOKE ALL ON FUNCTION public.request_creator_payout(bigint) FROM PUBLIC, anon, authenticated;


-- Final actor-parameterized helper definitions. Policies pass (SELECT auth.uid())
-- so auth.uid() is evaluated once per statement rather than once per row.
CREATE OR REPLACE FUNCTION private.finance_is_owner(p_actor_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
  SELECT p_actor_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.platform_owner_registry o WHERE o.owner_id=p_actor_user_id
  )
$$;

CREATE OR REPLACE FUNCTION private.finance_can_view_campaign(p_campaign_id uuid,p_actor_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
  SELECT private.finance_is_owner(p_actor_user_id)
    OR EXISTS (
      SELECT 1 FROM public.finance_campaigns c
      JOIN public.finance_advertisers a ON a.id=c.advertiser_id
      WHERE c.id=p_campaign_id AND a.owner_user_id=p_actor_user_id
    )
    OR EXISTS (
      SELECT 1 FROM public.finance_campaign_creators cc
      WHERE cc.campaign_id=p_campaign_id AND cc.creator_user_id=p_actor_user_id
    )
$$;

CREATE OR REPLACE FUNCTION private.finance_can_view_journal(p_journal_id uuid,p_actor_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
  SELECT private.finance_is_owner(p_actor_user_id)
    OR EXISTS (
      SELECT 1 FROM public.finance_journal_lines l
      WHERE l.journal_id=p_journal_id AND l.party_user_id=p_actor_user_id
    )
$$;

REVOKE ALL ON FUNCTION private.finance_is_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.finance_can_view_campaign(uuid,uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.finance_can_view_journal(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.finance_is_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.finance_can_view_campaign(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.finance_can_view_journal(uuid,uuid) TO authenticated;
DROP FUNCTION IF EXISTS private.finance_is_owner();
DROP FUNCTION IF EXISTS private.finance_can_view_campaign(uuid);
DROP FUNCTION IF EXISTS private.finance_can_view_journal(uuid);
