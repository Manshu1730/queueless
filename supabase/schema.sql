-- Optional Supabase adapter schema for the interactive QueueLess prototype.
-- Review authorization and RLS policies before production use. No public write policy is enabled here.
create table if not exists public.queue_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.queue_state enable row level security;

-- Add policies that match your authenticated tenant/admin model before enabling the adapter.
-- The client falls back to local demo storage when Supabase access is unavailable.
