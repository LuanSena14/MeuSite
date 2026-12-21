-- Corrige o acesso público usado pelo frontend para compras parceladas.
-- Execute este arquivo no SQL Editor do projeto Supabase.

alter table public.compra_parcelada enable row level security;
alter table public.parcela_compra enable row level security;

drop policy if exists "public_full_access" on public.compra_parcelada;
create policy "public_full_access"
  on public.compra_parcelada
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "public_full_access" on public.parcela_compra;
create policy "public_full_access"
  on public.parcela_compra
  to anon, authenticated
  using (true)
  with check (true);
