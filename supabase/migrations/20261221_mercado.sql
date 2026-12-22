-- Standalone grocery lists and item prices for the Market section.
create table if not exists public.produto_mercado (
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

create table if not exists public.lista_mercado (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Nova lista',
  data_compra date not null default current_date,
  orcamento numeric(12,2),
  gasto_final numeric(12,2),
  dias_planejados integer not null default 7 check (dias_planejados > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.preparo_mercado (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  vezes_semana numeric(6,2) not null default 0 check (vezes_semana >= 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.ingrediente_preparo_mercado (
  id uuid primary key default gen_random_uuid(),
  preparo_id uuid not null references public.preparo_mercado(id) on delete cascade,
  produto_id uuid not null references public.produto_mercado(id) on delete cascade,
  quantidade numeric(12,3) not null check (quantidade > 0),
  tipo_peso text not null default 'cru' check (tipo_peso in ('cru','cozido')),
  ordem integer not null default 0,
  unique(preparo_id, produto_id)
);

create table if not exists public.item_lista_mercado (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.lista_mercado(id) on delete cascade,
  produto_id uuid references public.produto_mercado(id) on delete set null,
  nome text not null,
  unidade text not null default 'un',
  quantidade numeric(12,3) not null default 1 check (quantidade > 0),
  preco_unitario numeric(12,2) check (preco_unitario is null or preco_unitario >= 0),
  comprado boolean not null default false,
  ordem integer not null default 0
);

alter table public.item_lista_mercado
  add column if not exists produto_id uuid references public.produto_mercado(id) on delete set null;
alter table public.item_lista_mercado
  add column if not exists unidade text not null default 'un';
alter table public.produto_mercado
  add column if not exists consumo_diario numeric(12,3) not null default 0 check (consumo_diario >= 0);
alter table public.produto_mercado add column if not exists refeicao text;
alter table public.produto_mercado add column if not exists consumo_leticia numeric(12,3) not null default 0 check (consumo_leticia >= 0);
alter table public.produto_mercado add column if not exists refeicao_leticia text;
alter table public.produto_mercado add column if not exists base_peso text not null default 'cru' check (base_peso in ('cru','cozido'));
alter table public.produto_mercado add column if not exists base_peso_leticia text not null default 'cru' check (base_peso_leticia in ('cru','cozido'));
alter table public.produto_mercado add column if not exists grupo_mercado text not null default 'bolsao' check (grupo_mercado in ('cardapio','temperos','higiene','limpeza','bolsao'));
alter table public.produto_mercado
  add column if not exists estoque_conferido boolean not null default false;
alter table public.lista_mercado
  add column if not exists dias_planejados integer not null default 7 check (dias_planejados > 0);
alter table public.produto_mercado add column if not exists fator_preparo numeric(12,4) not null default 1 check (fator_preparo > 0);
alter table public.produto_mercado add column if not exists unidade_compra text not null default 'un';
alter table public.produto_mercado add column if not exists quantidade_embalagem numeric(12,3) not null default 1 check (quantidade_embalagem > 0);
alter table public.produto_mercado add column if not exists compra_fracionada boolean not null default false;
alter table public.produto_mercado add column if not exists preco_medio numeric(12,2) check (preco_medio is null or preco_medio >= 0);

create index if not exists idx_item_lista_mercado_lista_ordem
  on public.item_lista_mercado(lista_id, ordem, id);
create index if not exists idx_produto_mercado_essencial_nome
  on public.produto_mercado(essencial desc, nome);

alter table public.produto_mercado enable row level security;
alter table public.lista_mercado enable row level security;
alter table public.item_lista_mercado enable row level security;
alter table public.preparo_mercado enable row level security;
alter table public.ingrediente_preparo_mercado enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'produto_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.produto_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'lista_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.lista_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'preparo_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.preparo_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ingrediente_preparo_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.ingrediente_preparo_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'item_lista_mercado'
      and policyname = 'public_full_access'
  ) then
    create policy public_full_access on public.item_lista_mercado
      for all to anon, authenticated using (true) with check (true);
  end if;
end
$$;

-- Initial household catalog. Daily use is stored in the same unit as stock.
insert into public.produto_mercado (nome, categoria, unidade, essencial, consumo_diario, estoque_minimo)
select seed.nome, seed.categoria, seed.unidade, seed.essencial, seed.consumo_diario, seed.estoque_minimo
from (values
  ('Leite', 'Alimentos', 'L', true, 0.300::numeric, 0::numeric),
  ('Banana', 'Hortifruti', 'un', true, 1.000, 0),
  ('Granola', 'Alimentos', 'kg', true, 0.020, 0),
  ('Chia', 'Alimentos', 'kg', true, 0.020, 0),
  ('Aveia', 'Alimentos', 'kg', true, 0.030, 0),
  ('Whey', 'Alimentos', 'kg', true, 0.030, 0),
  ('Arroz cru (base estimada para 210g cozido por dia)', 'Alimentos', 'kg', true, 0.070, 0),
  ('Feijão seco (base estimada para 200g cozido por dia)', 'Alimentos', 'kg', true, 0.080, 0),
  ('Peito de frango (almoço)', 'Proteínas', 'kg', true, 0.150, 0),
  ('Frango desfiado (opção para lanche)', 'Proteínas', 'kg', false, 0.000, 0),
  ('Lombo suíno', 'Proteínas', 'kg', false, 0.000, 0),
  ('Músculo', 'Proteínas', 'kg', true, 0.150, 0),
  ('Proteína variável para almoço da noiva', 'Proteínas', 'kg', false, 0.000, 0),
  ('Vegetais cozidos', 'Hortifruti', 'kg', true, 0.280, 0),
  ('Cenoura', 'Hortifruti', 'kg', true, 0.150, 0),
  ('Azeite', 'Alimentos', 'L', true, 0.005, 0),
  ('Abacaxi', 'Hortifruti', 'kg', true, 0.100, 0),
  ('Batata', 'Hortifruti', 'kg', false, 0.000, 0),
  (U&'Lingui\00E7a calabresa', U&'Prote\00EDnas', 'kg', false, 0.000, 0),
  ('Pão de hot dog', 'Padaria', 'un', true, 1.000, 0),
  ('Pão de hambúrguer', 'Padaria', 'un', true, 1.000, 0),
  ('Requeijão light', 'Alimentos', 'kg', true, 0.040, 0),
  ('Queijo fatiado', 'Alimentos', 'fatia', true, 3.000, 0),
  ('Ovos', 'Alimentos', 'un', true, 3.000, 0),
  ('Alface', 'Hortifruti', 'folha', true, 2.000, 0),
  ('Tomate', 'Hortifruti', 'kg', true, 0.080, 0),
  ('Melão', 'Hortifruti', 'kg', true, 0.300, 0),
  ('Milho para pipoca', 'Alimentos', 'kg', true, 0.020, 0),
  ('Nescau', 'Alimentos', 'kg', true, 0.000, 0.500),
  ('Tapioca', 'Alimentos', 'kg', true, 0.030, 0),
  ('Iogurte para fazer iogurte natural', 'Alimentos', 'pote', true, 0.143, 0),
  ('Iogurte tipo Danone', 'Alimentos', 'un', true, 1.000, 0),
  ('Manteiga', 'Alimentos', 'kg', true, 0.000, 0.100),
  ('Alho picado', 'Temperos', 'pote', true, 0.000, 1.000),
  ('Cebola picada', 'Temperos', 'pote', true, 0.000, 1.000),
  ('Sal', 'Temperos', 'pacote', true, 0.000, 1.000),
  ('Páprica', 'Temperos', 'pote', true, 0.000, 1.000),
  ('Pimenta do reino', 'Temperos', 'pote', true, 0.000, 1.000),
  ('Shoyu', 'Temperos', 'garrafa', true, 0.000, 1.000),
  ('Chimichurri', 'Temperos', 'pote', true, 0.000, 1.000),
  ('Clight', 'Alimentos', 'sache', true, 1.000, 0),
  ('Ketchup', 'Alimentos', 'frasco', true, 0.000, 1.000),
  ('Mostarda', 'Alimentos', 'frasco', true, 0.000, 1.000),
  ('Oleo de cozinha', 'Alimentos', 'L', true, 0.000, 1.000),
  ('Escova de dente', 'Higiene', 'un', true, 0.000, 1.000),
  ('Fio dental', 'Higiene', 'un', true, 0.000, 1.000),
  ('Pasta de dente', 'Higiene', 'un', true, 0.000, 1.000),
  ('Shampoo', 'Higiene', 'frasco', true, 0.000, 1.000),
  ('Condicionador', 'Higiene', 'frasco', true, 0.000, 1.000),
  ('Hidratante facial', 'Higiene', 'un', true, 0.000, 1.000),
  ('Sabonete facial', 'Higiene', 'un', true, 0.000, 1.000),
  ('Sabonete corporal', 'Higiene', 'un', true, 0.000, 1.000),
  ('Cotonete', 'Higiene', 'caixa', true, 0.000, 1.000),
  ('Desodorante', 'Higiene', 'un', true, 0.000, 1.000),
  ('Protetor solar', 'Higiene', 'un', true, 0.000, 1.000),
  ('Pós-barba', 'Higiene', 'un', true, 0.000, 1.000),
  ('Bicarbonato de sódio', 'Higiene e casa', 'pacote', true, 0.000, 1.000),
  ('Absorvente', 'Higiene', 'pacote', true, 0.000, 1.000),
  ('Creme de pentear', 'Higiene', 'un', true, 0.000, 1.000),
  ('Espuma de barbear', 'Higiene', 'un', true, 0.000, 1.000),
  ('Gillette', 'Higiene', 'un', true, 0.000, 1.000),
  ('Lenço umedecido', 'Higiene', 'pacote', true, 0.000, 1.000),
  ('Listerine', 'Higiene', 'frasco', true, 0.000, 1.000),
  ('Oleo corporal', 'Higiene', 'un', true, 0.000, 1.000),
  ('Tenys Pé', 'Higiene', 'un', true, 0.000, 1.000),
  ('Papel higiênico', 'Limpeza', 'pacote', true, 0.000, 1.000),
  ('Água sanitária', 'Limpeza', 'frasco', true, 0.000, 1.000),
  ('Amaciante', 'Limpeza', 'frasco', true, 0.000, 1.000),
  ('Sabão em pó', 'Limpeza', 'pacote', true, 0.000, 1.000),
  ('Lysoform', 'Limpeza', 'frasco', true, 0.000, 1.000),
  ('Cheirinho de ambiente', 'Limpeza', 'un', true, 0.000, 1.000),
  ('Alcool', 'Limpeza', 'frasco', true, 0.000, 1.000),
  ('Veja', 'Limpeza', 'frasco', true, 0.000, 1.000),
  ('Bucha de limpeza', 'Limpeza', 'un', true, 0.000, 1.000),
  ('Filtro de café', 'Cozinha', 'caixa', true, 0.000, 1.000),
  ('Guardanapo', 'Cozinha', 'pacote', true, 0.000, 1.000),
  ('Copo de plástico', 'Cozinha', 'pacote', true, 0.000, 1.000)
) as seed(nome, categoria, unidade, essencial, consumo_diario, estoque_minimo)
where not exists (
  select 1 from public.produto_mercado existing
  where lower(existing.nome) = lower(seed.nome)
    or (seed.nome = 'Músculo' and existing.nome ilike 'Carne econ%mica para jantar%')
    or (seed.nome = 'Cenoura' and existing.nome ilike 'Cenoura ou repolho ralado%')
    or (seed.nome = 'Lombo suíno' and existing.nome ilike 'Lombo su%no (op%o para lanche)')
);

-- Yield factors convert menu amounts to raw purchase amounts (rice/beans are cooked in the menu).
update public.produto_mercado set consumo_diario = 0.210, fator_preparo = 3.0000, unidade_compra = 'kg', quantidade_embalagem = 5, compra_fracionada = false where nome ilike 'Arroz cru (%' and consumo_diario = 0.070 and fator_preparo = 1;
update public.produto_mercado set consumo_diario = 0.200, fator_preparo = 2.5000, unidade_compra = 'kg', quantidade_embalagem = 1, compra_fracionada = false where nome ilike 'Feij%o seco (%' and consumo_diario = 0.080 and fator_preparo = 1;

-- Editable baseline prices checked in the Giga Atacado catalog for Sao Paulo (2026-12-21).
-- Pack sizes are converted to the stock unit; null prices remain visibly marked for local entry.
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 5, preco_medio = 24.29 where nome ilike 'Arroz cru (%' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1, preco_medio = 8.29 where nome ilike 'Feij%o seco (%' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'garrafa', quantidade_embalagem = 1, preco_medio = 5.19 where nome = 'Leite' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'bandeja', quantidade_embalagem = 1, preco_medio = 19.89 where nome ilike 'Peito de frango (almo%o)' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'bandeja', quantidade_embalagem = 20, preco_medio = 12.99 where nome = 'Ovos' and preco_medio is null;
update public.produto_mercado set unidade_compra = case when unidade = 'L' then 'L' else 'kg' end, quantidade_embalagem = 1, compra_fracionada = true where unidade in ('kg', 'L') and unidade_compra = 'un' and preco_medio is null;
update public.produto_mercado set unidade = 'kg', consumo_diario = 0.150, unidade_compra = 'kg', quantidade_embalagem = 1, compra_fracionada = true, preco_medio = 6.79 where nome = 'Banana' and unidade = 'un' and consumo_diario = 1 and estoque_atual = 0 and not estoque_conferido;
update public.produto_mercado set unidade_compra = 'kg', quantidade_embalagem = 1, compra_fracionada = true, preco_medio = 21.90 where nome = 'Tomate' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 4, preco_medio = 6.79 where nome = 'Pão de hambúrguer' and preco_medio is null;
-- Chicken and cooked vegetables are menu weights; convert estimated cooked use to raw purchase weight.
update public.produto_mercado set fator_preparo = 0.7500 where nome ilike 'Peito de frango (almo%o)' and fator_preparo = 1;
update public.produto_mercado set fator_preparo = 0.8500 where nome = 'Vegetais cozidos' and fator_preparo = 1;
update public.produto_mercado set fator_preparo = 0.7500 where nome ilike 'Frango desfiado (%' and fator_preparo = 1;
update public.produto_mercado set fator_preparo = 0.7500 where (nome ilike 'Lombo su%no (%' or nome = 'Lombo suíno') and fator_preparo = 1;
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 10, preco_medio = 8.69 where nome = 'Pão de hot dog' and preco_medio is null;

-- Purchase units are package-aware. Weight in stock is raw weight unless cooking yield is explicit.
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.250, preco_medio = 13.90, compra_fracionada = false where nome = 'Granola' and preco_medio is null and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.200, compra_fracionada = false where nome = 'Chia' and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.450, preco_medio = 11.79, compra_fracionada = false where nome = 'Aveia' and preco_medio is null and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.900, compra_fracionada = false where nome = 'Whey' and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'garrafa', quantidade_embalagem = 0.500, compra_fracionada = false where nome = 'Azeite' and unidade_compra in ('un', 'L');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.200, compra_fracionada = false where nome ilike 'Requeij%o light' and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.200, compra_fracionada = false where nome = 'Manteiga' and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.500, preco_medio = 3.29, compra_fracionada = false where nome = 'Milho para pipoca' and preco_medio is null and unidade_compra = 'kg';
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 0.500, compra_fracionada = false where nome = 'Tapioca' and unidade_compra in ('un', 'kg');
update public.produto_mercado set unidade_compra = 'caixa', quantidade_embalagem = 10, compra_fracionada = false where nome = 'Clight' and unidade_compra = 'un';
update public.produto_mercado set unidade_compra = 'cabeca', quantidade_embalagem = 10, compra_fracionada = false where nome = 'Alface' and unidade_compra = 'un';
-- Three daily cheese slices are estimated at 20g each; buy cheese by 200g pack.
update public.produto_mercado set unidade = 'kg', consumo_diario = 0.060, unidade_compra = 'pacote', quantidade_embalagem = 0.200, preco_medio = 10.38, compra_fracionada = false where nome = 'Queijo fatiado' and unidade = 'fatia' and consumo_diario = 3 and estoque_atual = 0 and not estoque_conferido;

-- Reference prices for the rest of the household list. These are editable planning estimates.
update public.produto_mercado set quantidade_embalagem = 0.120, preco_medio = 16.69 where nome = 'Chia' and preco_medio is null;
update public.produto_mercado set preco_medio = 119.90 where nome = 'Whey' and preco_medio is null;
update public.produto_mercado set preco_medio = 19.89 where nome ilike 'Frango desfiado (%' and preco_medio is null;
update public.produto_mercado set preco_medio = 24.90 where (nome ilike 'Lombo su%no (%' or nome = 'Lombo suíno') and preco_medio is null;
update public.produto_mercado set preco_medio = 40.20 where (nome ilike 'Carne econ%mica para jantar%' or nome = 'Músculo') and preco_medio is null;
update public.produto_mercado set preco_medio = 19.89 where nome ilike 'Prote%na vari%vel para almo%o%' and preco_medio is null;
update public.produto_mercado set preco_medio = 9.90 where nome = 'Vegetais cozidos' and preco_medio is null;
update public.produto_mercado set nome = 'Cenoura', preco_medio = coalesce(preco_medio, 4.45) where nome ilike 'Cenoura ou repolho ralado%' or nome = 'Legume ralado' or nome = 'Cenoura';
update public.produto_mercado set nome = 'Músculo' where nome ilike 'Carne econ%mica para jantar%' or nome = 'Carne para jantar' or nome = 'Músculo';
update public.produto_mercado set nome = 'Lombo suíno' where nome ilike 'Lombo su%no (op%o para lanche)' or nome = 'Lombo suíno';
update public.produto_mercado set fator_preparo = 0.7500 where nome in ('Músculo','Acém','Patinho') and fator_preparo = 1;
insert into public.produto_mercado (nome, categoria, unidade, essencial, consumo_diario, consumo_leticia, grupo_mercado, unidade_compra, quantidade_embalagem, compra_fracionada)
select item.nome, item.categoria, 'kg', false, 0, 0, 'bolsao', 'kg', 1, true
from (values ('Repolho', 'Hortifruti'), ('Acém', 'Proteínas'), ('Patinho', 'Proteínas')) as item(nome, categoria)
where not exists (select 1 from public.produto_mercado existing where lower(existing.nome) = lower(item.nome));
update public.produto_mercado set preco_medio = 28.29 where nome = 'Azeite' and preco_medio is null;
update public.produto_mercado set preco_medio = 9.90 where nome = 'Abacaxi' and preco_medio is null;
update public.produto_mercado set preco_medio = 8.90 where nome ilike 'Requeij%o light' and preco_medio is null;
update public.produto_mercado set preco_medio = 11.90 where nome ilike 'Mel%o' and preco_medio is null;
update public.produto_mercado set quantidade_embalagem = 0.370, preco_medio = 13.90 where nome = 'Nescau' and preco_medio is null;
update public.produto_mercado set preco_medio = 4.89 where nome = 'Tapioca' and preco_medio is null;
update public.produto_mercado set preco_medio = 3.19 where nome ilike 'Iogurte para fazer iogurte natural' and preco_medio is null;
update public.produto_mercado set preco_medio = 3.30 where nome = 'Iogurte tipo Danone' and preco_medio is null;
update public.produto_mercado set preco_medio = 7.99 where nome = 'Manteiga' and preco_medio is null;
update public.produto_mercado set quantidade_embalagem = 1, preco_medio = 5.49 where nome = 'Alho picado' and preco_medio is null;
update public.produto_mercado set quantidade_embalagem = 1, preco_medio = 5.49 where nome = 'Cebola picada' and preco_medio is null;
update public.produto_mercado set preco_medio = 3.30 where nome = 'Sal' and preco_medio is null;
update public.produto_mercado set preco_medio = 6.90 where nome ilike 'P%prica' and preco_medio is null;
update public.produto_mercado set preco_medio = 6.90 where nome = 'Pimenta do reino' and preco_medio is null;
update public.produto_mercado set preco_medio = 5.45 where nome = 'Shoyu' and preco_medio is null;
update public.produto_mercado set preco_medio = 6.20 where nome = 'Chimichurri' and preco_medio is null;
update public.produto_mercado set preco_medio = 9.99 where nome = 'Clight' and preco_medio is null;
update public.produto_mercado set preco_medio = 7.90 where nome = 'Ketchup' and preco_medio is null;
update public.produto_mercado set preco_medio = 6.90 where nome = 'Mostarda' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'garrafa', quantidade_embalagem = 0.900, preco_medio = 7.59 where nome = 'Oleo de cozinha' and preco_medio is null;
update public.produto_mercado set preco_medio = 7.90 where nome = 'Escova de dente' and preco_medio is null;
update public.produto_mercado set preco_medio = 8.90 where nome = 'Fio dental' and preco_medio is null;
update public.produto_mercado set preco_medio = 4.59 where nome = 'Pasta de dente' and preco_medio is null;
update public.produto_mercado set preco_medio = 14.40 where nome = 'Shampoo' and preco_medio is null;
update public.produto_mercado set preco_medio = 16.49 where nome = 'Condicionador' and preco_medio is null;
update public.produto_mercado set preco_medio = 34.90 where nome ilike 'Hidratante facial' and preco_medio is null;
update public.produto_mercado set preco_medio = 29.90 where nome ilike 'Sabonete facial' and preco_medio is null;
update public.produto_mercado set preco_medio = 2.35 where nome = 'Sabonete corporal' and preco_medio is null;
update public.produto_mercado set preco_medio = 4.90 where nome = 'Cotonete' and preco_medio is null;
update public.produto_mercado set preco_medio = 18.90 where nome = 'Desodorante' and preco_medio is null;
update public.produto_mercado set preco_medio = 39.90 where nome = 'Protetor solar' and preco_medio is null;
update public.produto_mercado set preco_medio = 19.90 where nome ilike 'P%s-barba' and preco_medio is null;
update public.produto_mercado set preco_medio = 4.50 where nome ilike 'Bicarbonato de s%dio' and preco_medio is null;
update public.produto_mercado set preco_medio = 14.90 where nome = 'Absorvente' and preco_medio is null;
update public.produto_mercado set preco_medio = 12.90 where nome = 'Creme de pentear' and preco_medio is null;
update public.produto_mercado set preco_medio = 19.90 where nome = 'Espuma de barbear' and preco_medio is null;
update public.produto_mercado set preco_medio = 15.90 where nome = 'Gillette' and preco_medio is null;
update public.produto_mercado set preco_medio = 9.90 where nome ilike 'Len%o umedecido' and preco_medio is null;
update public.produto_mercado set preco_medio = 26.90 where nome = 'Listerine' and preco_medio is null;
update public.produto_mercado set preco_medio = 20.90 where nome ilike 'Oleo corporal' and preco_medio is null;
update public.produto_mercado set preco_medio = 14.90 where nome ilike 'Tenys P%' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1, preco_medio = 13.60 where nome ilike 'Papel higi%nico' and preco_medio is null;
update public.produto_mercado set preco_medio = 7.19 where nome ilike '%gua sanit%ria' and preco_medio is null;
update public.produto_mercado set preco_medio = 9.49 where nome = 'Amaciante' and preco_medio is null;
update public.produto_mercado set preco_medio = 18.90 where nome ilike 'Sab%o em p%' and preco_medio is null;
update public.produto_mercado set preco_medio = 19.90 where nome = 'Lysoform' and preco_medio is null;
update public.produto_mercado set preco_medio = 10.90 where nome = 'Cheirinho de ambiente' and preco_medio is null;
update public.produto_mercado set preco_medio = 8.90 where nome ilike 'Alcool' and preco_medio is null;
update public.produto_mercado set preco_medio = 7.90 where nome = 'Veja' and preco_medio is null;
update public.produto_mercado set preco_medio = 2.50 where nome = 'Bucha de limpeza' and preco_medio is null;
update public.produto_mercado set preco_medio = 3.49 where nome ilike 'Filtro de caf%' and preco_medio is null;
update public.produto_mercado set preco_medio = 3.90 where nome = 'Guardanapo' and preco_medio is null;
update public.produto_mercado set preco_medio = 9.90 where nome ilike 'Copo de pl%stico' and preco_medio is null;
update public.produto_mercado set unidade_compra = 'cabeca', quantidade_embalagem = 10, preco_medio = 4.60 where nome = 'Alface' and preco_medio is null;


-- Editable daily menu grouping; consumption remains the shared source for shopping calculations.
update public.produto_mercado set refeicao = 'Café da manhã' where refeicao is null and (nome in ('Leite','Banana','Granola','Chia','Aveia','Whey','Nescau','Tapioca'));
update public.produto_mercado set refeicao = 'Almoço' where refeicao is null and (nome ilike 'Arroz cru (%' or nome ilike 'Feij%o seco (%' or nome ilike 'Peito de frango (almo%o)' or nome in ('Vegetais cozidos','Azeite','Abacaxi') or nome = 'Cenoura' or nome ilike 'Prote%na vari%vel para almo%o%');
update public.produto_mercado set refeicao = 'Lanche da tarde' where refeicao is null and (nome ilike 'P%o de hot dog' or nome ilike 'Frango desfiado (%' or nome = 'Lombo suíno' or nome ilike 'Mel%o');
update public.produto_mercado set refeicao = 'Jantar' where refeicao is null and (nome ilike 'P%o de hamb%rguer' or nome = 'Músculo' or nome = 'Milho para pipoca' or nome = 'Iogurte tipo Danone' or nome = 'Manteiga');
update public.produto_mercado set refeicao = 'Lanche da tarde' where refeicao is null and (nome ilike 'Requeij%o light' or nome = 'Queijo fatiado' or nome = 'Ovos' or nome = 'Alface' or nome = 'Tomate');
update public.produto_mercado set refeicao = 'Jantar' where refeicao = 'Diário' or (refeicao is null and nome = 'Clight');
update public.produto_mercado set refeicao = 'Jantar' where refeicao = 'Diário';
update public.produto_mercado set refeicao = null where refeicao = 'Preparo';

-- Set the purchase label to the package form used by the household catalog.
update public.produto_mercado set unidade_compra = unidade where unidade_compra = 'un' and unidade in ('frasco', 'pote', 'pacote', 'caixa');
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1 where nome = 'Absorvente' and unidade_compra = 'un';
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1 where nome ilike 'Bicarbonato de s%dio' and unidade_compra = 'un';
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1 where nome ilike 'Sab%o em p%' and unidade_compra = 'un';
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1 where nome = 'Guardanapo' and unidade_compra = 'un';
update public.produto_mercado set unidade_compra = 'pacote', quantidade_embalagem = 1 where nome ilike 'Copo de pl%stico' and unidade_compra = 'un';
update public.produto_mercado set unidade_compra = 'caixa', quantidade_embalagem = 1 where nome ilike 'Filtro de caf%' and unidade_compra = 'un';
update public.produto_mercado set consumo_diario = 0.020, estoque_minimo = 0.200, quantidade_embalagem = 0.370 where nome = 'Nescau' and consumo_diario = 0 and estoque_minimo = 0.500;
update public.produto_mercado set consumo_diario = 0.015 where nome = 'Manteiga' and consumo_diario = 0;
update public.produto_mercado set unidade_compra = 'un', quantidade_embalagem = 1, preco_medio = 1.02 where nome = 'Banana' and unidade = 'un' and preco_medio is null;

-- Leticia's menu is stored separately; purchase calculations add both portions per ingredient.
update public.produto_mercado set consumo_diario = 0.150, consumo_leticia = 0.150 where nome = 'Leite' and consumo_diario = 0.300 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0.150, consumo_leticia = 0.060 where nome ilike 'Arroz cru (%' and consumo_diario = 0.210 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0.150, consumo_leticia = 0.050 where nome ilike 'Feij%o seco (%' and consumo_diario = 0.200 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0.200, consumo_leticia = 0.080 where nome = 'Vegetais cozidos' and consumo_diario = 0.280 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0.040, consumo_leticia = 0.020 where nome = 'Queijo fatiado' and consumo_diario = 0.060 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 2, consumo_leticia = 1 where nome = 'Ovos' and consumo_diario = 3 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0, consumo_leticia = 0.020 where nome = 'Nescau' and consumo_diario = 0.020 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0, consumo_leticia = 0.060 where nome = 'Tapioca' and consumo_diario = 0.030 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0, consumo_leticia = 1 where nome = 'Iogurte tipo Danone' and consumo_diario = 1 and consumo_leticia = 0;
update public.produto_mercado set consumo_diario = 0, consumo_leticia = 0.015 where nome = 'Manteiga' and consumo_diario = 0.015 and consumo_leticia = 0;
update public.produto_mercado set consumo_leticia = 0.090 where nome ilike 'Prote%na vari%vel para almo%o%' and consumo_leticia = 0;
update public.produto_mercado set refeicao = null where consumo_diario = 0 and (nome in ('Nescau','Tapioca','Iogurte tipo Danone','Manteiga') or nome ilike 'Prote%na vari%vel para almo%o%');
update public.produto_mercado set refeicao = 'Lanche da tarde' where refeicao = 'Várias refeições' and (nome ilike 'Requeij%o light' or nome in ('Queijo fatiado','Ovos','Alface','Tomate'));
update public.produto_mercado set refeicao_leticia = 'Café da manhã' where refeicao_leticia = 'Várias refeições' and nome = 'Tapioca';
update public.produto_mercado set refeicao_leticia = 'Café da manhã' where refeicao_leticia is null and nome in ('Leite','Nescau','Queijo fatiado','Ovos');
update public.produto_mercado set refeicao_leticia = 'Café da manhã' where refeicao_leticia is null and nome = 'Tapioca';
update public.produto_mercado set refeicao_leticia = 'Almoço' where refeicao_leticia is null and (nome ilike 'Arroz cru (%' or nome ilike 'Feij%o seco (%' or nome = 'Vegetais cozidos' or nome ilike 'Prote%na vari%vel para almo%o%');
update public.produto_mercado set refeicao_leticia = 'Jantar' where refeicao_leticia is null and nome in ('Iogurte tipo Danone','Manteiga');


-- The saved menu weights for these existing dishes are cooked; the menu can switch each person to raw.
update public.produto_mercado set base_peso = 'cozido' where grupo_mercado = 'bolsao' and fator_preparo <> 1 and consumo_diario > 0;
update public.produto_mercado set base_peso_leticia = 'cozido' where grupo_mercado = 'bolsao' and fator_preparo <> 1 and consumo_leticia > 0;

-- Fixed household sections; all other products stay in the manual pool.
update public.produto_mercado set grupo_mercado = 'cardapio' where grupo_mercado = 'bolsao' and (consumo_diario > 0 or consumo_leticia > 0 or refeicao is not null or refeicao_leticia is not null);
update public.produto_mercado set grupo_mercado = 'temperos' where grupo_mercado = 'bolsao' and categoria ilike 'Temperos%';
update public.produto_mercado set grupo_mercado = 'higiene' where grupo_mercado = 'bolsao' and categoria ilike 'Higiene%';
update public.produto_mercado set grupo_mercado = 'limpeza' where grupo_mercado = 'bolsao' and categoria ilike 'Limpeza%';

insert into public.preparo_mercado (nome, vezes_semana)
select U&'Feij\00E3o com legumes e calabresa', 0
where not exists (select 1 from public.preparo_mercado where lower(nome) = lower(U&'Feij\00E3o com legumes e calabresa'));

update public.preparo_mercado set ativo = false where nome <> 'Itens para preparo' and ativo = true;
insert into public.preparo_mercado (nome, vezes_semana)
select 'Itens para preparo', 1
where not exists (select 1 from public.preparo_mercado where nome = 'Itens para preparo');
