begin;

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

commit;
