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
  created_at timestamptz not null default now()
);

create table if not exists preparo_mercado (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  vezes_semana numeric(6,2) not null default 0 check (vezes_semana >= 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists ingrediente_preparo_mercado (
  id uuid primary key default gen_random_uuid(),
  preparo_id uuid not null references preparo_mercado(id) on delete cascade,
  produto_id uuid not null references produto_mercado(id) on delete cascade,
  quantidade numeric(12,3) not null check (quantidade > 0),
  tipo_peso text not null default 'cru' check (tipo_peso in ('cru','cozido')),
  ordem integer not null default 0,
  unique(preparo_id, produto_id)
);

create table if not exists item_lista_mercado (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references lista_mercado(id) on delete cascade,
  produto_id uuid references produto_mercado(id) on delete set null,
  nome text not null,
  unidade text not null default 'un',
  quantidade numeric(12,3) not null default 1 check (quantidade > 0),
  preco_unitario numeric(12,2) check (preco_unitario is null or preco_unitario >= 0),
  comprado boolean not null default false,
  ordem integer not null default 0
);

create index if not exists idx_item_lista_mercado_lista_ordem
  on item_lista_mercado(lista_id, ordem, id);
create index if not exists idx_produto_mercado_essencial_nome
  on produto_mercado(essencial desc, nome);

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
      'lista_mercado', 'item_lista_mercado', 'produto_mercado', 'preparo_mercado', 'ingrediente_preparo_mercado'
    ])
  loop
    execute format('drop policy if exists "public_full_access" on %I', t);
    execute format(
      'create policy "public_full_access" on %I for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;
