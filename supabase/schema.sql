-- =============================================================================
-- BodyLog — Schema Supabase
-- Módulos: Body, Exercises, Finances (Goals fica de fora por enquanto)
-- =============================================================================

-- ── BODY ──────────────────────────────────────────────────────────────────────

create table if not exists unidade_medida (
  id    integer generated always as identity primary key,
  sigla varchar not null,
  nome  varchar
);

create table if not exists codigo_medida (
  id            integer generated always as identity primary key,
  descricao     varchar not null,
  cd_pai        integer references codigo_medida(id),
  id_unidade    integer references unidade_medida(id),
  nome_exibicao varchar
);

create table if not exists checkins (
  id        integer generated always as identity primary key,
  date      date not null,
  cd_medida integer not null references codigo_medida(id),
  valor     float not null
);

create index if not exists idx_checkins_date   on checkins(date);
create index if not exists idx_checkins_medida on checkins(cd_medida);

-- ── EXERCISES ─────────────────────────────────────────────────────────────────

create table if not exists codigo_exercicio (
  id        integer generated always as identity primary key,
  descricao varchar not null,
  cd_pai    integer references codigo_exercicio(id)
);

create table if not exists entrada_exercicio (
  id           integer generated always as identity primary key,
  data         date not null,
  hora         time not null,
  cd_exercicio integer not null references codigo_exercicio(id),
  duracao      integer,
  esforco      integer
);

create index if not exists idx_entrada_exercicio_data       on entrada_exercicio(data);
create index if not exists idx_entrada_exercicio_exercicio  on entrada_exercicio(cd_exercicio);

-- ── FINANCES ──────────────────────────────────────────────────────────────────

create table if not exists codigo_financa (
  id     integer generated always as identity primary key,
  nome   varchar not null,
  cd_pai integer references codigo_financa(id)
);

create table if not exists lancamento_financeiro (
  id              integer generated always as identity primary key,
  data            date not null,
  cd_financa      integer not null references codigo_financa(id),
  valor           float not null,
  descricao       varchar,
  forma_pagamento varchar default 'debito'
);

create index if not exists idx_lancamento_data           on lancamento_financeiro(data);
create index if not exists idx_lancamento_financa        on lancamento_financeiro(cd_financa);
create index if not exists idx_lancamento_data_categoria on lancamento_financeiro(data, cd_financa);

create table if not exists orcamento_financeiro (
  id              integer generated always as identity primary key,
  ano             integer not null,
  mes             integer,
  cd_financa      integer not null references codigo_financa(id),
  valor_orcado    float not null,
  forma_pagamento varchar,
  vigencia_ate    date
);

create table if not exists snapshot_investimento (
  id         integer generated always as identity primary key,
  data       date not null,
  cd_financa integer not null references codigo_financa(id),
  saldo      float not null
);

create table if not exists relacionamento_debito_investimento (
  cd_financa_origem       integer primary key references codigo_financa(id),
  cd_financa_investimento integer not null references codigo_financa(id)
);

create table if not exists relacionamento_lancamento_viagem (
  cd_lancamento integer primary key references lancamento_financeiro(id),
  nome_viagem   varchar not null
);

-- Compras parceladas: o lançamento guarda o compromisso total no dia da compra;
-- as parcelas abaixo servem exclusivamente para o calendário de fluxo de caixa.
create table if not exists compra_parcelada (
  id                   integer generated always as identity primary key,
  cd_lancamento        integer not null unique references lancamento_financeiro(id) on delete cascade,
  total_parcelas       integer not null check (total_parcelas > 1),
  data_primeira_parcela date not null,
  created_at           timestamptz not null default now()
);

create table if not exists parcela_compra (
  id          integer generated always as identity primary key,
  cd_compra   integer not null references compra_parcelada(id) on delete cascade,
  numero      integer not null check (numero > 0),
  vencimento  date not null,
  valor       numeric(12,2) not null check (valor > 0),
  pago_em     date,
  unique (cd_compra, numero)
);

create index if not exists idx_parcela_compra_vencimento on parcela_compra(vencimento);

-- PLANNER 2027 — estado anual e check-ins semanais
create table if not exists planner_2027 (
  id smallint primary key check (id = 1),
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- MERCADO - listas independentes do Planner e de Finances
create table if not exists produto_mercado (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  categoria text,
  canal_compra text not null default 'Mercado'
    check (canal_compra in ('Mercado','Farmácia','Loja de produtos naturais','Internet')),
  consumo_medio_dia numeric(12,3) check (consumo_medio_dia is null or consumo_medio_dia >= 0),
  unidade text not null default 'un',
  essencial boolean not null default true,
  consumo_diario numeric(12,3) not null default 0 check (consumo_diario >= 0),
  refeicao text,
  consumo_leticia numeric(12,3) not null default 0 check (consumo_leticia >= 0),
  refeicao_leticia text,
  base_peso text not null default 'cru' check (base_peso in ('cru','cozido')),
  base_peso_leticia text not null default 'cru' check (base_peso_leticia in ('cru','cozido')),
  grupo_mercado text not null default 'bolsao' check (grupo_mercado in ('cardapio','temperos','higiene','limpeza','bolsao')),
  estoque_atual numeric(12,3) not null default 0 check (estoque_atual >= 0),
  estoque_conferido boolean not null default false,
  estoque_minimo numeric(12,3) not null default 0 check (estoque_minimo >= 0),
  fator_preparo numeric(12,4) not null default 1 check (fator_preparo > 0),
  unidade_compra text not null default 'un',
  quantidade_embalagem numeric(12,3) not null default 1 check (quantidade_embalagem > 0),
  compra_fracionada boolean not null default false,
  preco_medio numeric(12,2) check (preco_medio is null or preco_medio >= 0),
  tipo_estoque text not null default 'reserva' check (tipo_estoque in ('calculavel','reserva','duravel')),
  reserva_embalagens numeric(12,3) not null default 1 check (reserva_embalagens >= 0),
  marca_preferida text,
  frequencia_reposicao_dias integer check (frequencia_reposicao_dias is null or frequencia_reposicao_dias > 0),
  duracao_embalagem_dias integer check (duracao_embalagem_dias is null or duracao_embalagem_dias > 0),
  repor_solicitado boolean not null default false,
  preco_ultima_compra numeric(12,2) check (preco_ultima_compra is null or preco_ultima_compra >= 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists lista_mercado (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Nova lista',
  data_compra date not null default current_date,
  orcamento numeric(12,2),
  gasto_final numeric(12,2),
  dias_planejados integer not null default 7 check (dias_planejados > 0),
  marmitas_planejadas jsonb not null default '{}'::jsonb check (jsonb_typeof(marmitas_planejadas) = 'object'),
  marmitas_eu integer not null default 0 check (marmitas_eu >= 0),
  marmitas_leticia integer not null default 0 check (marmitas_leticia >= 0),
  status text not null default 'planejada' check (status in ('planejada','concluida')),
  created_at timestamptz not null default now()
);

create table if not exists preparo_mercado (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  vezes_semana numeric(6,2) not null default 0 check (vezes_semana >= 0),
  ativo boolean not null default true,
  pessoa text not null default 'compartilhado' check (pessoa in ('eu','leticia','compartilhado')),
  tipo_refeicao text not null default 'Almoço',
  dias_semana smallint[] not null default array[1,2,3,4,5]::smallint[],
  modo_preparo text,
  created_at timestamptz not null default now()
);

create table if not exists ingrediente_preparo_mercado (
  id uuid primary key default gen_random_uuid(),
  preparo_id uuid not null references preparo_mercado(id) on delete cascade,
  produto_id uuid not null references produto_mercado(id) on delete cascade,
  quantidade numeric(12,3) not null check (quantidade > 0),
  tipo_peso text not null default 'cru' check (tipo_peso in ('cru','cozido')),
  por_marmita boolean not null default false,
  ordem integer not null default 0,
  unique(preparo_id, produto_id)
);

create table if not exists cardapio_mercado (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references lista_mercado(id) on delete cascade,
  preparo_id uuid not null references preparo_mercado(id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 1 and 7),
  tipo_refeicao text not null check (tipo_refeicao in ('Café da manhã','Almoço','Lanche','Jantar')),
  pessoa text not null check (pessoa in ('eu','leticia')),
  created_at timestamptz not null default now(),
  unique (lista_id, dia_semana, tipo_refeicao, pessoa)
);

create table if not exists item_cardapio_mercado (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references lista_mercado(id) on delete cascade,
  dia_semana smallint not null default 0 check (dia_semana between 0 and 7),
  tipo_refeicao text not null check (tipo_refeicao in ('Café da manhã','Almoço','Lanche','Jantar','Tempero / preparo','Higiene','Limpeza','Utensílios')),
  pessoa text not null check (pessoa in ('eu','leticia','casa')),
  produto_id uuid not null references produto_mercado(id) on delete restrict,
  produto_nome text not null,
  unidade_base text not null,
  quantidade numeric(12,3) not null check (quantidade >= 0),
  tipo_peso text not null default 'cru' check (tipo_peso in ('cru','cozido')),
  modo_preparo text,
  created_at timestamptz not null default now(),
  unique (lista_id, dia_semana, tipo_refeicao, pessoa, produto_id)
);

create table if not exists item_lista_mercado (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references lista_mercado(id) on delete cascade,
  produto_id uuid references produto_mercado(id) on delete set null,
  nome text not null,
  unidade text not null default 'un',
  quantidade numeric(12,3) not null default 1 check (quantidade > 0),
  preco_unitario numeric(12,2) check (preco_unitario is null or preco_unitario >= 0),
  necessidade_base numeric(12,3) check (necessidade_base is null or necessidade_base >= 0),
  estoque_snapshot numeric(12,3) check (estoque_snapshot is null or estoque_snapshot >= 0),
  quantidade_embalagem_snapshot numeric(12,3) check (quantidade_embalagem_snapshot is null or quantidade_embalagem_snapshot > 0),
  unidade_base_snapshot text,
  categoria_snapshot text,
  canal_compra_snapshot text,
  automatico boolean not null default false,
  quantidade_comprada numeric(12,3) check (quantidade_comprada is null or quantidade_comprada >= 0),
  preco_real_unitario numeric(12,2) check (preco_real_unitario is null or preco_real_unitario >= 0),
  comprado boolean not null default false,
  ordem integer not null default 0
);

create table if not exists historico_preco_mercado (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid references produto_mercado(id) on delete set null,
  lista_id uuid references lista_mercado(id) on delete set null,
  item_id uuid unique references item_lista_mercado(id) on delete set null,
  produto_nome text not null,
  comprado_em date not null,
  preco_unitario numeric(12,2) not null check (preco_unitario >= 0),
  quantidade_comprada numeric(12,3) not null default 1 check (quantidade_comprada > 0),
  unidade_compra text not null default 'un',
  unidade_base text not null default 'un',
  quantidade_embalagem numeric(12,3) not null default 1 check (quantidade_embalagem > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_item_lista_mercado_lista_ordem
  on item_lista_mercado(lista_id, ordem, id);
create index if not exists idx_produto_mercado_essencial_nome
  on produto_mercado(essencial desc, nome);
create index if not exists idx_historico_preco_produto_data
  on historico_preco_mercado(produto_id, comprado_em desc);
create index if not exists idx_cardapio_mercado_lista_semana
  on cardapio_mercado(lista_id, pessoa, dia_semana);
create index if not exists idx_item_cardapio_mercado_lista_semana
  on item_cardapio_mercado(lista_id, pessoa, dia_semana);

-- =============================================================================
-- RLS — uso pessoal, sem login: libera tudo para a chave anon/publishable
-- =============================================================================

alter table unidade_medida                     enable row level security;
alter table codigo_medida                      enable row level security;
alter table checkins                           enable row level security;
alter table codigo_exercicio                   enable row level security;
alter table entrada_exercicio                  enable row level security;
alter table codigo_financa                     enable row level security;
alter table lancamento_financeiro              enable row level security;
alter table orcamento_financeiro               enable row level security;
alter table snapshot_investimento              enable row level security;
alter table relacionamento_debito_investimento enable row level security;
alter table relacionamento_lancamento_viagem   enable row level security;
alter table compra_parcelada                    enable row level security;
alter table parcela_compra                      enable row level security;
alter table planner_2027                         enable row level security;
alter table lista_mercado                       enable row level security;
alter table item_lista_mercado                   enable row level security;
alter table produto_mercado                      enable row level security;
alter table preparo_mercado                       enable row level security;
alter table ingrediente_preparo_mercado           enable row level security;
alter table historico_preco_mercado                enable row level security;
alter table cardapio_mercado                        enable row level security;
alter table item_cardapio_mercado                  enable row level security;

do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'unidade_medida', 'codigo_medida', 'checkins',
      'codigo_exercicio', 'entrada_exercicio',
      'codigo_financa', 'lancamento_financeiro', 'orcamento_financeiro',
      'snapshot_investimento', 'relacionamento_debito_investimento',
      'relacionamento_lancamento_viagem', 'compra_parcelada', 'parcela_compra', 'planner_2027',
      'lista_mercado', 'item_lista_mercado', 'produto_mercado', 'preparo_mercado',
      'ingrediente_preparo_mercado', 'historico_preco_mercado', 'cardapio_mercado',
      'item_cardapio_mercado'
    ])
  loop
    execute format('drop policy if exists "public_full_access" on %I', t);
    execute format(
      'create policy "public_full_access" on %I for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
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
      estoque_conferido = true, repor_solicitado = false
  from purchased where product.id = purchased.produto_id;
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
  where product.id = latest.produto_id and product.id = averages.produto_id;
  select coalesce(sum(quantidade_comprada * preco_real_unitario), 0)
  into total_paid
  from public.item_lista_mercado where lista_id = p_list_id and comprado;
  update public.lista_mercado
  set status = 'concluida', gasto_final = total_paid
  where id = p_list_id;
  return total_paid;
end
$$;
