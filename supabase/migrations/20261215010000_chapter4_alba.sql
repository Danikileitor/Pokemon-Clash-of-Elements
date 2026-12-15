-- Capítulo 4 (1/n): el Risco del Alba (ruta) y el Santuario del Alba (la prueba de Moltres).
--  · Zonas nuevas `alba` y `santuario_alba`, que se abren con el final del capítulo 3 (`chapter3_done`).
--  · El Risco tiene salvajes de fuego y voladores (niveles 11-14, ajustables desde el panel); el santuario no tiene.
--  · Banderas: la curandera Heliana, Garra en el Risco y la prueba de los cuatro braseros.
--  · Dos cofres: uno en el Risco y otro en la plaza del santuario.

insert into public.game_zones (id, requires_flag) values ('alba', 'chapter3_done'), ('santuario_alba', 'chapter3_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.alba.min', 11, 1, 100, true),
  ('wild.alba.max', 14, 1, 100, true);

-- Fuego y voladores, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('alba', array['fire', 'flying'], 420);

insert into public.story_flag_defs (flag, requires) values
  ('met_heliana', '{chapter3_done}'),
  ('met_garra_alba', '{chapter3_done}'),
  ('alba_braseros', '{chapter3_done}');

insert into public.chests (id, zone_id, items) values
  ('alba_cofre_ruta', 'alba', '[{"item":"potion","qty":3},{"item":"antidote","qty":2}]'),
  ('alba_cofre', 'santuario_alba', '[{"item":"super-potion","qty":2},{"item":"mat-fire","qty":3}]');
