-- Capítulo 11 (2/3): los tres duelos dobles del Choque, «Los Seis, por parejas».
--  · Cada pareja de elemento es un duelo con dos jefes a la vez (sin huida ni reclutamiento):
--    fuego (Moltres y Entei, nivel 40), hielo y agua (Articuno y Suicune, nivel 43) y rayo (Zapdos y Raikou, nivel 46).
--  · Las banderas `choque_fuego_done`, `choque_hielo_done` y `choque_rayo_done` ya existen desde la migración
--    de las banderas del Acto III (cada una exige la anterior y la elección del capítulo).
--  · Movimientos, habilidad y objeto fijados por rival; el validador de duelos rechaza datos inexistentes.

insert into public.duels (id, enemies) values
  ('choque_fuego', '[{"species_id":146,"level":40,"moves":["fire-blast","hurricane","heat-wave","roost"],"ability":"pressure","held_item":"oran-berry","boss":true},{"species_id":244,"level":40,"moves":["sacred-fire","extreme-speed","stone-edge","flare-blitz"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('choque_hielo', '[{"species_id":144,"level":43,"moves":["blizzard","hurricane","freeze-dry","roost"],"ability":"pressure","held_item":"oran-berry","boss":true},{"species_id":245,"level":43,"moves":["hydro-pump","ice-beam","scald","calm-mind"],"ability":"pressure","held_item":"leftovers","boss":true}]'),
  ('choque_rayo', '[{"species_id":145,"level":46,"moves":["thunder","hurricane","heat-wave","roost"],"ability":"pressure","held_item":"oran-berry","boss":true},{"species_id":243,"level":46,"moves":["thunderbolt","shadow-ball","extrasensory","crunch"],"ability":"pressure","held_item":"leftovers","boss":true}]');
