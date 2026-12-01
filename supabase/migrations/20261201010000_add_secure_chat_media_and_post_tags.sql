-- Secure foundations for chat media and post tagging.
-- Existing messages remain text messages by default.
alter table public.messages
  add column if not exists media_type text not null default 'text';

alter table public.messages
  drop constraint if exists messages_media_type_check;

alter table public.messages
  add constraint messages_media_type_check
  check (media_type in ('text', 'image', 'video'));

create table if not exists public.post_tags (
  post_id uuid not null references public.posts(id) on delete cascade,
  tagged_user_id uuid not null references public.profiles(id) on delete cascade,
  tagged_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, tagged_user_id),
  constraint post_tags_not_self_duplicate check (tagged_user_id <> tagged_by)
);

alter table public.post_tags enable row level security;

drop policy if exists "Visible post tags are readable" on public.post_tags;
create policy "Visible post tags are readable"
on public.post_tags for select to authenticated
using (
  exists (
    select 1 from public.posts p
    where p.id = post_tags.post_id
  )
);

drop policy if exists "Post owners can tag eligible users" on public.post_tags;
create policy "Post owners can tag eligible users"
on public.post_tags for insert to authenticated
with check (
  tagged_by = (select auth.uid())
  and exists (
    select 1 from public.posts p
    where p.id = post_tags.post_id
      and p.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.profiles target
    where target.id = post_tags.tagged_user_id
      and target.allow_tags = true
  )
  and not exists (
    select 1 from public.blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = post_tags.tagged_user_id)
       or (b.blocker_id = post_tags.tagged_user_id and b.blocked_id = (select auth.uid()))
  )
);

drop policy if exists "Post owners or tagged users can remove tags" on public.post_tags;
create policy "Post owners or tagged users can remove tags"
on public.post_tags for delete to authenticated
using (
  tagged_user_id = (select auth.uid())
  or tagged_by = (select auth.uid())
);

grant select, insert, delete on public.post_tags to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-media',
  'chat-media',
  false,
  52428800,
  array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Chat members upload their own attachments" on storage.objects;
create policy "Chat members upload their own attachments"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'chat-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.conversation_members cm
    where cm.user_id = (select auth.uid())
      and cm.conversation_id::text = (storage.foldername(name))[2]
  )
);

drop policy if exists "Chat members read conversation attachments" on storage.objects;
create policy "Chat members read conversation attachments"
on storage.objects for select to authenticated
using (
  bucket_id = 'chat-media'
  and exists (
    select 1
    from public.messages m
    join public.conversation_members cm
      on cm.conversation_id = m.conversation_id
    where m.media_url = objects.name
      and cm.user_id = (select auth.uid())
  )
);

drop policy if exists "Senders delete their own chat attachments" on storage.objects;
create policy "Senders delete their own chat attachments"
on storage.objects for delete to authenticated
using (
  bucket_id = 'chat-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- Moderation access is controlled only by trusted app_metadata claims.
-- Never derive admin privileges from user-editable user_metadata.
alter table public.reports
  drop constraint if exists reports_status_check;
alter table public.reports
  add constraint reports_status_check
  check (status in ('open', 'reviewing', 'resolved', 'rejected'));

create index if not exists reports_status_created_at_idx
  on public.reports (status, created_at desc);

drop policy if exists "Admins review reports" on public.reports;
create policy "Admins review reports"
on public.reports for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins update report status" on public.reports;
create policy "Admins update report status"
on public.reports for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
