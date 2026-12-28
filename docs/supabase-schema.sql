-- Run once in the Supabase SQL Editor for a new project.
-- Table holds one row per feeding record; `record` is the FeedingRecord JSON.
-- Each row belongs to the signed-in user; RLS restricts all access to the owner.
-- Already ran the original schema? Run docs/supabase-migrate-user-id.sql instead.

create table if not exists public.feeding_records (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  record jsonb,
  updated_at timestamptz not null,
  deleted boolean not null default false
);

create index if not exists feeding_records_user_id_idx on public.feeding_records (user_id);

alter table public.feeding_records enable row level security;

-- Data API access for signed-in users only (RLS policies below restrict rows to the owner).
grant select, insert, update, delete on public.feeding_records to authenticated;

create policy "Users can read own feeding records"
  on public.feeding_records for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own feeding records"
  on public.feeding_records for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own feeding records"
  on public.feeding_records for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own feeding records"
  on public.feeding_records for delete
  to authenticated
  using (auth.uid() = user_id);

-- Realtime so other devices tab sync immediately (ignore error if already added).
alter publication supabase_realtime add table public.feeding_records;
