-- Nombres oficiales de movimientos y especies en español de España (es) e inglés (en), cargados desde PokéAPI.
-- Son opcionales: mientras estén a null el juego usa el identificador (p. ej. "thunder-shock") con formato.
alter table public.moves add column if not exists name_es text, add column if not exists name_en text;
alter table public.species add column if not exists name_es text, add column if not exists name_en text;
