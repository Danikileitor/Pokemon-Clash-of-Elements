-- Capítulo 10 (1/2): las Ruinas de la Torre Ceniza.
--  · Zona `ruinas`, que se abre con la sexta Brasa (`chapter9_done`, que ya exige las seis en cadena). Se entra por el borde este de la Ruta de la Ceniza.
--  · El patio tiene salvajes fantasma y siniestros (niveles 30-34, ajustables desde el panel); la sala interior no tiene.
--  · Un cofre en el patio.

insert into public.game_zones (id, requires_flag) values ('ruinas', 'chapter9_done');

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('wild.ruinas.min', 30, 1, 100, true),
  ('wild.ruinas.max', 34, 1, 100, true);

-- Fantasma y siniestro, sin las especies base más fuertes
insert into public.wild_zone_pools (zone_id, types, max_total) values ('ruinas', array['ghost', 'dark'], 480);

insert into public.chests (id, zone_id, items) values
  ('ruinas_cofre', 'ruinas', '[{"item":"revive","qty":2},{"item":"full-heal","qty":2},{"item":"mat-ghost","qty":4}]');
