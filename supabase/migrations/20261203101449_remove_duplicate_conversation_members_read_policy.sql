-- Remove a duplicate SELECT policy with identical role, command, and predicate.
-- The retained "members can read membership" policy has the same predicate.
DROP POLICY IF EXISTS "members read membership" ON public.conversation_members;
