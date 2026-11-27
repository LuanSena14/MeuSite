begin;

alter table orcamento_financeiro
  add column if not exists vigencia_ate date;

update orcamento_financeiro o
set vigencia_ate = date '2026-11-30'
from codigo_financa c
where o.cd_financa = c.id
  and lower(c.nome) in ('dryer', 'netflix');

update codigo_financa apple
set nome = 'Icloud'
from codigo_financa subscription
where apple.cd_pai = subscription.id
  and lower(subscription.nome) = 'subscription'
  and lower(apple.nome) = 'apple'
  and not exists (
    select 1
    from codigo_financa existing
    where existing.cd_pai = subscription.id
      and lower(existing.nome) = 'icloud'
  );

insert into codigo_financa (nome, cd_pai)
select 'Apple TV', subscription.id
from codigo_financa subscription
where lower(subscription.nome) = 'subscription'
  and not exists (
    select 1
    from codigo_financa existing
    where existing.cd_pai = subscription.id
      and lower(existing.nome) = 'apple tv'
  );

do $$
declare
  missing_categories text;
begin
  select string_agg(requested.nome, ', ')
  into missing_categories
  from (values
    ('Salario'), ('Consorcio'), ('Contabilizei'), ('Gym'), ('Previdencia'),
    ('Market'), ('Energy'), ('INSS'), ('WeVets Lici'), ('Gas'),
    ('Bilhete Unico'), ('Health Plan'), ('Internet'), ('Hair Cut'),
    ('Date'), ('Free Will'), ('Fut'), ('Apple TV'), ('Icloud'),
    ('YT Premium'), ('Seguro Cartao'), ('Investimento')
  ) as requested(nome)
  where not exists (
    select 1
    from codigo_financa c
    where lower(c.nome) = lower(requested.nome)
  );

  if missing_categories is not null then
    raise exception 'Categorias não encontradas para orçamento: %', missing_categories;
  end if;
end $$;

with requested(category_name, amount) as (
  values
    ('Salario', 9200::double precision),
    ('Consorcio', 1712),
    ('Contabilizei', 656),
    ('Gym', 366),
    ('Previdencia', 491),
    ('Market', 300),
    ('Energy', 250),
    ('INSS', 195),
    ('WeVets Lici', 187),
    ('Gas', 150),
    ('Bilhete Unico', 100),
    ('Health Plan', 150),
    ('Internet', 103),
    ('Hair Cut', 80),
    ('Date', 300),
    ('Free Will', 300),
    ('Fut', 200),
    ('Apple TV', 35),
    ('Icloud', 6),
    ('YT Premium', 54),
    ('Seguro Cartao', 10),
    ('Investimento', 2500)
)
update orcamento_financeiro o
set valor_orcado = requested.amount
from requested
join codigo_financa c on lower(c.nome) = lower(requested.category_name)
where o.cd_financa = c.id
  and o.ano = 2026
  and o.mes = 11;

with requested(category_name, amount) as (
  values
    ('Salario', 9200::double precision),
    ('Consorcio', 1712),
    ('Contabilizei', 656),
    ('Gym', 366),
    ('Previdencia', 491),
    ('Market', 300),
    ('Energy', 250),
    ('INSS', 195),
    ('WeVets Lici', 187),
    ('Gas', 150),
    ('Bilhete Unico', 100),
    ('Health Plan', 150),
    ('Internet', 103),
    ('Hair Cut', 80),
    ('Date', 300),
    ('Free Will', 300),
    ('Fut', 200),
    ('Apple TV', 35),
    ('Icloud', 6),
    ('YT Premium', 54),
    ('Seguro Cartao', 10),
    ('Investimento', 2500)
)
insert into orcamento_financeiro (ano, mes, cd_financa, valor_orcado, forma_pagamento)
select
  2026,
  11,
  c.id,
  requested.amount,
  (
    select previous.forma_pagamento
    from orcamento_financeiro previous
    where previous.cd_financa = c.id
    order by previous.ano desc, coalesce(previous.mes, 0) desc
    limit 1
  )
from requested
join codigo_financa c on lower(c.nome) = lower(requested.category_name)
where not exists (
  select 1
  from orcamento_financeiro existing
  where existing.ano = 2026
    and existing.mes = 11
    and existing.cd_financa = c.id
);

commit;