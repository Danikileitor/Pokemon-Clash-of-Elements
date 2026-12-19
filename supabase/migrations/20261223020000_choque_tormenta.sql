-- Capítulo 11 (3/3): la tormenta del Día Partido, el combate extra tras los tres duelos dobles.
--  · Duelo `choque_tormenta` (jefe único): Eternatus de nivel 52, el rival más duro del juego. La entidad nacida del primer
--    choque (fuego, hielo y rayo): Tri Ataque, Ventisca, Trueno y Llamarada; habilidad Presión; Restos.
--  · Durante este combate los seis Guardianes ayudan entre turnos (ayudas del cliente, ver `aidDefs.ts`).
--  · Las banderas `choque_tormenta_done` (exige `choque_rayo_done`) y `chapter11_done` ya existen desde las banderas del Acto III.

insert into public.duels (id, enemies) values
  ('choque_tormenta', '[{"species_id":890,"level":52,"moves":["tri-attack","blizzard","thunder","fire-blast"],"ability":"pressure","held_item":"leftovers","boss":true}]');
