-- Run once in Supabase → SQL Editor. Stores one row per AI request for daily limits.
create table if not exists public.ai_usage (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  device_id text not null,
  action text not null
);
create index if not exists ai_usage_created_idx on public.ai_usage (created_at);
create index if not exists ai_usage_device_idx on public.ai_usage (device_id, created_at);
-- Lock it down: only the Edge Function (service role) can read or write.
alter table public.ai_usage enable row level security;
