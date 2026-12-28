-- Run once in the Supabase SQL Editor for a new project.
-- Table holds one row per feeding record; `record` is the FeedingRecord JSON.

create table if not exists public.feeding_records (
  id text primary key,
  record jsonb,
  updated_at timestamptz not null,
  deleted boolean not null default false
);

alter table public.feeding_records enable row level security;

-- Data API access for signed-in users only (RLS policies below restrict rows).
grant select, insert, update, delete on public.feeding_records to authenticated;

create policy "Authenticated users can read feeding records"
  on public.feeding_records for select
  to authenticated
  using (true);

create policy "Authenticated users can insert feeding records"
  on public.feeding_records for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update feeding records"
  on public.feeding_records for update
  to authenticated
  using (true)
  with check (true);

-- Realtime so other devices tab sync immediately (ignore error if already added).
alter publication supabase_realtime add table public.feeding_records;
