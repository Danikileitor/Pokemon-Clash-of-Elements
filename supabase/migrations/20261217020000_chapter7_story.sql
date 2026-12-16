-- Capítulo 7 (2/2): la historia del Santuario de la Aurora.
--  · Banderas: la Vigía Cala, la prueba (las tres compuertas + duelo con Cala), el combate de Guardián, la Brasa de Suicune y el final del capítulo.
--  · Duelo `cala`: Poliwhirl de nivel 22 y Seadra de nivel 23 (mismos rivales que src/world/npcs.ts).
--  · Duelo `suicune` (jefe): Suicune de nivel 30 con movimientos, habilidad y objeto fijados.

insert into public.story_flag_defs (flag, requires) values
  ('met_cala', '{chapter6_done}'),
  ('suicune_trial_done', '{aurora_compuertas,met_cala}'),
  ('suicune_duel_done', '{suicune_trial_done}'),
  ('ember_suicune', '{suicune_duel_done}'),
  ('chapter7_done', '{ember_suicune}');

insert into public.duels (id, enemies) values
  ('cala', '[{"species_id":61,"level":22},{"species_id":117,"level":23}]'),
  ('suicune', '[{"species_id":245,"level":30,"moves":["surf","ice-beam","scald","rain-dance"],"ability":"pressure","held_item":"leftovers","boss":true}]');
