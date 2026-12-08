-- Mochila: cantidad de cada objeto que lleva el jugador en su partida.
-- El catálogo de objetos vive en el código (src/battle/items.ts); aquí solo se guardan las cantidades.
create table public.save_items (
  save_id uuid not null references public.saves (id) on delete cascade,
  item_id text not null,
  quantity integer not null default 0 check (quantity >= 0),
  primary key (save_id, item_id)
);

alter table public.save_items enable row level security;

create policy "mochila propia" on public.save_items
  for all
  using (exists (select 1 from public.saves s where s.id = save_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.saves s where s.id = save_id and s.user_id = auth.uid()));

grant select, insert, update, delete on public.save_items to authenticated;
