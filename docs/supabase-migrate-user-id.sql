-- Run once in the Supabase SQL Editor on a project that already ran the original schema.
-- Adds owner scoping: existing rows are assigned to the oldest auth user.
-- If the project has more than one account, replace the subquery with your auth.users id.

alter table public.feeding_records
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

update public.feeding_records
  set user_id = (select id from auth.users order by created_at limit 1)
  where user_id is null;

alter table public.feeding_records
  alter column user_id set not null,
  alter column user_id set default auth.uid();

create index if not exists feeding_records_user_id_idx on public.feeding_records (user_id);

drop policy if exists "Authenticated users can read feeding records" on public.feeding_records;
drop policy if exists "Authenticated users can insert feeding records" on public.feeding_records;
drop policy if exists "Authenticated users can update feeding records" on public.feeding_records;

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
