-- Capítulo 3 (4/n): historia del Paso de los Vigías.
--  · Banderas: la llegada, el encuentro con Cierzo, la Prueba del Aire (duelo con Cresta), el Mirador y el final del capítulo.
--  · Duelo `cresta`: Spearow de nivel 11 y Taillow de nivel 10 (mismos rivales que src/world/npcs.ts).
insert into public.story_flag_defs (flag, requires) values
  ('vigias_arrived', '{chapter2_done}'),
  ('met_cierzo', '{vigias_arrived}'),
  ('vigias_trial_done', '{met_cierzo}'),
  ('mirador_done', '{vigias_trial_done}'),
  ('chapter3_done', '{mirador_done}');

insert into public.duels (id, enemies) values ('cresta', '[{"species_id":21,"level":11},{"species_id":276,"level":10}]');
