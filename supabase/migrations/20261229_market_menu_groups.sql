begin;

alter table public.item_cardapio_mercado
  drop constraint if exists item_cardapio_mercado_tipo_refeicao_check,
  drop constraint if exists item_cardapio_mercado_pessoa_check,
  drop constraint if exists item_cardapio_mercado_quantidade_check;

alter table public.item_cardapio_mercado
  add constraint item_cardapio_mercado_tipo_refeicao_check
    check (tipo_refeicao in (
      'Café da manhã', 'Almoço', 'Lanche', 'Jantar',
      'Higiene', 'Limpeza', 'Utensílios'
    )),
  add constraint item_cardapio_mercado_pessoa_check
    check (pessoa in ('eu', 'leticia', 'casa')),
  add constraint item_cardapio_mercado_quantidade_check
    check (quantidade >= 0);

commit;
