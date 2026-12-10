-- Esquirlas: la moneda del juego, ganada en combate y gastada en la tienda. Las partidas existentes empiezan con 100.
alter table public.saves add column money integer not null default 100 check (money >= 0);
