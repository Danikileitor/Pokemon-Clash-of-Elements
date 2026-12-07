-- Intercambia el hueco de dos miembros del equipo en una sola transacción.
-- La restricción unique (save_id, slot) es diferida, así que el intercambio no choca consigo mismo.
-- SECURITY INVOKER: la seguridad por filas sigue aplicándose (solo se pueden mover miembros propios).
create or replace function public.swap_party_slots(a uuid, b uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  slot_a smallint;
  slot_b smallint;
  save_a uuid;
  save_b uuid;
begin
  select slot, save_id into slot_a, save_a from public.party_members where id = a;
  select slot, save_id into slot_b, save_b from public.party_members where id = b;
  if slot_a is null or slot_b is null then
    raise exception 'Miembro del equipo no encontrado';
  end if;
  if save_a <> save_b then
    raise exception 'Los dos miembros deben ser de la misma partida';
  end if;
  update public.party_members
     set slot = case id when a then slot_b else slot_a end
   where id in (a, b);
end;
$$;

revoke execute on function public.swap_party_slots(uuid, uuid) from public, anon;
grant execute on function public.swap_party_slots(uuid, uuid) to authenticated;
