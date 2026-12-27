-- Run in Supabase SQL editor. Lets the feed read one page in order without sorting every user.
create index if not exists idx_users_momentum on public.users (momentum_score desc, id);
create index if not exists idx_users_recent on public.users (last_commit_at desc nulls last, id);
create index if not exists idx_users_shipped on public.users (total_projects desc, id);
create index if not exists idx_projects_user on public.projects (user_id);
