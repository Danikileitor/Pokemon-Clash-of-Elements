-- Orden elegido por el jugador para los movimientos de cada miembro (ids de movimiento, de primero a último). Null = orden por defecto.
alter table public.party_members add column move_order integer[];
