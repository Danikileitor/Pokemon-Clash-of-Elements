-- Borrar partidas (1/1): delete_save(p_save).
--  · Los jugadores solo pueden LEER sus partidas (no hay política de borrado), así que borrar pasa por esta función:
--    comprueba que la partida es de quien llama y la elimina. Equipo, mochila, cofres, duelos y entradas de combate
--    de esa partida se van con ella (todas sus claves foráneas son ON DELETE CASCADE).
--  · Las métricas son del jugador, no de la partida: borrar una partida no las toca.
create or replace function public.delete_save(p_save uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_save_owner(p_save);
  delete from public.saves where id = p_save;
end;
$$;

revoke execute on function public.delete_save(uuid) from public, anon;
grant execute on function public.delete_save(uuid) to authenticated;
