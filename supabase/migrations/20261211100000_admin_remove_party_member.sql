-- Quitar a un miembro del equipo desde el panel de administración: sin las protecciones del jugador
-- (inicial / historia), pero solo para administradores. Recoloca los huecos sin dejar vacíos.
create or replace function public.admin_remove_party_member(p_member uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  m public.party_members;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede hacer esto';
  end if;
  select * into m from public.party_members where id = p_member;
  if not found then
    raise exception 'Miembro del equipo no encontrado';
  end if;
  delete from public.party_members where id = p_member;
  update public.party_members set slot = slot - 1 where save_id = m.save_id and slot > m.slot;
end;
$$;
revoke execute on function public.admin_remove_party_member(uuid) from public, anon;
grant execute on function public.admin_remove_party_member(uuid) to authenticated;
