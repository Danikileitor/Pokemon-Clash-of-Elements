-- Nivel al que una especie evoluciona desde la anterior (species.evolves_from). Null = no evoluciona por nivel / sin cargar.
alter table public.species add column evolution_level smallint check (evolution_level between 2 and 100);
