-- Efectos secundarios de los movimientos, cargados desde PokéAPI (campo "meta" de cada movimiento).
-- ailment: estado que provoca (paralysis, burn, poison, sleep, freeze, confusion...) o "none".
-- *_chance: porcentaje (0 = siempre en movimientos de estado). stat_changes: [{"stat":"attack","change":-1}].
-- effect_category: categoría de PokéAPI (p. ej. "damage+raise" = los cambios de estadísticas son del usuario).
-- drain: >0 cura ese % del daño, <0 retroceso. healing: % de PS máximos que cura al usuario.
alter table public.moves
  add column if not exists ailment text,
  add column if not exists ailment_chance smallint,
  add column if not exists flinch_chance smallint,
  add column if not exists stat_chance smallint,
  add column if not exists stat_changes jsonb,
  add column if not exists effect_category text,
  add column if not exists target text,
  add column if not exists drain smallint,
  add column if not exists healing smallint,
  add column if not exists crit_rate smallint,
  add column if not exists min_hits smallint,
  add column if not exists max_hits smallint;
