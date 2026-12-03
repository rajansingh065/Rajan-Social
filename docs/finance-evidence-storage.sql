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
