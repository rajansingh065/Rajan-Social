-- Prime plans and server-owned entitlements. Payment activation must come only from a verified provider webhook.
create table if not exists public.prime_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null check (plan_code in ('prime_unlimited_49_72h', 'prime_block_99_72h')),
  amount_paise integer not null check (
    (plan_code = 'prime_unlimited_49_72h' and amount_paise = 4900) or
    (plan_code = 'prime_block_99_72h' and amount_paise = 9900)
  ),
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'pending' check (status in ('pending','active','expired','failed','refunded')),
  payment_provider text,
  provider_order_id text,
  provider_payment_id text,
  created_at timestamptz not null default now(),
  constraint prime_entitlements_valid_window check (
    (status <> 'active') or (starts_at is not null and ends_at is not null and ends_at > starts_at)
  )
);
create index if not exists prime_entitlements_user_active_idx
  on public.prime_entitlements(user_id, ends_at desc) where status = 'active';
create unique index if not exists prime_entitlements_provider_payment_uidx
  on public.prime_entitlements(provider_payment_id) where provider_payment_id is not null;
alter table public.prime_entitlements enable row level security;
drop policy if exists "users read own prime entitlements" on public.prime_entitlements;
create policy "users read own prime entitlements"
  on public.prime_entitlements for select to authenticated
  using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.prime_entitlements from anon, authenticated;
grant select on public.prime_entitlements to authenticated;

-- A block always wins over Prime. A paid plan must never bypass a user's block.
create or replace function private.can_send_message_to_conversation(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.conversation_members sender_member
      where sender_member.conversation_id = target_conversation
        and sender_member.user_id = (select auth.uid())
    )
    and not exists (
      select 1
      from public.conversation_members other_member
      join public.profiles recipient on recipient.id = other_member.user_id
      where other_member.conversation_id = target_conversation
        and other_member.user_id <> (select auth.uid())
        and (
          private.is_blocked_with(other_member.user_id)
          or coalesce(recipient.allow_messages_from, 'everyone') = 'none'
          or (
            recipient.allow_messages_from = 'following'
            and not exists (
              select 1
              from public.follows follow_edge
              where follow_edge.follower_id = (select auth.uid())
                and follow_edge.following_id = recipient.id
            )
          )
        )
    );
$function$;
revoke all on function private.can_send_message_to_conversation(uuid) from public, anon;
grant execute on function private.can_send_message_to_conversation(uuid) to authenticated;
