create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  bio text,
  avatar_url text,
  created_at timestamptz default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  content text,
  image_url text,
  created_at timestamptz default now()
);

create table public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  unique(post_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;

create policy "Profiles are viewable"
on public.profiles for select using (true);

create policy "Users can edit own profile"
on public.profiles for update
using (auth.uid() = id);

create policy "Posts are viewable"
on public.posts for select using (true);

create policy "Users can create posts"
on public.posts for insert
with check (auth.uid() = user_id);

create policy "Users can like posts"
on public.likes for insert
with check (auth.uid() = user_id);
