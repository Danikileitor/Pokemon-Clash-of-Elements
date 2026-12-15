-- Capítulo 4 (2/2): la historia del Santuario del Alba.
--  · Banderas: la Vigía Ascua, la prueba (braseros + duelo con Ascua), el combate de Guardián, la Brasa de Moltres y el final del capítulo.
--  · Duelo `ascua`: Fletchinder de nivel 14 y Talonflame de nivel 16 (mismos rivales que src/world/npcs.ts).
--  · Duelo `moltres` (jefe): Moltres de nivel 18 con movimientos, habilidad y objeto fijados.

insert into public.story_flag_defs (flag, requires) values
  ('met_ascua', '{chapter3_done}'),
  ('moltres_trial_done', '{alba_braseros,met_ascua}'),
  ('moltres_duel_done', '{moltres_trial_done}'),
  ('ember_moltres', '{moltres_duel_done}'),
  ('chapter4_done', '{ember_moltres}');

insert into public.duels (id, enemies) values
  ('ascua', '[{"species_id":662,"level":14},{"species_id":663,"level":16}]'),
  ('moltres', '[{"species_id":146,"level":18,"moves":["flamethrower","air-slash","heat-wave","wing-attack"],"ability":"pressure","held_item":"leftovers","boss":true}]');
