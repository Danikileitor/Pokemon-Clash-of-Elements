-- Combates de jefe: los rivales de un duelo pueden llevar movimientos, habilidad y objeto fijados por el servidor, y una
-- marca `boss`. Cada rival es {"species_id", "level", "moves"?: [slug…], "ability"?: slug, "held_item"?: id, "boss"?: bool}.
-- Un duelo sigue sin huida ni reclutamiento, y su recompensa solo se cobra la primera vez.
create or replace function public.check_duel_enemies()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  e jsonb;
  k text;
  m text;
begin
  for e in select * from jsonb_array_elements(new.enemies) loop
    if jsonb_typeof(e) <> 'object' then raise exception 'Duelo %: rival no válido', new.id; end if;
    for k in select jsonb_object_keys(e) loop
      if k not in ('species_id', 'level', 'moves', 'ability', 'held_item', 'boss') then
        raise exception 'Duelo %: campo desconocido «%»', new.id, k;
      end if;
    end loop;
    if jsonb_typeof(e -> 'species_id') <> 'number' or not exists (select 1 from public.species where id = (e ->> 'species_id')::integer) then
      raise exception 'Duelo %: especie desconocida', new.id;
    end if;
    if jsonb_typeof(e -> 'level') <> 'number' or (e ->> 'level')::integer not between 1 and 100 then
      raise exception 'Duelo %: nivel fuera de 1-100', new.id;
    end if;
    if e ? 'moves' then
      if jsonb_typeof(e -> 'moves') <> 'array' or jsonb_array_length(e -> 'moves') not between 1 and 4 then
        raise exception 'Duelo %: un rival lleva de 1 a 4 movimientos', new.id;
      end if;
      for m in select jsonb_array_elements_text(e -> 'moves') loop
        if not exists (select 1 from public.moves where name = m) then
          raise exception 'Duelo %: movimiento desconocido «%»', new.id, m;
        end if;
      end loop;
    end if;
    if e ? 'ability' and not exists (select 1 from public.abilities where name = e ->> 'ability') then
      raise exception 'Duelo %: habilidad desconocida', new.id;
    end if;
    if e ? 'held_item' and not exists (select 1 from public.item_defs where id = e ->> 'held_item' and kind = 'held') then
      raise exception 'Duelo %: objeto equipado desconocido', new.id;
    end if;
    if e ? 'boss' and jsonb_typeof(e -> 'boss') <> 'boolean' then
      raise exception 'Duelo %: «boss» debe ser verdadero o falso', new.id;
    end if;
  end loop;
  return new;
end;
$$;

create trigger duels_check_enemies before insert or update on public.duels
  for each row execute function public.check_duel_enemies();
