-- Cómo evoluciona cada especie respecto a la anterior: por nivel, por amistad, con un objeto evolutivo (piedra) o por intercambio.
alter table public.species
  add column evolution_method text not null default 'level' check (evolution_method in ('level', 'friendship', 'item', 'trade')),
  add column evolution_item text;

-- Amistad de cada miembro del equipo (0-255): sube combatiendo juntos y permite las evoluciones por amistad.
alter table public.party_members add column friendship smallint not null default 70 check (friendship between 0 and 255);
