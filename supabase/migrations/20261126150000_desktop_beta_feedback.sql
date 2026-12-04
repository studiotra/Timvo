-- Feedback from the public desktop beta. Writes go through the service role.

create table if not exists public.desktop_beta_feedback (
  id uuid primary key default gen_random_uuid(),
  email text,
  message text not null check (char_length(message) between 1 and 2000),
  platform text check (platform is null or platform in ('macos', 'windows', 'web')),
  created_at timestamptz not null default now()
);

alter table public.desktop_beta_feedback enable row level security;

revoke all on public.desktop_beta_feedback from anon, authenticated;
grant all on public.desktop_beta_feedback to service_role;
