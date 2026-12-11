-- Comprobación de seguridad del panel de administrador.
-- Se ejecuta en el editor SQL de Supabase (o con execute_sql). No deja nada guardado: acaba con un error a propósito
-- (RESULT ...) que deshace todo y enseña el informe. Cada línea debe terminar en «ok» o con el recuento indicado;
-- cualquier «(BAD)» es un fallo de seguridad.
do $$
declare
  r text := '';
  n bigint;
  total bigint;
  member_id uuid;
  rnd uuid := gen_random_uuid();                       -- un jugador cualquiera, sin partidas ni permisos
  admin_uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
begin
  select count(*) into total from public.saves;
  select id into member_id from public.party_members limit 1;

  -- ---------- Jugador normal ----------
  perform set_config('request.jwt.claims', json_build_object('sub', rnd, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := r || 'normal is_admin = ' || public.is_admin() || E' (debe ser false)\n';
  select count(*) into n from public.saves;          r := r || 'normal ve partidas ajenas: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.party_members;  r := r || 'normal ve equipos ajenos: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.profiles;       r := r || 'normal ve perfiles ajenos: ' || n || E' (debe ser 0)\n';
  begin perform 1 from public.admins; r := r || E'normal lee admins: PERMITIDO (BAD)\n'; exception when others then r := r || E'normal lee admins: denegado ok\n'; end;
  begin insert into public.admins(user_id) values (rnd); r := r || E'normal se hace admin: PERMITIDO (BAD)\n'; exception when others then r := r || E'normal se hace admin: denegado ok\n'; end;
  begin insert into public.game_settings(key, value) values ('x.test', '1'); r := r || E'normal escribe ajustes: PERMITIDO (BAD)\n'; exception when others then r := r || E'normal escribe ajustes: denegado ok\n'; end;
  begin insert into public.admin_log(action) values ('hack'); r := r || E'normal escribe el registro: PERMITIDO (BAD)\n'; exception when others then r := r || E'normal escribe el registro: denegado ok\n'; end;
  select count(*) into n from public.admin_log;      r := r || 'normal lee el registro: ' || n || E' filas (debe ser 0)\n';
  begin perform public.admin_remove_party_member(member_id); r := r || E'normal quita miembros como admin: PERMITIDO (BAD)\n'; exception when others then r := r || E'normal quita miembros como admin: denegado ok\n'; end;
  update public.saves set money = 99999999;          get diagnostics n = row_count; r := r || 'normal edita partidas ajenas: ' || n || E' filas (debe ser 0)\n';
  delete from public.saves;                          get diagnostics n = row_count; r := r || 'normal borra partidas ajenas: ' || n || E' filas (debe ser 0)\n';
  reset role;

  -- ---------- Sin sesión ----------
  set local role anon;
  begin perform public.is_admin(); r := r || E'anon llama is_admin: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon llama is_admin: denegado ok\n'; end;
  begin perform public.admin_remove_party_member(member_id); r := r || E'anon quita miembros: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon quita miembros: denegado ok\n'; end;
  begin perform 1 from public.saves; r := r || E'anon lee partidas: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon lee partidas: denegado ok\n'; end;
  select count(*) into n from public.game_settings;  r := r || E'anon lee ajustes: ok\n';
  reset role;

  -- ---------- Administrador ----------
  perform set_config('request.jwt.claims', json_build_object('sub', admin_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := r || 'admin is_admin = ' || public.is_admin() || E' (debe ser true)\n';
  select count(*) into n from public.saves;          r := r || 'admin ve partidas: ' || n || ' de ' || total || E' (deben coincidir)\n';
  insert into public.game_settings(key, value) values ('x.test', '1'); r := r || E'admin escribe ajustes ok\n';
  insert into public.admin_log(action) values ('test'); r := r || E'admin escribe el registro ok\n';
  begin insert into public.admin_log(action, admin_id) values ('falsificado', rnd); r := r || E'admin falsifica el autor: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin falsifica el autor: denegado ok\n'; end;
  begin update public.admin_log set action = 'editado'; r := r || E'admin edita el registro: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin edita el registro: denegado ok\n'; end;
  begin delete from public.admin_log; r := r || E'admin borra el registro: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin borra el registro: denegado ok\n'; end;
  begin insert into public.game_settings(key, value) values ('CLAVE MALA', '1'); r := r || E'clave de ajuste inválida: PERMITIDA (BAD)\n'; exception when check_violation then r := r || E'clave de ajuste inválida: rechazada ok\n'; end;
  reset role;

  raise exception E'RESULT\n%', r;
end $$;
