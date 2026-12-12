-- Capítulo 3 (1/n): el Camino de Escarcha, entre la Aldea de Ceniza y el Paso de los Vigías.
--  · Zona nueva `camino`, que se abre con el final del capítulo 2 (`chapter2_done`).
--  · Niveles salvajes ajustables desde el panel (wild.camino.min / max).
--  · Salvajes temáticos por zona: `wild_zone_pools` limita las especies por tipo y por fuerza total. Las zonas sin fila
--    siguen usando el conjunto general.

insert into public.game_zones (id, requires_flag) values ('camino', 'chapter2_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.camino.min', 8, 1, 100, true),
  ('wild.camino.max', 11, 1, 100, true);

create table public.wild_zone_pools (
  zone_id   text primary key references public.game_zones (id),
  types     text[] not null check (cardinality(types) > 0),
  max_total integer not null check (max_total between 100 and 800)
);
alter table public.wild_zone_pools enable row level security;
revoke all on public.wild_zone_pools from anon, authenticated;

-- Hielo y voladores, sin las especies base más fuertes (Lapras, Aerodáctilo, Scyther, Skarmory…).
insert into public.wild_zone_pools (zone_id, types, max_total) values ('camino', array['ice', 'flying'], 400);

create or replace function public.start_wild_encounter(p_save uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.saves;
  lo integer;
  hi integer;
  pool integer[];
  zp public.wild_zone_pools;
  roll double precision := random();
  cnt integer := case when roll < 0.55 then 1 when roll < 0.9 then 2 else 3 end;
  enemies jsonb := '[]'::jsonb;
  sp integer;
  lv integer;
  tid uuid;
begin
  perform public.assert_save_owner(p_save);
  select * into s from public.saves where id = p_save;
  if not exists (select 1 from public.game_setting_defaults where key = 'wild.' || s.zone_id || '.min') then
    raise exception 'Esta zona no tiene encuentros salvajes';
  end if;
  lo := least(public.setting('wild.' || s.zone_id || '.min'), public.setting('wild.' || s.zone_id || '.max'))::integer;
  hi := greatest(public.setting('wild.' || s.zone_id || '.min'), public.setting('wild.' || s.zone_id || '.max'))::integer;

  select * into zp from public.wild_zone_pools where zone_id = s.zone_id;
  if found then
    select array_agg(id) into pool from public.species
     where evolution_stage = 1 and id <= 386 and not is_legendary and not is_mythical
       and types && zp.types and (hp + attack + defense + sp_attack + sp_defense + speed) <= zp.max_total;
  else
    select array_agg(id) into pool from public.species
     where evolution_stage = 1 and id <= 386 and not is_legendary and not is_mythical;
  end if;
  if pool is null or cardinality(pool) = 0 then raise exception 'Esta zona no tiene Pokémon salvajes disponibles'; end if;

  for i in 1..cnt loop
    sp := pool[1 + floor(random() * cardinality(pool))::integer];
    lv := lo + floor(random() * (hi - lo + 1))::integer;
    enemies := enemies || jsonb_build_array(jsonb_build_object('species_id', sp, 'level', lv));
  end loop;

  delete from public.battle_tickets where save_id = p_save and claimed_at is null;
  delete from public.battle_tickets where save_id = p_save and claimed_at < now() - interval '1 day';
  insert into public.battle_tickets (save_id, kind, enemies) values (p_save, 'wild', enemies) returning id into tid;
  return jsonb_build_object('ticket', tid, 'enemies', enemies);
end;
$$;
revoke execute on function public.start_wild_encounter(uuid) from public, anon;
grant execute on function public.start_wild_encounter(uuid) to authenticated;
