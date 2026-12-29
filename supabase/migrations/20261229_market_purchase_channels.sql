alter table public.produto_mercado
  add column if not exists canal_compra text;

alter table public.produto_mercado
  add column if not exists consumo_medio_dia numeric(12,3);

update public.produto_mercado
set canal_compra = 'Mercado'
where canal_compra is null or btrim(canal_compra) = '';

alter table public.produto_mercado
  alter column canal_compra set default 'Mercado',
  alter column canal_compra set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'produto_mercado_canal_compra_check'
      and conrelid = 'public.produto_mercado'::regclass
  ) then
    alter table public.produto_mercado
      add constraint produto_mercado_canal_compra_check
      check (canal_compra in (
        'Mercado',
        'Farmácia',
        'Loja de produtos naturais',
        'Internet'
      ));
  end if;
end $$;

alter table public.item_lista_mercado
  add column if not exists canal_compra_snapshot text;

update public.item_lista_mercado item
set canal_compra_snapshot = coalesce(product.canal_compra, 'Mercado')
from public.produto_mercado product
where item.produto_id = product.id
  and (item.canal_compra_snapshot is null or btrim(item.canal_compra_snapshot) = '');

update public.item_lista_mercado
set canal_compra_snapshot = 'Mercado'
where canal_compra_snapshot is null or btrim(canal_compra_snapshot) = '';
