-- Run in Supabase SQL editor

alter table public.users
  add column if not exists is_claimed  boolean   default false,
  add column if not exists claimed_at  timestamptz,
  add column if not exists website     text;

-- Index for fast claimed lookup
create index if not exists idx_users_claimed on public.users(is_claimed);
