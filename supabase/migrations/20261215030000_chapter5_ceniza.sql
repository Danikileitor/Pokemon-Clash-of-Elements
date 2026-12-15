-- Capítulo 5 (1/2): la Ruta de la Ceniza (ruta) y la Caldera de Entei (la prueba de las plataformas de roca).
--  · Zonas `ceniza` y `caldera`, que se abren con la Brasa de Moltres (`chapter4_done`).
--  · La Ruta tiene salvajes de fuego, tierra y roca (niveles 14-17, ajustables desde el panel); la caldera no tiene.
--  · Banderas: la curandera Fumarola y la prueba de las plataformas.
--  · Dos cofres: uno en la Ruta y otro en la isla central de la caldera.

insert into public.game_zones (id, requires_flag) values ('ceniza', 'chapter4_done'), ('caldera', 'chapter4_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.ceniza.min', 14, 1, 100, true),
  ('wild.ceniza.max', 17, 1, 100, true);

insert into public.wild_zone_pools (zone_id, types, max_total) values ('ceniza', array['fire', 'ground', 'rock'], 450);

insert into public.story_flag_defs (flag, requires) values
  ('met_fumarola', '{chapter4_done}'),
  ('caldera_plataformas', '{chapter4_done}');

insert into public.chests (id, zone_id, items) values
  ('ceniza_cofre', 'ceniza', '[{"item":"super-potion","qty":2},{"item":"mat-ground","qty":3}]'),
  ('caldera_cofre', 'caldera', '[{"item":"full-heal","qty":2},{"item":"mat-fire","qty":4}]');
