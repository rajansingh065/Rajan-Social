create schema if not exists private;

create or replace function private.can_send_message_to_conversation(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, private
as $$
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
      from public.conversation_members recipient_member
      join public.profiles recipient on recipient.id = recipient_member.user_id
      where recipient_member.conversation_id = target_conversation
        and recipient_member.user_id <> (select auth.uid())
        and (
          coalesce(recipient.allow_messages_from, 'everyone') = 'nobody'
          or (
            recipient.allow_messages_from = 'followers'
            and not exists (
              select 1
              from public.follows follow_edge
              where follow_edge.follower_id = (select auth.uid())
                and follow_edge.following_id = recipient.id
            )
          )
        )
    );
$$;

revoke all on function private.can_send_message_to_conversation(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.can_send_message_to_conversation(uuid) to authenticated;

drop policy if exists "members send messages" on public.messages;
create policy "members send messages"
on public.messages
for insert
to authenticated
with check (
  (select auth.uid()) = sender_id
  and private.is_conversation_member(conversation_id)
  and private.can_send_message_to_conversation(conversation_id)
);
