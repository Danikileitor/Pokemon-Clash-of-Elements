-- Capítulo 6 (1/2): la Senda de Escarcha (ruta) y la Cumbre de Escarcha (la prueba de Articuno).
--  · Zonas `escarcha` y `cumbre_escarcha`, que se abren con la Brasa de Entei (`chapter5_done`).
--  · La Senda tiene salvajes de hielo y voladores (niveles 17-20, ajustables desde el panel); la cumbre no tiene.
--  · Banderas: la curandera Nívea, Garra en la Senda y la prueba del hielo (la rueda del centro).
--  · Dos cofres: uno en la Senda y otro en la orilla sur de la cumbre.

insert into public.game_zones (id, requires_flag) values ('escarcha', 'chapter5_done'), ('cumbre_escarcha', 'chapter5_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.escarcha.min', 17, 1, 100, true),
  ('wild.escarcha.max', 20, 1, 100, true);

-- Hielo y voladores, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('escarcha', array['ice', 'flying'], 480);

insert into public.story_flag_defs (flag, requires) values
  ('met_nivea', '{chapter5_done}'),
  ('met_garra_escarcha', '{chapter5_done}'),
  ('cumbre_hielo', '{chapter5_done}');

insert into public.chests (id, zone_id, items) values
  ('escarcha_cofre', 'escarcha', '[{"item":"super-potion","qty":3},{"item":"mat-ice","qty":3}]'),
  ('cumbre_cofre', 'cumbre_escarcha', '[{"item":"full-heal","qty":2},{"item":"mat-ice","qty":4}]');
