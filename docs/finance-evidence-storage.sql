-- Applied to the connected Rajan Social Supabase project on 2026-12-03.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

ALTER FUNCTION public.finance_is_owner() SET SCHEMA private;
ALTER FUNCTION public.finance_can_view_campaign(uuid) SET SCHEMA private;
ALTER FUNCTION public.finance_can_view_journal(uuid) SET SCHEMA private;

REVOKE ALL ON FUNCTION private.finance_is_owner() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.finance_can_view_campaign(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.finance_can_view_journal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.finance_is_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION private.finance_can_view_campaign(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.finance_can_view_journal(uuid) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('finance-evidence','finance-evidence',false,20971520,
  ARRAY['application/pdf','image/jpeg','image/png','image/webp','text/csv'])
ON CONFLICT (id) DO UPDATE SET
  public=false,file_size_limit=20971520,allowed_mime_types=EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "finance evidence upload own immutable" ON storage.objects;
CREATE POLICY "finance evidence upload own immutable"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id='finance-evidence'
  AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
  AND (storage.foldername(name))[2] IN ('campaign-proof','creator-receipt','invoice','reconciliation')
);

DROP POLICY IF EXISTS "finance evidence read own" ON storage.objects;
CREATE POLICY "finance evidence read own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id='finance-evidence'
  AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
);

-- Additional hardening applied after the initial storage setup.
ALTER FUNCTION public.is_registered_platform_owner() SET SCHEMA private;
CREATE OR REPLACE FUNCTION private.finance_is_owner()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT coalesce(private.is_registered_platform_owner(),false) $$;
REVOKE ALL ON FUNCTION private.is_registered_platform_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_registered_platform_owner() TO authenticated;
REVOKE ALL ON FUNCTION public.request_creator_payout(bigint) FROM PUBLIC, anon, authenticated;
ALTER TABLE private.finance_audit_chain_head DISABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.finance_audit_chain_head FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE public.platform_owner_registry DISABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.platform_owner_registry FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.platform_owner_registry TO service_role;
