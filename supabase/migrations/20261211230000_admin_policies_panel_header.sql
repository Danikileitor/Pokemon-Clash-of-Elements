-- Corrección: los administradores veían las partidas de todos TAMBIÉN al jugar, porque la política de admin ampliaba
-- lo que devolvía cualquier consulta (la partida «más reciente» salía de otro jugador). Ahora el acceso de administrador
-- solo vale para las peticiones del panel, que envían la cabecera x-admin-panel: 1. El juego nunca la envía.
create or replace function public.admin_panel_request()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select public.is_admin()
     and coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-admin-panel', '') = '1';
$$;
revoke execute on function public.admin_panel_request() from public, anon;
grant execute on function public.admin_panel_request() to authenticated;

drop policy "admin: perfiles" on public.profiles;
drop policy "admin: partidas" on public.saves;
drop policy "admin: equipo" on public.party_members;
drop policy "admin: mochila" on public.save_items;

create policy "admin: perfiles" on public.profiles for all to authenticated using (public.admin_panel_request()) with check (public.admin_panel_request());
create policy "admin: partidas" on public.saves for all to authenticated using (public.admin_panel_request()) with check (public.admin_panel_request());
create policy "admin: equipo" on public.party_members for all to authenticated using (public.admin_panel_request()) with check (public.admin_panel_request());
create policy "admin: mochila" on public.save_items for all to authenticated using (public.admin_panel_request()) with check (public.admin_panel_request());
