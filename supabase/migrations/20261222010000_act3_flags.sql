-- Acto III (1/n): banderas excluyentes, requisitos «alguno de» y banderas de los Ecos Perdidos.
--  · story_flag_defs.excludes: si alguna de esas banderas ya está puesta, esta se rechaza (la elección del
--    capítulo 11 y los finales son caminos que se cierran entre sí).
--  · story_flag_defs.requires_any: hace falta al menos una de esas banderas además de todas las de `requires`.
--  · chests.sets_flag: un cofre especial (Eco Perdido) marca una bandera al abrirse, en la misma transacción.
alter table public.story_flag_defs
  add column excludes     text[] not null default '{}',
  add column requires_any text[] not null default '{}';

alter table public.chests
  add column sets_flag text references public.story_flag_defs (flag);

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
  any_ok boolean := false;
begin
  perform public.assert_save_owner(p_save);
  select * into d from public.story_flag_defs where flag = p_flag;
  if not found then raise exception 'Bandera de historia desconocida'; end if;
  select coalesce(story_flags, '{}'::jsonb) into flags from public.saves where id = p_save for update;
  if (flags ->> p_flag)::boolean is not true then
    foreach req in array d.requires loop
      if (flags ->> req)::boolean is not true then raise exception 'Todavía no puedes avanzar en la historia así'; end if;
    end loop;
    if cardinality(d.requires_any) > 0 then
      foreach req in array d.requires_any loop
        if (flags ->> req)::boolean is true then any_ok := true; end if;
      end loop;
      if not any_ok then raise exception 'Todavía no puedes avanzar en la historia así'; end if;
    end if;
    foreach req in array d.excludes loop
      if (flags ->> req)::boolean is true then raise exception 'Ya has elegido otro camino en la historia'; end if;
    end loop;
    flags := jsonb_set(flags, array[p_flag], 'true'::jsonb);
    update public.saves set story_flags = flags where id = p_save;
    perform public.bump_metric(auth.uid(), 'story_flags', 1);
    if p_flag ~ '^chapter[0-9]+_done$' then perform public.bump_metric(auth.uid(), 'chapters_done', 1); end if;
    if p_flag ~ '^ember_' then perform public.bump_metric(auth.uid(), 'embers', 1); end if;
  end if;
  return flags;
end;
$$;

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
  -- Primero la bandera: si todavía no se puede marcar (por ejemplo un Eco antes de acabar el Acto II), todo se deshace.
  if c.sets_flag is not null then perform public.set_story_flag(p_save, c.sets_flag); end if;
  for i in select * from jsonb_array_elements(c.items) loop
    perform public.bag_add(p_save, i ->> 'item', (i ->> 'qty')::integer);
  end loop;
  perform public.bump_metric(auth.uid(), 'chests_opened', 1);
  return c.items;
end;
$$;

-- Banderas del Acto III. Los requisitos fijos van en `requires`; las alternativas, en `requires_any` más abajo.
insert into public.story_flag_defs (flag, requires) values
  ('grieta_arrived', '{act2_done}'),
  ('choice_impose', '{grieta_arrived}'),
  ('choice_mediate', '{grieta_arrived}'),
  ('choice_listen', '{grieta_arrived}'),
  ('choque_fuego_done', '{grieta_arrived}'),
  ('choque_hielo_done', '{choque_fuego_done}'),
  ('choque_rayo_done', '{choque_hielo_done}'),
  ('choque_tormenta_done', '{choque_rayo_done}'),
  ('chapter11_done', '{choque_tormenta_done}'),
  ('eco_moltres', '{act2_done}'),
  ('eco_entei', '{act2_done}'),
  ('eco_articuno', '{act2_done}'),
  ('eco_suicune', '{act2_done}'),
  ('eco_zapdos', '{act2_done}'),
  ('eco_raikou', '{act2_done}'),
  ('ending_impose', '{chapter11_done,choice_impose}'),
  ('ending_mediate', '{chapter11_done,choice_mediate}'),
  ('ending_listen', '{chapter11_done,choice_listen}'),
  ('ending_seventh', '{chapter11_done,eco_moltres,eco_entei,eco_articuno,eco_suicune,eco_zapdos,eco_raikou}'),
  ('game_complete', '{chapter11_done}'),
  ('trust_moltres', '{game_complete}'),
  ('trust_entei', '{game_complete}'),
  ('trust_articuno', '{game_complete}'),
  ('trust_suicune', '{game_complete}'),
  ('trust_zapdos', '{game_complete}'),
  ('trust_raikou', '{game_complete}');

-- La elección del capítulo 11: una sola, y las demás quedan cerradas.
update public.story_flag_defs set excludes = '{choice_mediate,choice_listen}' where flag = 'choice_impose';
update public.story_flag_defs set excludes = '{choice_impose,choice_listen}' where flag = 'choice_mediate';
update public.story_flag_defs set excludes = '{choice_impose,choice_mediate}' where flag = 'choice_listen';
-- El primer duelo doble exige haber elegido.
update public.story_flag_defs set requires_any = '{choice_impose,choice_mediate,choice_listen}' where flag = 'choque_fuego_done';
-- Los finales: uno solo. El oculto, además, exige haber mediado o escuchado.
update public.story_flag_defs set excludes = '{ending_mediate,ending_listen,ending_seventh}' where flag = 'ending_impose';
update public.story_flag_defs set excludes = '{ending_impose,ending_listen,ending_seventh}' where flag = 'ending_mediate';
update public.story_flag_defs set excludes = '{ending_impose,ending_mediate,ending_seventh}' where flag = 'ending_listen';
update public.story_flag_defs set excludes = '{ending_impose,ending_mediate,ending_listen}', requires_any = '{choice_mediate,choice_listen}' where flag = 'ending_seventh';
update public.story_flag_defs set requires_any = '{ending_impose,ending_mediate,ending_listen,ending_seventh}' where flag = 'game_complete';
