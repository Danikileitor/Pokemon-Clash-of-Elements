-- Reglas de progreso en el servidor (4/n): objetos, curandera y evolución.
--  · item_defs: qué hace cada objeto (espejo de src/battle/items.ts; una prueba comprueba que coinciden).
--  · ensure_bag: el kit inicial de una partida sin mochila.
--  · use_item: usar una poción, antídoto, cura total o revivir sobre un miembro del equipo (menú de equipo).
--  · equip_item: equipar / quitar un objeto (el anterior vuelve a la mochila).
--  · heal_party: la curandera.
--  · evolve_member: evolucionar con las mismas reglas que el juego (nivel, amistad, piedra o Cable Enlace).

create table public.item_defs (
  id     text primary key,
  kind   text not null check (kind in ('heal', 'cure', 'revive', 'held', 'evolve')),
  amount integer not null default 0,
  cures  text
);
alter table public.item_defs enable row level security;
revoke all on public.item_defs from anon, authenticated;

insert into public.item_defs (id, kind, amount, cures) values
  ('potion', 'heal', 20, null),
  ('super-potion', 'heal', 60, null),
  ('antidote', 'cure', 0, 'poison'),
  ('full-heal', 'cure', 0, 'all'),
  ('revive', 'revive', 50, null),
  ('leftovers', 'held', 0, null),
  ('oran-berry', 'held', 0, null),
  ('fire-stone', 'evolve', 0, null),
  ('water-stone', 'evolve', 0, null),
  ('thunder-stone', 'evolve', 0, null),
  ('leaf-stone', 'evolve', 0, null),
  ('moon-stone', 'evolve', 0, null),
  ('sun-stone', 'evolve', 0, null),
  ('shiny-stone', 'evolve', 0, null),
  ('dusk-stone', 'evolve', 0, null),
  ('dawn-stone', 'evolve', 0, null),
  ('ice-stone', 'evolve', 0, null),
  ('link-cable', 'evolve', 0, null);

-- Comprueba que el miembro es del usuario que llama y lo devuelve bloqueado.
create or replace function public.owned_member(p_member uuid)
returns public.party_members
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
begin
  select pm.* into m from public.party_members pm join public.saves s on s.id = pm.save_id
   where pm.id = p_member and s.user_id = auth.uid() for update of pm;
  if not found then raise exception 'Miembro del equipo no encontrado'; end if;
  return m;
end;
$$;

-- Mochila inicial: solo si la partida aún no tiene ningún objeto.
create or replace function public.ensure_bag(p_save uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_save_owner(p_save);
  perform 1 from public.saves where id = p_save for update;
  if not exists (select 1 from public.save_items where save_id = p_save) then
    insert into public.save_items (save_id, item_id, quantity) values
      (p_save, 'potion', 5), (p_save, 'super-potion', 2), (p_save, 'antidote', 3), (p_save, 'full-heal', 2),
      (p_save, 'revive', 1), (p_save, 'oran-berry', 2), (p_save, 'leftovers', 1);
  end if;
end;
$$;

-- Usar un objeto sobre un miembro: {"hp": 40, "status": null, "quantity": 4}
create or replace function public.use_item(p_member uuid, p_item text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
  d public.item_defs;
  max_hp integer;
  new_hp integer;
  new_status text;
begin
  m := public.owned_member(p_member);
  select * into d from public.item_defs where id = p_item and kind in ('heal', 'cure', 'revive');
  if not found then raise exception 'Ese objeto no se puede usar así'; end if;
  if public.bag_qty(m.save_id, p_item) < 1 then raise exception 'No te quedan de esos'; end if;

  max_hp := public.calc_max_hp(m.species_id, m.level);
  new_hp := least(coalesce(m.current_hp, max_hp), max_hp);
  new_status := m.status;
  if d.kind = 'revive' and new_hp = 0 then
    new_hp := greatest(1, floor(max_hp * d.amount / 100.0)::integer);
    new_status := null;
  elsif d.kind = 'heal' and new_hp > 0 and new_hp < max_hp then
    new_hp := least(max_hp, new_hp + d.amount);
  elsif d.kind = 'cure' and new_hp > 0 and new_status is not null and (d.cures = 'all' or d.cures = new_status) then
    new_status := null;
  else
    raise exception 'Este objeto no tiene efecto ahora';
  end if;

  update public.party_members set current_hp = new_hp, status = new_status where id = m.id;
  return jsonb_build_object('hp', new_hp, 'status', new_status, 'quantity', public.bag_add(m.save_id, p_item, -1));
end;
$$;

-- Equipar (o quitar con null). Devuelve el objeto equipado y las cantidades nuevas que cambian.
create or replace function public.equip_item(p_member uuid, p_item text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
  items jsonb := '{}'::jsonb;
begin
  m := public.owned_member(p_member);
  if p_item is not null then
    if not exists (select 1 from public.item_defs where id = p_item and kind = 'held') then raise exception 'Ese objeto no se puede equipar'; end if;
    if p_item is not distinct from m.held_item then return jsonb_build_object('held_item', m.held_item, 'items', items); end if;
    if public.bag_qty(m.save_id, p_item) < 1 then raise exception 'No te quedan de esos'; end if;
  end if;
  if m.held_item is not null then
    items := items || jsonb_build_object(m.held_item, public.bag_add(m.save_id, m.held_item, 1));
  end if;
  if p_item is not null then
    items := items || jsonb_build_object(p_item, public.bag_add(m.save_id, p_item, -1));
  end if;
  update public.party_members set held_item = p_item where id = m.id;
  return jsonb_build_object('held_item', p_item, 'items', items);
end;
$$;

-- La curandera: PS al máximo y sin estados para todo el equipo. Devuelve a cuántos curó.
create or replace function public.heal_party(p_save uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  perform public.assert_save_owner(p_save);
  update public.party_members
     set current_hp = public.calc_max_hp(species_id, level), status = null
   where save_id = p_save
     and (current_hp < public.calc_max_hp(species_id, level) or status is not null);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Evolucionar. Sin objeto: por nivel o por amistad. Con objeto: la piedra que pide la especie o el Cable Enlace
-- (por intercambio); el objeto se gasta. Conserva mote, nivel y experiencia; los PS máximos que gana se suman.
create or replace function public.evolve_member(p_member uuid, p_to integer, p_item text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
  s public.species;
  old_max integer;
  new_max integer;
  new_hp integer;
  allowed boolean;
  items jsonb := '{}'::jsonb;
begin
  m := public.owned_member(p_member);
  select * into s from public.species where id = p_to and evolves_from = m.species_id;
  if not found then raise exception 'Esa evolución no es posible'; end if;
  if m.current_hp <= 0 then raise exception 'Un Pokémon debilitado no puede evolucionar'; end if;

  if p_item is null then
    allowed := (s.evolution_method = 'level' and s.evolution_level is not null and s.evolution_level <= m.level)
            or (s.evolution_method = 'friendship' and m.friendship >= public.setting('friendship.to_evolve'));
  else
    allowed := (s.evolution_method = 'item' and s.evolution_item = p_item)
            or (s.evolution_method = 'trade' and p_item = 'link-cable');
    if allowed and public.bag_qty(m.save_id, p_item) < 1 then raise exception 'No te quedan de esos'; end if;
  end if;
  if not allowed then raise exception 'Esa evolución no es posible'; end if;

  old_max := public.calc_max_hp(m.species_id, m.level);
  new_max := public.calc_max_hp(p_to, m.level);
  new_hp := least(new_max, m.current_hp + greatest(0, new_max - old_max));
  update public.party_members set species_id = p_to, current_hp = new_hp where id = m.id;
  if p_item is not null then
    items := jsonb_build_object(p_item, public.bag_add(m.save_id, p_item, -1));
  end if;
  return jsonb_build_object('species_id', p_to, 'hp', new_hp, 'items', items);
end;
$$;

revoke execute on function public.owned_member(uuid) from public, anon, authenticated;
revoke execute on function public.ensure_bag(uuid), public.use_item(uuid, text), public.equip_item(uuid, text),
  public.heal_party(uuid), public.evolve_member(uuid, integer, text) from public, anon;
grant execute on function public.ensure_bag(uuid), public.use_item(uuid, text), public.equip_item(uuid, text),
  public.heal_party(uuid), public.evolve_member(uuid, integer, text) to authenticated;
