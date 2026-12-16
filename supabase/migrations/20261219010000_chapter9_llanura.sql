-- Capítulo 9 (1/2): la Llanura de la Tormenta (ruta) y el Santuario del Rayo (la prueba de Raikou).
--  · Zonas `llanura` y `santuario_rayo`, que se abren con la Brasa de Zapdos (`chapter8_done`).
--  · La Llanura tiene salvajes eléctricos y normales (niveles 26-29, ajustables desde el panel); el santuario no tiene.
--  · Banderas: la curandera Pelusa y la prueba de los postes.
--  · Dos cofres: uno en la Llanura y otro en la plaza del santuario.

insert into public.game_zones (id, requires_flag) values ('llanura', 'chapter8_done'), ('santuario_rayo', 'chapter8_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.llanura.min', 26, 1, 100, true),
  ('wild.llanura.max', 29, 1, 100, true);

-- Eléctricos y normales, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('llanura', array['electric', 'normal'], 480);

insert into public.story_flag_defs (flag, requires) values
  ('met_pelusa', '{chapter8_done}'),
  ('rayo_postes', '{chapter8_done}');

insert into public.chests (id, zone_id, items) values
  ('llanura_cofre', 'llanura', '[{"item":"super-potion","qty":3},{"item":"mat-normal","qty":3}]'),
  ('rayo_cofre', 'santuario_rayo', '[{"item":"revive","qty":1},{"item":"mat-electric","qty":4}]');
