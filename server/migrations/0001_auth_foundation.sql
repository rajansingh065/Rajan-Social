-- Rajan Social auth foundation.
-- Review and apply only to a NEW, isolated Rajan Social PostgreSQL database.
-- Never run this migration against the shared Supabase/JARVIS project.

begin;

create table if not exists auth_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_normalized text generated always as (lower(btrim(email))) stored,
  email_verified_at timestamptz,
  status text not null default 'active'
    check (status in ('active', 'suspended', 'deletion_pending', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint auth_users_email_nonempty check (length(email_normalized) between 3 and 254),
  constraint auth_users_email_unique unique (email_normalized)
);

create table if not exists auth_login_challenges (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null,
  code_digest bytea not null,
  attempts smallint not null default 0 check (attempts between 0 and 8),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  request_ip_hash bytea,
  constraint auth_login_challenge_digest_size check (octet_length(code_digest) = 32)
);

create index if not exists auth_login_challenges_email_created_idx
  on auth_login_challenges (email_normalized, created_at desc);
create index if not exists auth_login_challenges_expiry_idx
  on auth_login_challenges (expires_at);

create table if not exists auth_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth_users(id) on delete cascade,
  refresh_token_digest bytea not null unique,
  token_family_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  replaced_by_session_id uuid references auth_sessions(id),
  constraint auth_session_digest_size check (octet_length(refresh_token_digest) = 32)
);

create index if not exists auth_sessions_user_active_idx
  on auth_sessions (user_id, expires_at desc) where revoked_at is null;
create index if not exists auth_sessions_family_idx
  on auth_sessions (token_family_id);

-- No anonymous/public table access. The application connects through a
-- dedicated least-privilege database role created during deployment.
revoke all on table auth_users, auth_login_challenges, auth_sessions from public;

commit;
