alter table public.lista_mercado
  add column if not exists marmitas_planejadas jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'lista_mercado_marmitas_planejadas_object'
      and conrelid = 'public.lista_mercado'::regclass
  ) then
    alter table public.lista_mercado
      add constraint lista_mercado_marmitas_planejadas_object
      check (jsonb_typeof(marmitas_planejadas) = 'object');
  end if;
end $$;
