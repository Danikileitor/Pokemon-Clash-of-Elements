-- Capítulo 9 (2/2): la historia del Santuario del Rayo.
--  · Banderas: el Vigía Vislumbre, la prueba (postes + duelo con Vislumbre), el combate de Guardián, la Brasa de Raikou y el final del capítulo.
--  · Duelo `vislumbre`: Electabuzz de nivel 29 y Jolteon de nivel 30 (mismos rivales que src/world/npcs.ts).
--  · Duelo `raikou` (jefe): Raikou de nivel 38 con movimientos, habilidad y objeto fijados.

insert into public.story_flag_defs (flag, requires) values
  ('met_vislumbre', '{chapter8_done}'),
  ('raikou_trial_done', '{rayo_postes,met_vislumbre}'),
  ('raikou_duel_done', '{raikou_trial_done}'),
  ('ember_raikou', '{raikou_duel_done}'),
  ('chapter9_done', '{ember_raikou}');

insert into public.duels (id, enemies) values
  ('vislumbre', '[{"species_id":125,"level":29},{"species_id":135,"level":30}]'),
  ('raikou', '[{"species_id":243,"level":38,"moves":["thunderbolt","crunch","shadow-ball","extrasensory"],"ability":"pressure","held_item":"leftovers","boss":true}]');
