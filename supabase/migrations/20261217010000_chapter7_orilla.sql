-- Capítulo 7 (1/2): la Orilla de la Aurora (ruta) y el Santuario de la Aurora (la prueba de Suicune).
--  · Zonas `orilla` y `santuario_aurora`, que se abren con la Brasa de Articuno (`chapter6_done`).
--  · La Orilla tiene salvajes de agua y hielo (niveles 20-23, ajustables desde el panel); el santuario no tiene.
--  · Banderas: la curandera Marea y la prueba de las tres compuertas.
--  · Dos cofres: uno en la Orilla y otro en la orilla sur del lago del santuario.

insert into public.game_zones (id, requires_flag) values ('orilla', 'chapter6_done'), ('santuario_aurora', 'chapter6_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.orilla.min', 20, 1, 100, true),
  ('wild.orilla.max', 23, 1, 100, true);

-- Agua y hielo, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('orilla', array['water', 'ice'], 480);

insert into public.story_flag_defs (flag, requires) values
  ('met_marea', '{chapter6_done}'),
  ('aurora_compuertas', '{chapter6_done}');

insert into public.chests (id, zone_id, items) values
  ('orilla_cofre', 'orilla', '[{"item":"super-potion","qty":3},{"item":"mat-water","qty":3}]'),
  ('aurora_cofre', 'santuario_aurora', '[{"item":"full-heal","qty":2},{"item":"mat-water","qty":4}]');
