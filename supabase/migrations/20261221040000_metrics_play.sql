-- Métricas de jugadores (3/6): tiempo de juego y sesiones.
--  · El navegador manda un latido (track_play) con los segundos que ha tenido la pestaña visible jugando.
--  · El servidor nunca acredita más tiempo real del que ha pasado: lo que no se ha usado queda en una «reserva» de como mucho 150 s,
--    y cada llamada acredita como máximo 90 s. Llamar más rápido o inventarse segundos no suma más que el tiempo real.
--  · Una sesión nueva empieza cuando pasan más de 10 minutos sin latidos; la primera llamada solo abre la sesión (acredita 0).

create table public.play_state (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  last_beat timestamptz not null default now()
);
alter table public.play_state enable row level security;
revoke all on public.play_state from anon, authenticated;

create or replace function public.track_play(p_seconds integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prev timestamptz;
  bank numeric;
  credit integer;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  select ps.last_beat into prev from public.play_state ps where ps.user_id = uid for update;
  if prev is null or now() - prev > interval '10 minutes' then
    insert into public.play_state as ps (user_id, last_beat) values (uid, now())
      on conflict (user_id) do update set last_beat = now();
    perform public.bump_metric(uid, 'sessions', 1);
    return 0;
  end if;
  bank := least(extract(epoch from now() - prev), 150);
  credit := least(greatest(coalesce(p_seconds, 0), 0), 90, floor(bank)::integer);
  update public.play_state ps set last_beat = now() - (bank - credit) * interval '1 second' where ps.user_id = uid;
  perform public.bump_metric(uid, 'play_seconds', credit);
  return credit;
end;
$$;
revoke execute on function public.track_play(integer) from public, anon;
grant execute on function public.track_play(integer) to authenticated;
