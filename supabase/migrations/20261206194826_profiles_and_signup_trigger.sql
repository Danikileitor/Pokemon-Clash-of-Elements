-- Perfiles: nombre de usuario único (sin distinguir mayúsculas) ligado a cada cuenta.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[A-Za-z0-9_]{3,16}$')
);

create unique index profiles_username_lower_idx on public.profiles (lower(username));

alter table public.profiles enable row level security;

create policy "perfil propio: leer" on public.profiles
  for select using (id = (select auth.uid()));
create policy "perfil propio: crear" on public.profiles
  for insert with check (id = (select auth.uid()));
create policy "perfil propio: editar" on public.profiles
  for update using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- Disponibilidad de un nombre de usuario (también para quien aún no ha iniciado sesión).
create function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(name));
$$;

revoke execute on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Al registrarse con correo, el nombre elegido viaja en los metadatos y se crea el perfil aquí
-- (así funciona aunque la cuenta requiera confirmar el correo antes de tener sesión).
-- Con Google no hay nombre en los metadatos: el perfil lo crea la app al elegirlo.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  if wanted is not null and wanted ~ '^[A-Za-z0-9_]{3,16}$' then
    begin
      insert into public.profiles (id, username) values (new.id, wanted);
    exception when unique_violation then
      null; -- el nombre se ocupó entretanto: la app pedirá otro al entrar
    end;
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
