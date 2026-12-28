begin;

alter table public.produto_mercado
  add column if not exists estoque_conferido boolean not null default false,
  add column if not exists fator_preparo numeric(12,4) not null default 1,
  add column if not exists unidade_compra text not null default 'un',
  add column if not exists quantidade_embalagem numeric(12,3) not null default 1,
  add column if not exists compra_fracionada boolean not null default false,
  add column if not exists tipo_estoque text not null default 'reserva',
  add column if not exists reserva_embalagens numeric(12,3) not null default 1,
  add column if not exists marca_preferida text,
  add column if not exists frequencia_reposicao_dias integer,
  add column if not exists repor_solicitado boolean not null default false,
  add column if not exists preco_ultima_compra numeric(12,2);

alter table public.lista_mercado
  add column if not exists dias_planejados integer not null default 7,
  add column if not exists marmitas_eu integer not null default 0,
  add column if not exists marmitas_leticia integer not null default 0,
  add column if not exists status text not null default 'planejada';

alter table public.preparo_mercado
  add column if not exists pessoa text not null default 'compartilhado',
  add column if not exists tipo_refeicao text not null default 'Almoço',
  add column if not exists dias_semana smallint[] not null default array[1,2,3,4,5]::smallint[],
  add column if not exists modo_preparo text;

alter table public.ingrediente_preparo_mercado
  add column if not exists por_marmita boolean not null default false;

alter table public.item_lista_mercado
  add column if not exists necessidade_base numeric(12,3),
  add column if not exists estoque_snapshot numeric(12,3),
  add column if not exists quantidade_embalagem_snapshot numeric(12,3),
  add column if not exists unidade_base_snapshot text,
  add column if not exists categoria_snapshot text,
  add column if not exists automatico boolean not null default false,
  add column if not exists quantidade_comprada numeric(12,3),
  add column if not exists preco_real_unitario numeric(12,2);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'produto_mercado_tipo_estoque_check'
      and conrelid = 'public.produto_mercado'::regclass
  ) then
    alter table public.produto_mercado
      add constraint produto_mercado_tipo_estoque_check
      check (tipo_estoque in ('calculavel','reserva','duravel'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'lista_mercado_status_check'
      and conrelid = 'public.lista_mercado'::regclass
  ) then
    alter table public.lista_mercado
      add constraint lista_mercado_status_check
      check (status in ('planejada','concluida'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'preparo_mercado_pessoa_check'
      and conrelid = 'public.preparo_mercado'::regclass
  ) then
    alter table public.preparo_mercado
      add constraint preparo_mercado_pessoa_check
      check (pessoa in ('eu','leticia','compartilhado'));
  end if;
end $$;

update public.produto_mercado product
set tipo_estoque = case
      when product.grupo_mercado = 'cardapio'
        or product.consumo_diario > 0
        or product.consumo_leticia > 0
        or exists (
          select 1 from public.ingrediente_preparo_mercado ingredient
          where ingredient.produto_id = product.id
        ) then 'calculavel'
      when product.estoque_minimo > 0 then 'reserva'
      else 'duravel'
    end,
    reserva_embalagens = case
      when product.quantidade_embalagem > 0
        then ceil(product.estoque_minimo / product.quantidade_embalagem)
      else 0
    end;

update public.lista_mercado
set status = 'concluida'
where gasto_final is not null and status = 'planejada';

create table if not exists public.historico_preco_mercado (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid references public.produto_mercado(id) on delete set null,
  lista_id uuid references public.lista_mercado(id) on delete set null,
  item_id uuid unique references public.item_lista_mercado(id) on delete set null,
  produto_nome text not null,
  comprado_em date not null,
  preco_unitario numeric(12,2) not null check (preco_unitario >= 0),
  quantidade_comprada numeric(12,3) not null default 1 check (quantidade_comprada > 0),
  unidade_compra text not null default 'un',
  unidade_base text not null default 'un',
  quantidade_embalagem numeric(12,3) not null default 1 check (quantidade_embalagem > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.item_cardapio_mercado (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.lista_mercado(id) on delete cascade,
  dia_semana smallint not null default 0 check (dia_semana between 0 and 7),
  tipo_refeicao text not null check (tipo_refeicao in ('Café da manhã','Almoço','Lanche','Jantar','Higiene','Limpeza','Utensílios')),
  pessoa text not null check (pessoa in ('eu','leticia','casa')),
  produto_id uuid not null references public.produto_mercado(id) on delete restrict,
  produto_nome text not null,
  unidade_base text not null,
  quantidade numeric(12,3) not null check (quantidade >= 0),
  tipo_peso text not null default 'cru' check (tipo_peso in ('cru','cozido')),
  modo_preparo text,
  created_at timestamptz not null default now(),
  unique (lista_id, dia_semana, tipo_refeicao, pessoa, produto_id)
);

alter table public.item_cardapio_mercado
  drop constraint if exists item_cardapio_mercado_dia_semana_check;
alter table public.item_cardapio_mercado
  add constraint item_cardapio_mercado_dia_semana_check
  check (dia_semana between 0 and 7);

insert into public.item_cardapio_mercado (
  lista_id, dia_semana, tipo_refeicao, pessoa, produto_id,
  produto_nome, unidade_base, quantidade, tipo_peso, modo_preparo
)
select
  menu.lista_id, 0, menu.tipo_refeicao, menu.pessoa, menu.produto_id,
  min(menu.produto_nome), min(menu.unidade_base),
  avg(menu.quantidade / case
    when menu.tipo_peso = 'cozido' then greatest(product.fator_preparo, 0.001)
    else 1
  end),
  'cru', string_agg(distinct menu.modo_preparo, '; ' order by menu.modo_preparo)
from public.item_cardapio_mercado menu
join public.produto_mercado product on product.id = menu.produto_id
where menu.dia_semana between 1 and 7
group by menu.lista_id, menu.tipo_refeicao, menu.pessoa, menu.produto_id
on conflict (lista_id, dia_semana, tipo_refeicao, pessoa, produto_id) do nothing;

do $$
begin
  if to_regclass('public.cardapio_mercado') is not null then
    execute $migration$
      insert into public.item_cardapio_mercado (
        lista_id, dia_semana, tipo_refeicao, pessoa, produto_id,
        produto_nome, unidade_base, quantidade, tipo_peso, modo_preparo
      )
      select
        menu.lista_id, 0, menu.tipo_refeicao, menu.pessoa,
        ingredient.produto_id, product.nome, product.unidade,
        avg(ingredient.quantidade / case
          when ingredient.tipo_peso = 'cozido' then greatest(product.fator_preparo, 0.001)
          else 1
        end),
        'cru',
        string_agg(distinct recipe.modo_preparo, '; ' order by recipe.modo_preparo)
      from public.cardapio_mercado menu
      join public.preparo_mercado recipe on recipe.id = menu.preparo_id
      join public.ingrediente_preparo_mercado ingredient
        on ingredient.preparo_id = recipe.id and ingredient.por_marmita
      join public.produto_mercado product on product.id = ingredient.produto_id
      group by menu.lista_id, menu.tipo_refeicao, menu.pessoa,
        ingredient.produto_id, product.nome, product.unidade
      on conflict (lista_id, dia_semana, tipo_refeicao, pessoa, produto_id) do nothing
    $migration$;
  else
    insert into public.item_cardapio_mercado (
      lista_id, dia_semana, tipo_refeicao, pessoa, produto_id,
      produto_nome, unidade_base, quantidade, tipo_peso, modo_preparo
    )
    select
      list.id, 0, meal.tipo_refeicao, person.pessoa,
      ingredient.produto_id, product.nome, product.unidade,
      avg(ingredient.quantidade / case
        when ingredient.tipo_peso = 'cozido' then greatest(product.fator_preparo, 0.001)
        else 1
      end),
      'cru',
      string_agg(distinct recipe.modo_preparo, '; ' order by recipe.modo_preparo)
    from public.lista_mercado list
    cross join public.preparo_mercado recipe
    cross join lateral unnest(recipe.dias_semana) as day_slot(dia_semana)
    cross join lateral (
      select case
        when recipe.tipo_refeicao in ('Café da manhã','Almoço','Lanche','Jantar')
          then recipe.tipo_refeicao
        else 'Almoço'
      end as tipo_refeicao
    ) meal
    cross join lateral (
      select 'eu'::text as pessoa where recipe.pessoa in ('eu','compartilhado')
      union all
      select 'leticia'::text where recipe.pessoa in ('leticia','compartilhado')
    ) person
    join public.ingrediente_preparo_mercado ingredient
      on ingredient.preparo_id = recipe.id and ingredient.por_marmita
    join public.produto_mercado product on product.id = ingredient.produto_id
    where day_slot.dia_semana between 1 and 7
    group by list.id, meal.tipo_refeicao, person.pessoa,
      ingredient.produto_id, product.nome, product.unidade
    on conflict (lista_id, dia_semana, tipo_refeicao, pessoa, produto_id) do nothing;
  end if;
end $$;

create index if not exists idx_item_lista_mercado_lista_ordem
  on public.item_lista_mercado(lista_id, ordem, id);
create index if not exists idx_historico_preco_produto_data
  on public.historico_preco_mercado(produto_id, comprado_em desc);
create index if not exists idx_item_cardapio_mercado_lista_semana
  on public.item_cardapio_mercado(lista_id, pessoa, dia_semana);

alter table public.historico_preco_mercado enable row level security;
alter table public.item_cardapio_mercado enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'historico_preco_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.historico_preco_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'item_cardapio_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.item_cardapio_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;
end $$;

create or replace function public.save_market_stock_review(p_stock jsonb)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  row_data jsonb;
  updated_count integer := 0;
  expected_count integer;
begin
  if p_stock is null or jsonb_typeof(p_stock) <> 'array' then
    raise exception 'A conferência de estoque precisa ser uma lista.';
  end if;
  expected_count := jsonb_array_length(p_stock);
  for row_data in select value from jsonb_array_elements(p_stock)
  loop
    if jsonb_typeof(row_data) <> 'object'
      or row_data->>'id' is null
      or row_data->>'estoque_atual' is null then
      raise exception 'Cada produto precisa de identificador e quantidade.';
    end if;
    update public.produto_mercado
    set estoque_atual = (row_data->>'estoque_atual')::numeric,
        estoque_conferido = true
    where id = (row_data->>'id')::uuid and ativo;
    if not found then
      raise exception 'Um produto da conferência não foi encontrado ou está arquivado.';
    end if;
    updated_count := updated_count + 1;
  end loop;
  if updated_count <> expected_count then
    raise exception 'Nem todos os produtos foram atualizados.';
  end if;
end
$$;

create or replace function public.duplicate_market_list(p_list_id uuid)
returns uuid
language plpgsql
set search_path = public, pg_temp
as $$
declare
  source_list public.lista_mercado%rowtype;
  new_list_id uuid;
begin
  select * into source_list from public.lista_mercado where id = p_list_id;
  if not found then raise exception 'Lista de mercado não encontrada.'; end if;
  insert into public.lista_mercado (
    nome, data_compra, dias_planejados, marmitas_eu, marmitas_leticia,
    status, gasto_final, orcamento
  )
  values (
    left(source_list.nome || ' (cópia)', 120), current_date,
    source_list.dias_planejados, source_list.marmitas_eu,
    source_list.marmitas_leticia, 'planejada', null, source_list.orcamento
  )
  returning id into new_list_id;
  insert into public.item_lista_mercado (
    lista_id, produto_id, nome, unidade, quantidade, preco_unitario,
    comprado, ordem, necessidade_base, estoque_snapshot,
    quantidade_embalagem_snapshot, unidade_base_snapshot,
    categoria_snapshot, automatico
  )
  select
    new_list_id, item.produto_id, item.nome, item.unidade,
    coalesce(item.quantidade_comprada, item.quantidade),
    coalesce((
      select history.preco_unitario
      from public.historico_preco_mercado history
      where history.produto_id = item.produto_id
      order by history.comprado_em desc, history.created_at desc
      limit 1
    ), item.preco_real_unitario, item.preco_unitario),
    false, item.ordem, item.necessidade_base, item.estoque_snapshot,
    item.quantidade_embalagem_snapshot, item.unidade_base_snapshot,
    item.categoria_snapshot, item.automatico
  from public.item_lista_mercado item
  where item.lista_id = p_list_id;
  insert into public.item_cardapio_mercado (
    lista_id, dia_semana, tipo_refeicao, pessoa, produto_id,
    produto_nome, unidade_base, quantidade, tipo_peso, modo_preparo
  )
  select
    new_list_id, menu.dia_semana, menu.tipo_refeicao, menu.pessoa,
    menu.produto_id, menu.produto_nome, menu.unidade_base,
    menu.quantidade, menu.tipo_peso, menu.modo_preparo
  from public.item_cardapio_mercado menu
  where menu.lista_id = p_list_id;
  return new_list_id;
end
$$;

create or replace function public.finalize_market_purchase(p_list_id uuid)
returns numeric
language plpgsql
set search_path = public, pg_temp
as $$
declare
  purchase public.lista_mercado%rowtype;
  total_paid numeric(12,2);
begin
  select * into purchase from public.lista_mercado where id = p_list_id for update;
  if not found then raise exception 'Lista de mercado não encontrada.'; end if;
  if purchase.status = 'concluida' then raise exception 'Esta compra já foi registrada.'; end if;
  if not exists (
    select 1 from public.item_lista_mercado where lista_id = p_list_id and comprado
  ) then
    raise exception 'Marque ao menos um item comprado antes de registrar.';
  end if;
  if exists (
    select 1 from public.item_lista_mercado
    where lista_id = p_list_id and comprado
      and (quantidade_comprada is null or quantidade_comprada <= 0 or preco_real_unitario is null)
  ) then
    raise exception 'Informe quantidade e preço real para cada item comprado.';
  end if;
  insert into public.historico_preco_mercado (
    produto_id, lista_id, item_id, produto_nome, comprado_em,
    preco_unitario, quantidade_comprada, unidade_compra, unidade_base,
    quantidade_embalagem
  )
  select
    item.produto_id, item.lista_id, item.id,
    coalesce(product.nome, item.nome), purchase.data_compra,
    item.preco_real_unitario, item.quantidade_comprada, item.unidade,
    coalesce(item.unidade_base_snapshot, product.unidade, 'un'),
    coalesce(item.quantidade_embalagem_snapshot, product.quantidade_embalagem, 1)
  from public.item_lista_mercado item
  left join public.produto_mercado product on product.id = item.produto_id
  where item.lista_id = p_list_id and item.comprado and item.produto_id is not null;

  with purchased as (
    select item.produto_id,
      sum(item.quantidade_comprada * coalesce(
        item.quantidade_embalagem_snapshot, product.quantidade_embalagem, 1
      )) as stock_added
    from public.item_lista_mercado item
    join public.produto_mercado product on product.id = item.produto_id
    where item.lista_id = p_list_id and item.comprado
    group by item.produto_id
  )
  update public.produto_mercado product
  set estoque_atual = product.estoque_atual + purchased.stock_added,
      estoque_conferido = true,
      repor_solicitado = false
  from purchased
  where product.id = purchased.produto_id;

  update public.produto_mercado product
  set preco_ultima_compra = (
        latest.preco_unitario / latest.quantidade_embalagem
        * product.quantidade_embalagem
      )::numeric(12,2),
      preco_medio = (
        averages.preco_por_unidade * product.quantidade_embalagem
      )::numeric(12,2)
  from (
    select distinct on (produto_id)
      produto_id, preco_unitario, quantidade_embalagem
    from public.historico_preco_mercado
    where produto_id is not null
    order by produto_id, comprado_em desc, created_at desc
  ) latest,
  (
    select produto_id,
      avg(preco_unitario / quantidade_embalagem) as preco_por_unidade
    from public.historico_preco_mercado
    where produto_id is not null
    group by produto_id
  ) averages
  where product.id = latest.produto_id
    and product.id = averages.produto_id;

  select coalesce(sum(quantidade_comprada * preco_real_unitario), 0)
  into total_paid
  from public.item_lista_mercado
  where lista_id = p_list_id and comprado;
  update public.lista_mercado
  set status = 'concluida', gasto_final = total_paid
  where id = p_list_id;
  return total_paid;
end
$$;

commit;
