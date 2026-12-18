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
  -- Mandar la cabecera del panel sin ser admin no concede nada.
  perform set_config('request.headers', '{"x-admin-panel":"1"}', true);
  select count(*) into n from public.saves;          r := r || 'normal con cabecera de admin ve partidas: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.profiles;       r := r || 'normal con cabecera de admin ve perfiles: ' || n || E' (debe ser 0)\n';
  perform set_config('request.headers', '', true);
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

  -- Jugando (cliente normal, SIN la cabecera del panel): el admin solo ve lo suyo. Si no, "Jugar" podría abrirle
  -- la partida de otro jugador (fallo real de la v0.35.1).
  perform set_config('request.headers', '', true);
  select count(*) into n from public.saves where user_id <> admin_uid; r := r || 'admin jugando ve partidas ajenas: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.party_members m join public.saves s on s.id = m.save_id where s.user_id <> admin_uid; r := r || 'admin jugando ve equipos ajenos: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.save_items i join public.saves s on s.id = i.save_id where s.user_id <> admin_uid; r := r || 'admin jugando ve mochilas ajenas: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.profiles where id <> admin_uid; r := r || 'admin jugando ve perfiles ajenos: ' || n || E' (debe ser 0)\n';
  select count(*) into n from public.saves where id = (select id from public.saves order by updated_at desc limit 1) and user_id = admin_uid;
  r := r || 'admin jugando: su partida más reciente es suya: ' || (n = 1) || E' (debe ser true)\n';

  -- Una cabecera distinta de "1" tampoco concede nada.
  perform set_config('request.headers', '{"x-admin-panel":"0"}', true);
  select count(*) into n from public.saves where user_id <> admin_uid; r := r || 'admin con cabecera 0 ve ajenas: ' || n || E' (debe ser 0)\n';

  -- Panel (cliente admin, CON la cabecera): ve todo.
  perform set_config('request.headers', '{"x-admin-panel":"1"}', true);
  select count(*) into n from public.saves;          r := r || 'admin en el panel ve partidas: ' || n || ' de ' || total || E' (deben coincidir)\n';
  insert into public.game_settings(key, value) values ('x.test', '1'); r := r || E'admin escribe ajustes ok\n';
  insert into public.admin_log(action) values ('test'); r := r || E'admin escribe el registro ok\n';
  begin insert into public.admin_log(action, admin_id) values ('falsificado', rnd); r := r || E'admin falsifica el autor: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin falsifica el autor: denegado ok\n'; end;
  begin update public.admin_log set action = 'editado'; r := r || E'admin edita el registro: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin edita el registro: denegado ok\n'; end;
  begin delete from public.admin_log; r := r || E'admin borra el registro: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin borra el registro: denegado ok\n'; end;
  begin insert into public.game_settings(key, value) values ('CLAVE MALA', '1'); r := r || E'clave de ajuste inválida: PERMITIDA (BAD)\n'; exception when check_violation then r := r || E'clave de ajuste inválida: rechazada ok\n'; end;
  reset role;

  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Métricas de jugadores: solo el panel de administrador las lee; nadie las escribe desde un cliente
do $$
declare
  r text := '';
  admin_uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  other_uid uuid := (select user_id from public.saves where user_id <> (select id from public.profiles where lower(username) = 'danikileitor') limit 1);
  n bigint;
begin
  perform public.bump_metric(other_uid, 'battles_won', 3);
  perform set_config('request.jwt.claims', json_build_object('sub', other_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.player_metrics; r := r || 'jugador lee player_metrics: ' || n || E' filas (0 esperado)\n';
  begin perform public.track_play(60); r := r || E'jugador llama track_play: permitido (es su latido)\n'; exception when others then r := r || E'jugador llama track_play: ERROR (BAD)\n'; end;
  begin perform public.bump_metric(other_uid, 'battles_won', 1000); r := r || E'jugador llama bump_metric: PERMITIDO (BAD)\n'; exception when others then r := r || E'jugador llama bump_metric: denegado ok\n'; end;
  begin insert into public.player_metrics (user_id, metric, value) values (other_uid, 'sessions', 99); r := r || E'jugador inserta métrica: PERMITIDO (BAD)\n'; exception when others then r := r || E'jugador inserta métrica: denegado ok\n'; end;
  begin perform count(*) from public.play_state; r := r || E'jugador lee play_state: PERMITIDO (BAD)\n'; exception when others then r := r || E'jugador lee play_state: denegado ok\n'; end;
  -- aunque mande la cabecera del panel, un jugador normal no ve nada
  perform set_config('request.headers', '{"x-admin-panel":"1"}', true);
  select count(*) into n from public.player_metrics; r := r || 'jugador con cabecera lee player_metrics: ' || n || E' filas (0 esperado)\n';
  reset role;
  perform set_config('request.headers', '', true);
  perform set_config('request.jwt.claims', json_build_object('sub', admin_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.player_metrics; r := r || 'admin jugando lee player_metrics: ' || n || E' filas (0 esperado)\n';
  perform set_config('request.headers', '{"x-admin-panel":"1"}', true);
  select count(*) into n from public.player_metrics; r := r || 'admin en el panel lee player_metrics: ' || n || E' filas (>0 esperado)\n';
  select count(*) into n from public.metric_daily; r := r || 'admin en el panel lee metric_daily: ' || n || E' filas (>0 esperado)\n';
  begin insert into public.metric_defs (key, category, name_es, name_en) values ('x', 'combate', 'x', 'x'); r := r || E'admin escribe el catálogo: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin escribe el catálogo: denegado ok\n'; end;
  reset role;
  set local role anon;
  begin perform count(*) from public.player_metrics; r := r || E'anon lee player_metrics: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon lee player_metrics: denegado ok\n'; end;
  begin perform public.track_play(60); r := r || E'anon llama track_play: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon llama track_play: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;
