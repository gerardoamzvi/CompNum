create table public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('practice', 'exam', 'unseen', 'errors', 'review')),
  snapshots jsonb not null check (jsonb_typeof(snapshots) = 'array'),
  answers jsonb not null default '{}' check (jsonb_typeof(answers) = 'object'),
  finished boolean not null default false,
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

create index quiz_sessions_user_updated on public.quiz_sessions (user_id, updated_at desc);
alter table public.quiz_sessions enable row level security;
revoke all on public.quiz_sessions from public, anon, authenticated;
grant select, insert, update on public.quiz_sessions to service_role;
