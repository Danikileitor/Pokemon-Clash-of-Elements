-- Capítulo 10 (2/2): la revelación de El Silencio y el cierre del Acto II.
--  · Banderas: llegada a las Ruinas, combate contra la manifestación y fin del acto.
--  · Duelo `silencio` (jefe): Spiritomb de nivel 42 con movimientos, habilidad y objeto fijados. Es el rival final del Acto II.

insert into public.story_flag_defs (flag, requires) values
  ('ruinas_arrived', '{chapter9_done}'),
  ('silencio_duel_done', '{ruinas_arrived}'),
  ('act2_done', '{silencio_duel_done}');

insert into public.duels (id, enemies) values
  ('silencio', '[{"species_id":442,"level":42,"moves":["shadow-ball","dark-pulse","hex","will-o-wisp"],"ability":"pressure","held_item":"leftovers","boss":true}]');
