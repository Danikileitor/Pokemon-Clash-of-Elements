-- Postjuego (1/2): reclutar a los Guardianes. Cada uno propone una Prueba de Confianza (un duelo de jefe de nivel 50,
-- de reintento ilimitado) y, si la superas, se une a tu equipo en nivel 50 como Pokémon de la historia (story_locked:
-- no se puede liberar). Solo tras el final del juego y una sola vez por Guardián.
--  · recruited_<g>: ya se ha unido (lo marca la propia función).
--  · recruit_guardian exige game_complete, haber ganado el duelo trust_<g> (save_duels) y no haberlo reclutado.

insert into public.duels (id, enemies) values
  ('trust_moltres', '[{"species_id":146,"level":50,"moves":["flamethrower","air-slash","heat-wave","roost"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('trust_entei', '[{"species_id":244,"level":50,"moves":["sacred-fire","extreme-speed","stone-edge","crunch"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('trust_articuno', '[{"species_id":144,"level":50,"moves":["ice-beam","blizzard","air-slash","roost"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('trust_suicune', '[{"species_id":245,"level":50,"moves":["surf","ice-beam","scald","rain-dance"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('trust_zapdos', '[{"species_id":145,"level":50,"moves":["thunder","thunderbolt","drill-peck","roost"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('trust_raikou', '[{"species_id":243,"level":50,"moves":["thunderbolt","crunch","shadow-ball","extrasensory"],"ability":"pressure","held_item":"leftovers","boss":true}]');

insert into public.story_flag_defs (flag, requires) values
  ('recruited_moltres', '{trust_moltres}'),
  ('recruited_entei', '{trust_entei}'),
  ('recruited_articuno', '{trust_articuno}'),
  ('recruited_suicune', '{trust_suicune}'),
  ('recruited_zapdos', '{trust_zapdos}'),
  ('recruited_raikou', '{trust_raikou}');

create or replace function public.recruit_guardian(p_save uuid, p_guardian text, p_release uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  sp integer;
  flags jsonb;
  total integer;
  r public.party_members;
  free_slot integer;
  new_id uuid;
begin
  perform public.assert_save_owner(p_save);
  sp := case p_guardian when 'moltres' then 146 when 'entei' then 244 when 'articuno' then 144
                        when 'suicune' then 245 when 'zapdos' then 145 when 'raikou' then 243 end;
  if sp is null then raise exception 'Guardián desconocido'; end if;

  select coalesce(story_flags, '{}'::jsonb) into flags from public.saves where id = p_save for update;
  if (flags ->> 'game_complete')::boolean is not true then raise exception 'Todavía no puedes reclutar a un Guardián'; end if;
  if not exists (select 1 from public.save_duels where save_id = p_save and duel_id = 'trust_' || p_guardian) then
    raise exception 'Primero tiene que confiar en ti: supera su Prueba de Confianza';
  end if;
  if (flags ->> ('recruited_' || p_guardian))::boolean is true then raise exception 'Este Guardián ya se ha unido a ti'; end if;

  select count(*) into total from public.party_members where save_id = p_save;
  if total >= 8 then
    if p_release is null then raise exception 'El equipo está completo: elige a quién liberar'; end if;
    select * into r from public.party_members where id = p_release and save_id = p_save;
    if not found then raise exception 'Miembro del equipo no válido'; end if;
    if r.is_starter then raise exception 'El Pokémon inicial no se puede liberar'; end if;
    if r.story_locked then raise exception 'Este Pokémon es importante para la historia y no se puede liberar'; end if;
    if r.held_item is not null then
      insert into public.save_items (save_id, item_id, quantity) values (p_save, r.held_item, 1)
      on conflict (save_id, item_id) do update set quantity = public.save_items.quantity + 1;
    end if;
    delete from public.party_members where id = r.id;
    perform public.bump_metric(auth.uid(), 'released', 1);
    update public.party_members set slot = slot - 1 where save_id = p_save and slot > r.slot;
  elsif p_release is not null then
    raise exception 'El equipo no está completo';
  end if;

  select min(g) into free_slot from generate_series(0, 7) g
   where not exists (select 1 from public.party_members where save_id = p_save and public.party_members.slot = g);
  insert into public.party_members (save_id, slot, species_id, level, exp, current_hp, friendship, story_locked)
  values (p_save, free_slot, sp, 50, public.exp_for_level(50), public.calc_max_hp(sp, 50), public.setting('friendship.start')::integer, true)
  returning id into new_id;

  update public.saves set story_flags = jsonb_set(coalesce(story_flags, '{}'::jsonb), array['recruited_' || p_guardian], 'true'::jsonb) where id = p_save;
  perform public.bump_metric(auth.uid(), 'recruited', 1);
  return jsonb_build_object('id', new_id, 'slot', free_slot);
end;
$$;

revoke execute on function public.recruit_guardian(uuid, text, uuid) from public, anon;
grant execute on function public.recruit_guardian(uuid, text, uuid) to authenticated;
