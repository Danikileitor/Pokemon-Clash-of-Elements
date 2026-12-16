-- Capítulo 6 (2/2): la historia de la Cumbre de Escarcha.
--  · Banderas: la Vigía Gélida, la prueba (rueda del hielo + duelo con Gélida), el combate de Guardián, la Brasa de Articuno y el final del capítulo.
--  · Duelo `gelida`: Sneasel de nivel 19 y Glalie de nivel 20 (mismos rivales que src/world/npcs.ts).
--  · Duelo `articuno` (jefe): Articuno de nivel 26 con movimientos, habilidad y objeto fijados.

insert into public.story_flag_defs (flag, requires) values
  ('met_gelida', '{chapter5_done}'),
  ('articuno_trial_done', '{cumbre_hielo,met_gelida}'),
  ('articuno_duel_done', '{articuno_trial_done}'),
  ('ember_articuno', '{articuno_duel_done}'),
  ('chapter6_done', '{ember_articuno}');

insert into public.duels (id, enemies) values
  ('gelida', '[{"species_id":215,"level":19},{"species_id":362,"level":20}]'),
  ('articuno', '[{"species_id":144,"level":26,"moves":["ice-beam","blizzard","air-slash","roost"],"ability":"pressure","held_item":"leftovers","boss":true}]');
