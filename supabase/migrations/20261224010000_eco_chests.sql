-- Capítulo 12 (1/4): los Ecos Perdidos, seis cofres ocultos en los altares de los santuarios de los capítulos 4 a 9.
--  · Cada cofre recoge lo que un Guardián no llegó a decir y, al abrirse, marca su bandera `eco_<Guardián>` (columna
--    `chests.sets_flag`). La bandera exige `act2_done`: antes de acabar el Acto II el cofre no se abre.
--  · Con los seis Ecos se abre el final oculto (`ending_seventh`). Contenido: 1 Revivir y 6 materiales del elemento.

insert into public.chests (id, zone_id, items, sets_flag) values
  ('eco_moltres_cofre', 'santuario_alba', '[{"item":"revive","qty":1},{"item":"mat-fire","qty":6}]', 'eco_moltres'),
  ('eco_entei_cofre', 'caldera', '[{"item":"revive","qty":1},{"item":"mat-ground","qty":6}]', 'eco_entei'),
  ('eco_articuno_cofre', 'cumbre_escarcha', '[{"item":"revive","qty":1},{"item":"mat-ice","qty":6}]', 'eco_articuno'),
  ('eco_suicune_cofre', 'santuario_aurora', '[{"item":"revive","qty":1},{"item":"mat-water","qty":6}]', 'eco_suicune'),
  ('eco_zapdos_cofre', 'cumbre_tormenta', '[{"item":"revive","qty":1},{"item":"mat-flying","qty":6}]', 'eco_zapdos'),
  ('eco_raikou_cofre', 'santuario_rayo', '[{"item":"revive","qty":1},{"item":"mat-electric","qty":6}]', 'eco_raikou');
