-- Varias partidas por jugador (1/n): «última partida jugada».
--  · saves.last_played_at: cuándo se abrió la partida por última vez (al continuar o cargarla; una partida nueva empieza
--    con la fecha de su creación). «Continuar» abre la de fecha más reciente, no la creada más recientemente.
--  · open_save(p_save): marca la partida como jugada ahora; solo la de quien la llama.
-- Las partidas que ya existen empiezan con la fecha de su última modificación.
alter table public.saves add column last_played_at timestamptz not null default now();
update public.saves set last_played_at = updated_at;
create index saves_user_played_idx on public.saves (user_id, last_played_at desc);

create or replace function public.open_save(p_save uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  t timestamptz;
begin
  perform public.assert_save_owner(p_save);
  update public.saves set last_played_at = now() where id = p_save returning last_played_at into t;
  return t;
end;
$$;

revoke execute on function public.open_save(uuid) from public, anon;
grant execute on function public.open_save(uuid) to authenticated;
