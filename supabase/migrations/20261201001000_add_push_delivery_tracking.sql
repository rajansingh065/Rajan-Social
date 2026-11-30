alter table public.notifications
  add column if not exists push_sent_at timestamptz;
