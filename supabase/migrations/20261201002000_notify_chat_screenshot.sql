-- Create a notification only for explicit screenshot-alert chat events.
-- The message itself remains in the conversation history for both members.
create or replace function public.notify_chat_screenshot()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  recipient_id uuid;
begin
  if new.body <> '📸 इस चैट का स्क्रीनशॉट लिया गया।' then
    return new;
  end if;

  select cm.user_id
    into recipient_id
    from public.conversation_members cm
   where cm.conversation_id = new.conversation_id
     and cm.user_id <> new.sender_id
   order by cm.joined_at asc
   limit 1;

  if recipient_id is not null then
    insert into public.notifications (user_id, actor_id, kind, entity_id, body)
    values (
      recipient_id,
      new.sender_id,
      'message',
      new.id,
      '📸 आपकी चैट का स्क्रीनशॉट लिया गया।'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists messages_screenshot_notification on public.messages;
create trigger messages_screenshot_notification
after insert on public.messages
for each row
execute function public.notify_chat_screenshot();
