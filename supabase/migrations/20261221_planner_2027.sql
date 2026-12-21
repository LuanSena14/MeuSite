-- Planner 2027 state stored in the existing Supabase project.
create table if not exists public.planner_2027 (
  id smallint primary key check (id = 1),
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.planner_2027 enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'planner_2027'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.planner_2027
      for all to anon, authenticated using (true) with check (true);
  end if;
end
$$;
