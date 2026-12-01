-- The screenshot notification function is invoked only by the messages trigger.
-- Prevent direct RPC execution by public API roles.
revoke all on function public.notify_chat_screenshot() from public, anon, authenticated;
