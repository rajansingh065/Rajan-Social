-- Harden finance trigger SECURITY DEFINER functions by removing public from search_path.
-- All application relations in these functions are explicitly schema-qualified.
ALTER FUNCTION public.finance_assert_journal_balanced() SET search_path = '';
ALTER FUNCTION public.finance_block_mutation() SET search_path = '';
ALTER FUNCTION public.finance_capture_insert_audit() SET search_path = '';
