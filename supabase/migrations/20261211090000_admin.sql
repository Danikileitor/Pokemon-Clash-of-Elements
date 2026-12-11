-- Panel de administrador: quién es admin, ajustes del juego y registro de cambios.
-- El permiso se comprueba aquí, en la base de datos (RLS): ocultar el botón en la web no basta.

-- ---------- Administradores ----------
-- Solo se gestionan con SQL / clave de servicio: ningún cliente puede leer ni escribir esta tabla.
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- ¿La cuenta que hace la petición es administradora? Se usa en las políticas y desde el cliente (rpc).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- La cuenta con el nombre de usuario Danikileitor es la primera administradora.
insert into public.admins (user_id)
select id from public.profiles where lower(username) = 'danikileitor'
on conflict do nothing;

-- ---------- Ajustes y variables del juego ----------
create table public.game_settings (
  key        text primary key check (key ~ '^[a-z0-9_.]{1,64}$'),
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.game_settings enable row level security;
create policy "ajustes: leer" on public.game_settings for select to anon, authenticated using (true);
create policy "ajustes: crear (admin)" on public.game_settings for insert to authenticated with check (public.is_admin());
create policy "ajustes: editar (admin)" on public.game_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "ajustes: borrar (admin)" on public.game_settings for delete to authenticated using (public.is_admin());

create or replace function public.touch_game_setting()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
create trigger game_settings_touch before insert or update on public.game_settings
  for each row execute function public.touch_game_setting();

-- ---------- Registro de cambios del panel ----------
-- Solo se puede leer y añadir; nadie puede editar ni borrar entradas.
create table public.admin_log (
  id          bigint generated always as identity primary key,
  admin_id    uuid default auth.uid() references auth.users (id) on delete set null,
  action      text not null check (char_length(action) between 1 and 80),
  target_type text,
  target_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index admin_log_created_idx on public.admin_log (created_at desc);
alter table public.admin_log enable row level security;
create policy "registro: leer (admin)" on public.admin_log for select to authenticated using (public.is_admin());
create policy "registro: añadir (admin)" on public.admin_log for insert to authenticated with check (public.is_admin() and admin_id = auth.uid());
revoke update, delete, truncate on public.admin_log from anon, authenticated;

-- ---------- Los administradores ven y editan las partidas de todos ----------
create policy "admin: perfiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin: partidas" on public.saves for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin: equipo" on public.party_members for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin: mochila" on public.save_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
