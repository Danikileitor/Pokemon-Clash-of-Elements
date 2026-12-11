-- Permisos de tabla para el panel (las políticas RLS de 20261211090000_admin.sql siguen decidiendo quién puede qué).
-- Los ajustes los lee cualquiera; solo los administradores pueden escribirlos (lo exige RLS).
grant select on public.game_settings to anon, authenticated;
grant insert, update, delete on public.game_settings to authenticated;
-- El registro solo se lee y se añade (no hay permiso de editar ni borrar).
grant select, insert on public.admin_log to authenticated;
grant usage, select on sequence public.admin_log_id_seq to authenticated;
