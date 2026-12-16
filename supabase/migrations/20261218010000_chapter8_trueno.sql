-- Capítulo 8 (1/2): la Senda del Trueno (ruta) y la Cumbre de la Tormenta (la prueba de Zapdos).
--  · Zonas `trueno` y `cumbre_tormenta`, que se abren con la Brasa de Suicune (`chapter7_done`).
--  · La Senda tiene salvajes eléctricos y voladores (niveles 23-26, ajustables desde el panel); la cumbre no tiene.
--  · Banderas: el curandero Faro, Garra en la Senda y la prueba de los pararrayos.
--  · Dos cofres: uno en la Senda y otro en la meseta de la cumbre.

insert into public.game_zones (id, requires_flag) values ('trueno', 'chapter7_done'), ('cumbre_tormenta', 'chapter7_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.trueno.min', 23, 1, 100, true),
  ('wild.trueno.max', 26, 1, 100, true);

-- Eléctricos y voladores, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('trueno', array['electric', 'flying'], 480);

insert into public.story_flag_defs (flag, requires) values
  ('met_faro', '{chapter7_done}'),
  ('met_garra_trueno', '{chapter7_done}'),
  ('tormenta_pararrayos', '{chapter7_done}');

insert into public.chests (id, zone_id, items) values
  ('trueno_cofre', 'trueno', '[{"item":"super-potion","qty":3},{"item":"mat-electric","qty":3}]'),
  ('tormenta_cofre', 'cumbre_tormenta', '[{"item":"full-heal","qty":2},{"item":"mat-electric","qty":4}]');
