begin;

alter table public.item_cardapio_mercado
  drop constraint if exists item_cardapio_mercado_tipo_refeicao_check;

alter table public.item_cardapio_mercado
  add constraint item_cardapio_mercado_tipo_refeicao_check
  check (tipo_refeicao in (
    'Café da manhã', 'Almoço', 'Lanche', 'Jantar',
    'Tempero / preparo', 'Higiene', 'Limpeza', 'Utensílios'
  ));

commit;
