-- Capítulo 8 (2/2): la historia de la Cumbre de la Tormenta.
--  · Banderas: la Vigía Centella, la prueba (pararrayos + duelo con Centella), el combate de Guardián, la Brasa de Zapdos y el final del capítulo.
--  · Duelo `centella`: Raichu de nivel 26 y Manectric de nivel 27 (mismos rivales que src/world/npcs.ts).
--  · Duelo `zapdos` (jefe): Zapdos de nivel 34 con movimientos, habilidad y objeto fijados.

insert into public.story_flag_defs (flag, requires) values
  ('met_centella', '{chapter7_done}'),
  ('zapdos_trial_done', '{tormenta_pararrayos,met_centella}'),
  ('zapdos_duel_done', '{zapdos_trial_done}'),
  ('ember_zapdos', '{zapdos_duel_done}'),
  ('chapter8_done', '{ember_zapdos}');

insert into public.duels (id, enemies) values
  ('centella', '[{"species_id":26,"level":26},{"species_id":310,"level":27}]'),
  ('zapdos', '[{"species_id":145,"level":34,"moves":["thunder","thunderbolt","drill-peck","roost"],"ability":"pressure","held_item":"oran-berry","boss":true}]');
