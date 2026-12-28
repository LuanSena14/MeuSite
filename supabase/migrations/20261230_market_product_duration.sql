begin;

alter table public.produto_mercado
  add column if not exists duracao_embalagem_dias integer
  check (duracao_embalagem_dias is null or duracao_embalagem_dias > 0);

commit;
