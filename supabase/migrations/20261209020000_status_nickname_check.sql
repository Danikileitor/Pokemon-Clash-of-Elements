-- Estado alterado persistente de cada miembro del equipo y límite de longitud del mote
-- (las columnas `nickname` y `saves.story_flags` ya existían desde el esquema inicial).
alter table public.party_members
  add column status text check (status in ('paralysis', 'burn', 'poison', 'sleep', 'freeze')),
  add constraint party_members_nickname_length check (nickname is null or char_length(nickname) between 1 and 16);
