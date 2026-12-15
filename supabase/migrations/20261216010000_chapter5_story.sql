-- Capítulo 5 (2/2): la historia de la Caldera de Entei.
--  · Banderas: la guardiana Forja, la prueba (plataformas + duelo con Forja), el combate de Guardián, la Brasa de Entei y el final del capítulo.
--  · Duelo `forja`: Magmar de nivel 17 y Graveler de nivel 18 (mismos rivales que src/world/npcs.ts).
--  · Duelo `entei` (jefe): Entei de nivel 22 con movimientos, habilidad y objeto fijados.

insert into public.story_flag_defs (flag, requires) values
  ('met_forja', '{chapter4_done}'),
  ('entei_trial_done', '{caldera_plataformas,met_forja}'),
  ('entei_duel_done', '{entei_trial_done}'),
  ('ember_entei', '{entei_duel_done}'),
  ('chapter5_done', '{ember_entei}');

insert into public.duels (id, enemies) values
  ('forja', '[{"species_id":126,"level":17},{"species_id":75,"level":18}]'),
  ('entei', '[{"species_id":244,"level":22,"moves":["sacred-fire","extreme-speed","stone-edge","crunch"],"ability":"pressure","held_item":"oran-berry","boss":true}]');
