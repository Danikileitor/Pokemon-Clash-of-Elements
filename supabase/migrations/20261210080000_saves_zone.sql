-- Zona del mapa en la que está el jugador (para continuar la partida donde la dejó).
alter table public.saves add column zone_id text not null default 'meadow';
