-- Reglas de progreso en el servidor (5/n): equipo, historia, zona y partida nueva. Cierre de escrituras directas.
-- Después de esta migración el navegador ya NO puede escribir directamente en saves, party_members ni save_items
-- (solo leer lo suyo): todo pasa por funciones del servidor que validan cada cambio. El panel de administrador sigue
-- escribiendo con sus políticas propias (cabecera x-admin-panel, ver 20261211230000).

-- ---------- Historia: qué banderas existen y qué necesita cada una ----------
-- Espejo de las banderas de src/story/*.ts. Una bandera nueva de la historia necesita una fila nueva aquí.
create table public.story_flag_defs (
  flag     text primary key check (flag ~ '^[a-z0-9_]{1,40}$'),
  requires text[] not null default '{}'
);
alter table public.story_flag_defs enable row level security;
revoke all on public.story_flag_defs from anon, authenticated;

insert into public.story_flag_defs (flag, requires) values
  ('prologue_done', '{}'),
  ('met_aska', '{prologue_done}'),
  ('met_boreal', '{met_aska}'),
  ('circle_reached', '{met_aska}'),
  ('chapter1_done', '{circle_reached}'),
  ('met_garra', '{}'),
  ('met_savia', '{}'),
  ('met_brasa', '{circle_reached}'),
  ('lumen_duel_done', '{circle_reached}'),
  ('ardan_spoke', '{lumen_duel_done}'),
  ('altar_done', '{ardan_spoke}'),
  ('chapter2_done', '{altar_done}'),
  ('met_ambar', '{circle_reached}');

-- Zonas del mapa y la bandera que abre el camino hasta ellas (espejo de src/world/zones.ts).
create table public.game_zones (
  id            text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  requires_flag text references public.story_flag_defs (flag)
);
alter table public.game_zones enable row level security;
revoke all on public.game_zones from anon, authenticated;
insert into public.game_zones (id, requires_flag) values ('meadow', null), ('sendero', 'circle_reached'), ('aldea', 'circle_reached');

-- Marca una bandera de la historia: solo las que existen y solo si ya se cumplen sus requisitos.
create or replace function public.set_story_flag(p_save uuid, p_flag text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.story_flag_defs;
  flags jsonb;
  req text;
begin
  perform public.assert_save_owner(p_save);
  select * into d from public.story_flag_defs where flag = p_flag;
  if not found then raise exception 'Bandera de historia desconocida'; end if;
  select coalesce(story_flags, '{}'::jsonb) into flags from public.saves where id = p_save for update;
  if (flags ->> p_flag)::boolean is not true then
    foreach req in array d.requires loop
      if (flags ->> req)::boolean is not true then raise exception 'Todavía no puedes avanzar en la historia así'; end if;
    end loop;
    flags := jsonb_set(flags, array[p_flag], 'true'::jsonb);
    update public.saves set story_flags = flags where id = p_save;
  end if;
  return flags;
end;
$$;

-- Viajar a una zona: solo si la bandera que abre el camino ya está.
create or replace function public.set_zone(p_save uuid, p_zone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  z public.game_zones;
  flags jsonb;
begin
  perform public.assert_save_owner(p_save);
  select * into z from public.game_zones where id = p_zone;
  if not found then raise exception 'Zona desconocida'; end if;
  select coalesce(story_flags, '{}'::jsonb) into flags from public.saves where id = p_save for update;
  if z.requires_flag is not null and (flags ->> z.requires_flag)::boolean is not true then
    raise exception 'Todavía no puedes ir a esa zona';
  end if;
  update public.saves set zone_id = p_zone where id = p_save;
end;
$$;

-- ---------- Partida nueva ----------
-- El nombre sale del perfil (no se acepta uno cualquiera) y el inicial debe ser uno de los candidatos.
create or replace function public.create_game(p_starter integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  pname text;
  sid uuid;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  if not exists (select 1 from public.starter_candidates where id = p_starter) then raise exception 'Ese Pokémon no se puede elegir como inicial'; end if;
  if (select count(*) from public.saves where user_id = uid) >= 10 then raise exception 'Has alcanzado el máximo de partidas'; end if;
  select username into pname from public.profiles where id = uid;
  insert into public.saves (user_id, player_name, starter_species_id)
  values (uid, coalesce(pname, 'Entrenador'), p_starter) returning id into sid;
  insert into public.party_members (save_id, slot, species_id, level, exp, current_hp, friendship, is_starter)
  values (sid, 0, p_starter, 5, public.exp_for_level(5), public.calc_max_hp(p_starter, 5), public.setting('friendship.start')::integer, true);
  return jsonb_build_object('id', sid, 'zone_id', 'meadow');
end;
$$;

-- ---------- Equipo ----------
-- Mote: sin caracteres de control, espacios colapsados, 16 letras como máximo; vacío = vuelve al nombre de la especie.
create or replace function public.rename_member(p_member uuid, p_nickname text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
  clean text;
begin
  m := public.owned_member(p_member);
  clean := btrim(left(btrim(regexp_replace(regexp_replace(coalesce(p_nickname, ''), '[\x01-\x1f\x7f]', '', 'g'), '\s+', ' ', 'g')), 16));
  update public.party_members set nickname = nullif(clean, '') where id = m.id;
  return nullif(clean, '');
end;
$$;

-- Orden elegido de los movimientos: solo ids de movimientos que existen, sin repetir.
create or replace function public.set_move_order(p_member uuid, p_order integer[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
begin
  m := public.owned_member(p_member);
  if p_order is null or cardinality(p_order) = 0 then
    update public.party_members set move_order = null where id = m.id;
    return;
  end if;
  if cardinality(p_order) > 8 or (select count(distinct x) from unnest(p_order) x) <> cardinality(p_order)
     or exists (select 1 from unnest(p_order) x where not exists (select 1 from public.moves mv where mv.id = x)) then
    raise exception 'Orden de movimientos no válido';
  end if;
  update public.party_members set move_order = p_order where id = m.id;
end;
$$;

-- Intercambiar dos miembros de hueco (los dos deben ser del mismo jugador).
create or replace function public.swap_party_slots(a uuid, b uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ma public.party_members;
  mb public.party_members;
begin
  ma := public.owned_member(a);
  mb := public.owned_member(b);
  if ma.save_id <> mb.save_id then raise exception 'Los dos miembros deben ser de la misma partida'; end if;
  update public.party_members set slot = case id when a then mb.slot else ma.slot end where id in (a, b);
end;
$$;

-- Liberar: no el inicial, no los de la historia, no el último; su objeto vuelve a la mochila y los huecos se recolocan.
create or replace function public.release_party_member(p_member uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.party_members;
  total integer;
begin
  m := public.owned_member(p_member);
  if m.is_starter then raise exception 'El Pokémon inicial no se puede liberar'; end if;
  if m.story_locked then raise exception 'Este Pokémon es importante para la historia y no se puede liberar'; end if;
  select count(*) into total from public.party_members where save_id = m.save_id;
  if total <= 1 then raise exception 'No puedes liberar a tu último Pokémon'; end if;
  if m.held_item is not null then
    perform public.bag_add(m.save_id, m.held_item, 1);
  end if;
  delete from public.party_members where id = p_member;
  update public.party_members set slot = slot - 1 where save_id = m.save_id and slot > m.slot;
end;
$$;

revoke execute on function public.set_story_flag(uuid, text), public.set_zone(uuid, text), public.create_game(integer),
  public.rename_member(uuid, text), public.set_move_order(uuid, integer[]), public.swap_party_slots(uuid, uuid),
  public.release_party_member(uuid) from public, anon;
grant execute on function public.set_story_flag(uuid, text), public.set_zone(uuid, text), public.create_game(integer),
  public.rename_member(uuid, text), public.set_move_order(uuid, integer[]), public.swap_party_slots(uuid, uuid),
  public.release_party_member(uuid) to authenticated;

-- ---------- Cierre: el jugador solo puede LEER lo suyo ----------
drop policy "partidas propias" on public.saves;
drop policy "equipo propio" on public.party_members;
drop policy "mochila propia" on public.save_items;

create policy "partidas propias: leer" on public.saves for select to authenticated using (user_id = auth.uid());
create policy "equipo propio: leer" on public.party_members for select to authenticated
  using (exists (select 1 from public.saves s where s.id = party_members.save_id and s.user_id = auth.uid()));
create policy "mochila propia: leer" on public.save_items for select to authenticated
  using (exists (select 1 from public.saves s where s.id = save_items.save_id and s.user_id = auth.uid()));

-- Y por si acaso, sin permisos de escritura de tabla para el jugador: las políticas del panel de administrador
-- (admin_panel_request) siguen valiendo porque se evalúan con el rol authenticated, así que se conserva solo INSERT/UPDATE/DELETE
-- a través de ellas; un jugador normal no cumple ninguna política de escritura.
