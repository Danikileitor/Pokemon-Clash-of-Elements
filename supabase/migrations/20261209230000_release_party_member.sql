-- Liberar Pokémon: marcas de protección y función que lo saca del equipo en una sola transacción.
--  · is_starter: el Pokémon inicial (sigue siéndolo al evolucionar, porque es el mismo miembro).
--  · story_locked: Pokémon unidos por la historia (misiones); no se pueden liberar.
alter table public.party_members
  add column is_starter boolean not null default false,
  add column story_locked boolean not null default false;

-- Partidas ya empezadas: el inicial es el miembro de menor hueco cuya especie es la elegida o una evolución suya.
update public.party_members pm
   set is_starter = true
  from (
    select distinct on (m.save_id) m.id
      from public.party_members m
      join public.saves s on s.id = m.save_id
      join public.species sp on sp.id = m.species_id
      left join public.species p1 on p1.id = sp.evolves_from
     where m.species_id = s.starter_species_id
        or sp.evolves_from = s.starter_species_id
        or p1.evolves_from = s.starter_species_id
     order by m.save_id, m.slot
  ) first_match
 where pm.id = first_match.id;

-- Libera a un miembro: lo borra, devuelve su objeto equipado a la mochila y recoloca los huecos para que no queden
-- vacíos (quien estaba en la reserva puede pasar a los activos). SECURITY INVOKER: la RLS sigue aplicándose.
create or replace function public.release_party_member(p_member uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  m public.party_members;
  total integer;
begin
  select * into m from public.party_members where id = p_member;
  if not found then
    raise exception 'Miembro del equipo no encontrado';
  end if;
  if m.is_starter then
    raise exception 'El Pokémon inicial no se puede liberar';
  end if;
  if m.story_locked then
    raise exception 'Este Pokémon es importante para la historia y no se puede liberar';
  end if;
  select count(*) into total from public.party_members where save_id = m.save_id;
  if total <= 1 then
    raise exception 'No puedes liberar a tu último Pokémon';
  end if;

  if m.held_item is not null then
    insert into public.save_items (save_id, item_id, quantity) values (m.save_id, m.held_item, 1)
    on conflict (save_id, item_id) do update set quantity = public.save_items.quantity + 1;
  end if;

  delete from public.party_members where id = p_member;
  update public.party_members set slot = slot - 1 where save_id = m.save_id and slot > m.slot;
end;
$$;

revoke execute on function public.release_party_member(uuid) from public, anon;
grant execute on function public.release_party_member(uuid) to authenticated;
