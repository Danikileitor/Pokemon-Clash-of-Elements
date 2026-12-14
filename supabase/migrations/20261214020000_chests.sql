-- Cofres del mundo: el servidor decide qué da cada uno y que se abra una sola vez por partida y solo en su zona.
--  · chests: cada cofre (id único en todo el juego), su zona y su contenido [{"item": "potion", "qty": 2}].
--  · save_chests: qué cofres ha abierto cada partida.
--  · open_chest(partida, cofre): comprueba, marca y reparte el contenido en la mochila. Devuelve los objetos.
create table public.chests (
  id      text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  zone_id text not null references public.game_zones (id),
  items   jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 6)
);
alter table public.chests enable row level security;
revoke all on public.chests from anon, authenticated;

-- Cada objeto del cofre debe existir (en la tienda o en los objetos con efecto) y la cantidad ser razonable.
create or replace function public.check_chest_items()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  i jsonb;
  it text;
begin
  for i in select * from jsonb_array_elements(new.items) loop
    if jsonb_typeof(i) <> 'object' or (select count(*) from jsonb_object_keys(i)) <> 2 or not (i ? 'item' and i ? 'qty') then
      raise exception 'Cofre %: cada objeto es {"item", "qty"}', new.id;
    end if;
    it := i ->> 'item';
    -- Objeto con efecto, objeto de tienda o material de un tipo (mat-<tipo>)
    if not exists (select 1 from public.item_defs where id = it)
       and not exists (select 1 from public.shop_items where item_id = it)
       and it !~ '^mat-(normal|fire|water|electric|grass|ice|fighting|poison|ground|flying|psychic|bug|rock|ghost|dragon|dark|steel|fairy)$' then
      raise exception 'Cofre %: objeto desconocido «%»', new.id, it;
    end if;
    if jsonb_typeof(i -> 'qty') <> 'number' or (i ->> 'qty')::integer not between 1 and 20 then
      raise exception 'Cofre %: la cantidad va de 1 a 20', new.id;
    end if;
  end loop;
  return new;
end;
$$;
create trigger chests_check_items before insert or update on public.chests
  for each row execute function public.check_chest_items();

create table public.save_chests (
  save_id   uuid not null references public.saves (id) on delete cascade,
  chest_id  text not null references public.chests (id) on delete cascade,
  opened_at timestamptz not null default now(),
  primary key (save_id, chest_id)
);
alter table public.save_chests enable row level security;
revoke all on public.save_chests from anon;
-- El jugador solo puede leer sus cofres abiertos; escribir lo permite únicamente la política del panel de administrador (RLS).
grant select, insert, update, delete on public.save_chests to authenticated;
create policy "ver mis cofres abiertos" on public.save_chests for select to authenticated
  using (exists (select 1 from public.saves s where s.id = save_chests.save_id and s.user_id = auth.uid()));
create policy "admin: cofres abiertos" on public.save_chests for all to authenticated
  using (public.admin_panel_request()) with check (public.admin_panel_request());

create or replace function public.open_chest(p_save uuid, p_chest text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.chests;
  here text;
  i jsonb;
begin
  perform public.assert_save_owner(p_save);
  select * into c from public.chests where id = p_chest;
  if not found then raise exception 'Cofre desconocido'; end if;
  select zone_id into here from public.saves where id = p_save;
  if here is distinct from c.zone_id then raise exception 'Ese cofre no está aquí'; end if;
  insert into public.save_chests (save_id, chest_id) values (p_save, p_chest) on conflict do nothing;
  if not found then raise exception 'Este cofre ya está abierto'; end if;
  for i in select * from jsonb_array_elements(c.items) loop
    perform public.bag_add(p_save, i ->> 'item', (i ->> 'qty')::integer);
  end loop;
  return c.items;
end;
$$;
revoke execute on function public.open_chest(uuid, text) from public, anon;
grant execute on function public.open_chest(uuid, text) to authenticated;
