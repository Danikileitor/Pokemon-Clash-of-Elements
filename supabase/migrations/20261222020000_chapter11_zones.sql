-- Capítulo 11 (1/n): el Camino de la Grieta y La Grieta del Día Partido.
--  · Zonas `camino_grieta` y `grieta`, abiertas con `act2_done` (El Silencio ha sido oído). Se entra por la salida este de las Ruinas.
--  · El camino tiene salvajes de roca, tierra y acero (niveles 36-40, ajustables desde el panel); La Grieta no tiene.
--  · Un cofre en cada zona. Calma, la curandera del camino, tiene su bandera `met_calma`.

insert into public.game_zones (id, requires_flag) values
  ('camino_grieta', 'act2_done'),
  ('grieta', 'act2_done');

insert into public.story_flag_defs (flag, requires) values ('met_calma', '{act2_done}');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.camino_grieta.min', 36, 1, 100, true),
  ('wild.camino_grieta.max', 40, 1, 100, true);

-- Roca, tierra y acero, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('camino_grieta', array['rock', 'ground', 'steel'], 500);

insert into public.chests (id, zone_id, items) values
  ('camino_grieta_cofre', 'camino_grieta', '[{"item":"revive","qty":2},{"item":"super-potion","qty":3},{"item":"mat-rock","qty":4}]'),
  ('grieta_cofre', 'grieta', '[{"item":"revive","qty":3},{"item":"full-heal","qty":3},{"item":"mat-steel","qty":4}]');
