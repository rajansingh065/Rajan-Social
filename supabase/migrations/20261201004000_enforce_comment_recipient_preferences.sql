-- Enforce the profile owner's comment preference at the database boundary.
-- 'following' means the commenter follows the post owner; blocks always deny comments.
drop policy if exists "users comment as themselves" on public.comments;

create policy "users comment as themselves"
on public.comments
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.posts p
    join public.profiles owner_profile on owner_profile.id = p.user_id
    where p.id = comments.post_id
      and (
        owner_profile.id = (select auth.uid())
        or owner_profile.allow_comments_from = 'everyone'
        or (
          owner_profile.allow_comments_from = 'following'
          and exists (
            select 1
            from public.follows f
            where f.follower_id = (select auth.uid())
              and f.following_id = owner_profile.id
          )
        )
      )
      and not exists (
        select 1
        from public.blocks b
        where (b.blocker_id = (select auth.uid()) and b.blocked_id = owner_profile.id)
           or (b.blocker_id = owner_profile.id and b.blocked_id = (select auth.uid()))
      )
  )
);
