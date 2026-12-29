-- Pruebas de trampas de las reglas de progreso en el servidor (combates, tienda, objetos y evolución).
-- Se ejecutan contra la base de datos real (SQL editor de Supabase o MCP) y NO dejan nada guardado: cada bloque acaba con
-- un error a propósito (RESULT) que deshace todo. Cada línea debe decir «ok» o coincidir con lo esperado; cualquier «BAD» es un fallo.
-- Usan la partida del usuario «Danikileitor»; cambia el nombre si hace falta.

-- =============================== 1. Combates con ticket ===============================
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; other uuid; tk jsonb; tid uuid; team jsonb; res jsonb; starter uuid; nonstarter uuid;
begin
  select id into mine from public.saves where user_id = uid;
  select id into other from public.saves where user_id <> uid limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;

  begin perform public.start_wild_encounter(other); r := r || E'encuentro en partida ajena: PERMITIDO (BAD)\n';
  exception when others then r := r || 'encuentro en partida ajena: denegado ok (' || sqlerrm || E')\n'; end;
  tk := public.start_wild_encounter(mine); tid := (tk ->> 'ticket')::uuid;
  team := (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'status', null, 'held_item', held_item, 'shares', slot = 0)) from public.party_members where save_id = mine);
  begin perform public.claim_battle(tid, 'win', team); r := r || E'cobrar al instante: PERMITIDO (BAD)\n';
  exception when others then r := r || 'cobrar al instante: rechazado ok (' || sqlerrm || E')\n'; end;

  reset role; update public.battle_tickets set created_at = now() - interval '1 minute' where id = tid; set local role authenticated;
  begin perform public.claim_battle(tid, 'win', jsonb_build_array(jsonb_build_object('id', (select id from public.party_members where save_id = other limit 1), 'hp', 1, 'shares', true)));
    r := r || E'miembro ajeno: PERMITIDO (BAD)\n'; exception when others then r := r || 'miembro ajeno: rechazado ok (' || sqlerrm || E')\n'; end;
  begin perform public.claim_battle(tid, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', 10, 'shares', true)) from (select id from public.party_members where save_id = mine limit 5) x));
    r := r || E'5 reparten experiencia: PERMITIDO (BAD)\n'; exception when others then r := r || 'más de 4 reparten exp: rechazado ok (' || sqlerrm || E')\n'; end;
  begin perform public.claim_battle(tid, 'win', team, '{"potion": 9999}'::jsonb);
    r := r || E'gastar objetos que no tengo: PERMITIDO (BAD)\n'; exception when others then r := r || 'gastar objetos que no tengo: rechazado ok (' || sqlerrm || E')\n'; end;
  begin perform public.claim_battle(tid, 'gané', team); r := r || E'resultado inventado: PERMITIDO (BAD)\n';
  exception when others then r := r || 'resultado inventado: rechazado ok (' || sqlerrm || E')\n'; end;

  -- PS inflados, estado y objeto equipado inventados: se recortan / se descartan
  res := public.claim_battle(tid, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', 99999, 'status', 'burn', 'held_item', 'master-ball', 'shares', slot = 0)) from public.party_members where save_id = mine));
  reset role;
  r := r || 'PS recortados al máximo: ' || (select bool_and(current_hp <= public.calc_max_hp(species_id, level)) from public.party_members where save_id = mine) || E' (debe ser true)\n';
  r := r || 'objeto equipado inventado: ' || (select count(*) from public.party_members where save_id = mine and held_item = 'master-ball') || E' (debe ser 0)\n';
  set local role authenticated;
  begin perform public.claim_battle(tid, 'win', team); r := r || E'cobrar dos veces: PERMITIDO (BAD)\n';
  exception when others then r := r || 'cobrar dos veces: rechazado ok (' || sqlerrm || E')\n'; end;

  -- Reclutar: solo con ticket ganado; con el equipo lleno hay que liberar; el inicial no se libera; una oferta solo una vez
  reset role;
  update public.battle_tickets set offers = '[{"species_id":19,"level":4,"taken":false}]' where id = tid;
  select id into starter from public.party_members where save_id = mine and is_starter limit 1;
  select id into nonstarter from public.party_members where save_id = mine and not is_starter and not story_locked order by slot desc limit 1;
  set local role authenticated;
  begin perform public.recruit_from_ticket(tid, 0, starter); r := r || E'liberar al inicial: PERMITIDO (BAD)\n';
  exception when others then r := r || 'liberar al inicial: rechazado ok (' || sqlerrm || E')\n'; end;
  begin perform public.recruit_from_ticket(tid, 3, nonstarter); r := r || E'oferta inexistente: PERMITIDO (BAD)\n';
  exception when others then r := r || 'oferta inexistente: rechazado ok (' || sqlerrm || E')\n'; end;
  perform public.recruit_from_ticket(tid, 0, case when (select count(*) from public.party_members where save_id = mine) >= 8 then nonstarter else null end);
  begin perform public.recruit_from_ticket(tid, 0, nonstarter); r := r || E'reclutar dos veces la misma oferta: PERMITIDO (BAD)\n';
  exception when others then r := r || 'reclutar dos veces: rechazado ok (' || sqlerrm || E')\n'; end;

  -- Duelo: paga una sola vez
  tk := public.start_duel(mine, 'lumen'); tid := (tk ->> 'ticket')::uuid;
  reset role; update public.battle_tickets set created_at = now() - interval '1 minute' where id = tid; set local role authenticated;
  res := public.claim_battle(tid, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'shares', slot = 0)) from public.party_members where save_id = mine));
  r := r || 'duelo ganado: pagado=' || (res ->> 'rewarded') || E' (true)\n';
  begin perform public.start_duel(mine, 'lumen'); r := r || E'repetir el duelo: PERMITIDO (BAD)\n';
  exception when others then r := r || 'repetir el duelo: rechazado ok (' || sqlerrm || E')\n'; end;

  -- Derrota: cura a todos y no paga
  tk := public.start_wild_encounter(mine); tid := (tk ->> 'ticket')::uuid;
  res := public.claim_battle(tid, 'loss', (select jsonb_agg(jsonb_build_object('id', id, 'hp', 0, 'status', null, 'shares', false)) from public.party_members where save_id = mine));
  r := r || 'derrota: pagado=' || (res ->> 'rewarded') || E' (false)\n';

  begin perform 1 from public.battle_tickets; r := r || E'leer tickets directamente: PERMITIDO (BAD)\n'; exception when others then r := r || E'leer tickets directamente: denegado ok\n'; end;
  begin perform public.setting('exp.per_enemy_level'); r := r || E'llamar setting(): PERMITIDO (BAD)\n'; exception when others then r := r || E'llamar setting(): denegado ok\n'; end;
  reset role; set local role anon;
  begin perform public.start_wild_encounter(mine); r := r || E'anon inicia combate: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon inicia combate: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- =============================== 2. Tienda y taller ===============================
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; other uuid; res jsonb;
begin
  select id into mine from public.saves where user_id = uid;
  select id into other from public.saves where user_id <> uid limit 1;
  update public.saves set money = 1000 where id = mine;
  delete from public.save_items where save_id = mine and item_id in ('potion','mat-grass','mat-normal','mat-ghost');
  insert into public.save_items(save_id, item_id, quantity) values (mine,'potion',3),(mine,'mat-grass',2),(mine,'mat-normal',1),(mine,'mat-ghost',5);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;

  res := public.shop_buy(mine, 'potion', 2);  r := r || 'comprar 2 pociones: ' || res::text || E' (dinero 940, potion 5)\n';
  begin perform public.shop_buy(mine, 'master-ball', 1); r := r || E'objeto no a la venta: PERMITIDO (BAD)\n'; exception when others then r := r || E'objeto no a la venta: rechazado ok\n'; end;
  begin perform public.shop_buy(mine, 'leftovers', 3); r := r || E'comprar sin dinero: PERMITIDO (BAD)\n'; exception when others then r := r || E'comprar sin dinero: rechazado ok\n'; end;
  begin perform public.shop_buy(mine, 'potion', -5); r := r || E'cantidad negativa: PERMITIDO (BAD)\n'; exception when others then r := r || E'cantidad negativa: rechazada ok\n'; end;
  begin perform public.shop_buy(other, 'potion', 1); r := r || E'comprar en partida ajena: PERMITIDO (BAD)\n'; exception when others then r := r || E'partida ajena: rechazado ok\n'; end;
  res := public.shop_sell(mine, 'potion', 1);  r := r || 'vender 1 poción: ' || res::text || E' (dinero 955, potion 4)\n';
  begin perform public.shop_sell(mine, 'potion', 99); r := r || E'vender de más: PERMITIDO (BAD)\n'; exception when others then r := r || E'vender de más: rechazado ok\n'; end;
  begin perform public.shop_sell(mine, 'master-ball', 1); r := r || E'vender objeto no comerciable: PERMITIDO (BAD)\n'; exception when others then r := r || E'vender no comerciable: rechazado ok\n'; end;
  res := public.shop_craft(mine, 'potion'); r := r || 'fabricar: ' || res::text || E' (potion 6, mat-grass 1, mat-normal 0)\n';
  begin perform public.shop_craft(mine, 'potion'); r := r || E'fabricar sin materiales: PERMITIDO (BAD)\n'; exception when others then r := r || E'fabricar sin materiales: rechazado ok\n'; end;
  begin perform public.shop_craft(mine, 'inventada'); r := r || E'receta inventada: PERMITIDO (BAD)\n'; exception when others then r := r || E'receta inventada: rechazada ok\n'; end;
  begin perform 1 from public.shop_items; r := r || E'leer shop_items directamente: PERMITIDO (BAD)\n'; exception when others then r := r || E'leer shop_items directamente: denegado ok\n'; end;
  reset role; set local role anon;
  begin perform public.shop_buy(mine, 'potion', 1); r := r || E'anon compra: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon compra: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- =============================== 3. Objetos, curandera y evolución ===============================
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; other_member uuid; m uuid; res jsonb; n int;
begin
  select id into mine from public.saves where user_id = uid;
  select pm.id into other_member from public.party_members pm join public.saves s on s.id = pm.save_id where s.user_id <> uid limit 1;
  select id into m from public.party_members where save_id = mine and not is_starter order by slot limit 1;
  update public.party_members set current_hp = 3, status = 'poison', held_item = null where id = m;
  delete from public.save_items where save_id = mine and item_id in ('potion','antidote','revive','leftovers','oran-berry');
  insert into public.save_items(save_id, item_id, quantity) values (mine,'potion',2),(mine,'antidote',1),(mine,'revive',1),(mine,'leftovers',1),(mine,'oran-berry',1);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;

  res := public.use_item(m, 'potion');   r := r || 'poción: ' || res::text || E' (quantity 1)\n';
  res := public.use_item(m, 'antidote'); r := r || 'antídoto: ' || res::text || E' (status null, quantity 0)\n';
  begin perform public.use_item(m, 'antidote'); r := r || E'antídoto sin tenerlo: PERMITIDO (BAD)\n'; exception when others then r := r || E'antídoto sin tenerlo: rechazado ok\n'; end;
  begin perform public.use_item(m, 'revive'); r := r || E'revivir a uno vivo: PERMITIDO (BAD)\n'; exception when others then r := r || E'revivir a uno vivo: rechazado ok\n'; end;
  begin perform public.use_item(m, 'master-ball'); r := r || E'objeto inventado: PERMITIDO (BAD)\n'; exception when others then r := r || E'objeto inventado: rechazado ok\n'; end;
  begin perform public.use_item(m, 'leftovers'); r := r || E'usar un equipable: PERMITIDO (BAD)\n'; exception when others then r := r || E'usar un equipable: rechazado ok\n'; end;
  begin perform public.use_item(other_member, 'potion'); r := r || E'usar sobre miembro ajeno: PERMITIDO (BAD)\n'; exception when others then r := r || E'miembro ajeno: rechazado ok\n'; end;
  res := public.equip_item(m, 'leftovers');  r := r || 'equipar: ' || res::text || E' (leftovers 0)\n';
  res := public.equip_item(m, 'oran-berry'); r := r || 'cambiar: ' || res::text || E' (leftovers 1, oran-berry 0)\n';
  begin perform public.equip_item(m, 'potion'); r := r || E'equipar una poción: PERMITIDO (BAD)\n'; exception when others then r := r || E'equipar poción: rechazado ok\n'; end;
  n := public.heal_party(mine); r := r || 'curandera curó a ' || n || E' (>=1)\n';
  n := public.heal_party(mine); r := r || 'segunda vez: ' || n || E' (0)\n';
  begin perform public.evolve_member(m, 1); r := r || E'evolucionar a una especie cualquiera: PERMITIDO (BAD)\n'; exception when others then r := r || E'especie no válida: rechazado ok\n'; end;
  begin perform public.evolve_member(other_member, 1); r := r || E'evolucionar miembro ajeno: PERMITIDO (BAD)\n'; exception when others then r := r || E'miembro ajeno: rechazado ok\n'; end;
  begin perform 1 from public.item_defs; r := r || E'leer item_defs directamente: PERMITIDO (BAD)\n'; exception when others then r := r || E'leer item_defs directamente: denegado ok\n'; end;
  reset role; set local role anon;
  begin perform public.use_item(m, 'potion'); r := r || E'anon usa objeto: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon usa objeto: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 4 · equipo, historia, zona y partida nueva (v0.42.0). Ejecuta con tu cuenta de administrador jugando (sin cabecera).
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  other_uid uuid := (select user_id from public.saves where user_id <> (select id from public.profiles where lower(username) = 'danikileitor') limit 1);
  mine uuid; theirs uuid; starter uuid; res jsonb; n int; nn text; newsave jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  select id into theirs from public.saves where user_id = other_uid limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.saves set money = 999999 where id = mine; get diagnostics n = row_count;
  r := r || 'update directo saves: filas=' || n || E' (0 ok)\n';
  update public.party_members set level = 100 where save_id = mine; get diagnostics n = row_count;
  r := r || 'update directo equipo: filas=' || n || E' (0 ok)\n';
  begin insert into public.save_items(save_id,item_id,quantity) values (mine,'revive',99); r := r || E'insert directo mochila PERMITIDO (BAD)\n'; exception when others then r := r || E'insert directo mochila: denegado ok\n'; end;
  begin insert into public.saves(user_id, player_name, starter_species_id) values (uid,'x',1); r := r || E'insert directo saves PERMITIDO (BAD)\n'; exception when others then r := r || E'insert directo saves: denegado ok\n'; end;
  delete from public.party_members where save_id = mine; get diagnostics n = row_count;
  r := r || 'delete directo equipo: filas=' || n || E' (0 ok)\n';
  begin perform public.set_story_flag(mine, 'inventada'); r := r || E'bandera inventada PERMITIDA (BAD)\n'; exception when others then r := r || E'bandera inventada: rechazada ok\n'; end;
  begin perform public.set_story_flag(theirs, 'prologue_done'); r := r || E'bandera ajena PERMITIDA (BAD)\n'; exception when others then r := r || E'bandera en partida ajena: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{}'::jsonb, zone_id = 'meadow' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'altar_done'); r := r || E'saltar historia PERMITIDO (BAD)\n'; exception when others then r := r || E'saltar historia: rechazado ok\n'; end;
  begin perform public.set_zone(mine, 'aldea'); r := r || E'zona bloqueada PERMITIDA (BAD)\n'; exception when others then r := r || E'zona sin bandera: rechazada ok\n'; end;
  begin perform public.set_zone(mine, 'nowhere'); r := r || E'zona inventada PERMITIDA (BAD)\n'; exception when others then r := r || E'zona inventada: rechazada ok\n'; end;
  res := public.set_story_flag(mine, 'prologue_done'); res := public.set_story_flag(mine, 'met_aska'); res := public.set_story_flag(mine, 'circle_reached');
  perform public.set_zone(mine, 'sendero'); r := r || E'historia en orden y zona con bandera: ok\n';
  begin perform public.set_zone(theirs, 'meadow'); r := r || E'zona ajena PERMITIDA (BAD)\n'; exception when others then r := r || E'zona de partida ajena: rechazada ok\n'; end;
  select id into starter from public.party_members where save_id = mine and is_starter limit 1;
  nn := public.rename_member(starter, E'  Ra\x01yo   Veloz   y   larguísimo  nombre  ');
  r := r || 'mote limpio: [' || nn || '] largo=' || length(nn) || E' (<=16)\n';
  begin perform public.rename_member((select id from public.party_members where save_id = theirs limit 1), 'hack'); r := r || E'mote ajeno PERMITIDO (BAD)\n'; exception when others then r := r || E'mote de miembro ajeno: rechazado ok\n'; end;
  begin perform public.set_move_order(starter, array[1,1]); r := r || E'orden repetido PERMITIDO (BAD)\n'; exception when others then r := r || E'orden con repetidos: rechazado ok\n'; end;
  begin perform public.set_move_order(starter, array[999999]); r := r || E'movimiento inventado PERMITIDO (BAD)\n'; exception when others then r := r || E'movimiento inventado: rechazado ok\n'; end;
  begin perform public.release_party_member(starter); r := r || E'liberar inicial PERMITIDO (BAD)\n'; exception when others then r := r || E'liberar inicial: rechazado ok\n'; end;
  begin perform public.release_party_member((select id from public.party_members where save_id = theirs limit 1)); r := r || E'liberar ajeno PERMITIDO (BAD)\n'; exception when others then r := r || E'liberar ajeno: rechazado ok\n'; end;
  begin perform public.create_game(150); r := r || E'inicial legendario PERMITIDO (BAD)\n'; exception when others then r := r || E'inicial no válido: rechazado ok\n'; end;
  newsave := public.create_game(1);
  r := r || 'create_game: miembros=' || (select count(*) from public.party_members where save_id = (newsave->>'id')::uuid) || E' (1 ok)\n';
  reset role; set local role anon;
  begin perform public.create_game(1); r := r || E'anon crea partida PERMITIDO (BAD)\n'; exception when others then r := r || E'anon crea partida: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 5 · Camino de Escarcha (v0.43.0): solo se abre con chapter2_done y sus salvajes son de hielo o voladores (niveles 8-11).
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; bad int := 0; i int; e jsonb; maxlv int := 0; minlv int := 99;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"prologue_done":true,"met_aska":true,"circle_reached":true}'::jsonb, zone_id = 'aldea' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'camino'); r := r || E'camino sin chapter2_done PERMITIDO (BAD)\n'; exception when others then r := r || E'camino sin chapter2_done: rechazado ok\n'; end;
  reset role;
  update public.saves set story_flags = story_flags || '{"lumen_duel_done":true,"ardan_spoke":true,"altar_done":true,"chapter2_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'camino'); r := r || E'camino con chapter2_done: ok\n';
  for i in 1..40 loop
    res := public.start_wild_encounter(mine);
    for e in select * from jsonb_array_elements(res->'enemies') loop
      maxlv := greatest(maxlv, (e->>'level')::int); minlv := least(minlv, (e->>'level')::int);
      if not exists (select 1 from public.species where id = (e->>'species_id')::int and types && array['ice','flying']) then bad := bad + 1; end if;
    end loop;
  end loop;
  r := r || '40 encuentros: fuera de tipo=' || bad || E' (0 ok), niveles ' || minlv || '-' || maxlv || E' (8-11 ok)\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 6 · Capítulo 3 (v0.46.0): la cadena de banderas no se puede saltar y el duelo de Cresta existe con sus rivales.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = story_flags - 'vigias_arrived' - 'met_cierzo' - 'vigias_trial_done' - 'mirador_done' - 'chapter3_done' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'mirador_done'); r := r || E'saltar al mirador PERMITIDO (BAD)\n'; exception when others then r := r || E'saltar al mirador: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter3_done'); r := r || E'saltar al final PERMITIDO (BAD)\n'; exception when others then r := r || E'saltar al final: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'vigias_arrived'); perform public.set_story_flag(mine, 'met_cierzo'); perform public.set_story_flag(mine, 'vigias_trial_done');
  perform public.set_story_flag(mine, 'mirador_done'); res := public.set_story_flag(mine, 'chapter3_done');
  r := r || 'cadena en orden: chapter3_done=' || (res->>'chapter3_done') || E' (true ok)\n';
  res := public.start_duel(mine, 'cresta');
  r := r || 'duelo cresta: ' || (res->'enemies')::text || E' (Spearow 11 + Taillow 10 ok)\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 7 · Combates de jefe (v0.51.0): validación de los rivales de un duelo y un jefe de prueba de punta a punta.
-- Ejecuta con tu cuenta de administrador jugando (sin cabecera). No deja nada guardado.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb; tid uuid; res jsonb; e jsonb;
  mv text := (select name from public.moves where name = 'flamethrower' limit 1);
  ab text := (select name from public.abilities where name = 'pressure' limit 1);
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  reset role;
  -- Validación (el cliente nunca escribe en duels; esto protege las migraciones)
  insert into public.duels (id, enemies) values ('t_boss', jsonb_build_array(jsonb_build_object(
    'species_id', 146, 'level', 18, 'moves', jsonb_build_array(mv), 'ability', ab, 'held_item', 'leftovers', 'boss', true)));
  r := r || E'jefe válido: aceptado ok\n';
  begin insert into public.duels (id, enemies) values ('t_b1', '[{"species_id":146,"level":18,"moves":["no-existe"]}]'); r := r || E'mov falso ACEPTADO (BAD)\n'; exception when others then r := r || E'mov falso: rechazado ok\n'; end;
  begin insert into public.duels (id, enemies) values ('t_b2', '[{"species_id":146,"level":101}]'); r := r || E'nivel 101 ACEPTADO (BAD)\n'; exception when others then r := r || E'nivel 101: rechazado ok\n'; end;
  begin insert into public.duels (id, enemies) values ('t_b3', '[{"species_id":146,"level":10,"held_item":"potion"}]'); r := r || E'objeto no equipable ACEPTADO (BAD)\n'; exception when others then r := r || E'objeto no equipable: rechazado ok\n'; end;
  begin insert into public.duels (id, enemies) values ('t_b4', '[{"species_id":146,"level":10,"hp":9999}]'); r := r || E'campo extra ACEPTADO (BAD)\n'; exception when others then r := r || E'campo extra: rechazado ok\n'; end;

  -- De punta a punta: el jefe llega con sus extras, se cobra una sola vez y no se puede repetir
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  tk := public.start_duel(mine, 't_boss'); tid := (tk ->> 'ticket')::uuid; e := (tk -> 'enemies') -> 0;
  r := r || 'jefe llega con extras: moves=' || (e -> 'moves')::text || ' ability=' || (e ->> 'ability') || ' held=' || (e ->> 'held_item') || ' boss=' || (e ->> 'boss') || E' ok\n';
  reset role; update public.battle_tickets set created_at = now() - interval '1 minute' where id = tid; set local role authenticated;
  res := public.claim_battle(tid, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'shares', slot = 0)) from public.party_members where save_id = mine));
  r := r || 'jefe vencido: pagado=' || (res ->> 'rewarded') || E' (true)\n';
  begin perform public.start_duel(mine, 't_boss'); r := r || E'repetir al jefe: PERMITIDO (BAD)\n'; exception when others then r := r || E'repetir al jefe: rechazado ok\n'; end;
  -- Sin huida ni reclutamiento: un duelo no ofrece reclutas
  r := r || 'ofertas del duelo: ' || coalesce((res -> 'offers')::text, 'null') || E' ([] ok)\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- Bloque 8 · Cofres (v0.52.0): validación de contenidos y apertura única, solo en la zona donde se está. Ejecuta con tu cuenta de administrador jugando.
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  other_uid uuid := (select user_id from public.saves where user_id <> (select id from public.profiles where lower(username) = 'danikileitor') limit 1);
  mine uuid; other_save uuid; z text; items jsonb; n int;
begin
  select id, zone_id into mine, z from public.saves where user_id = uid order by updated_at desc limit 1;
  select id into other_save from public.saves where user_id = other_uid limit 1;
  reset role;
  insert into public.chests (id, zone_id, items) values ('t_c1', z, '[{"item":"potion","qty":3},{"item":"mat-fire","qty":2}]');
  r := r || E'cofre válido (con material): aceptado ok\n';
  begin insert into public.chests (id, zone_id, items) values ('t_c2', z, '[{"item":"no-existe","qty":1}]'); r := r || E'objeto falso ACEPTADO (BAD)\n'; exception when others then r := r || E'objeto falso: rechazado ok\n'; end;
  begin insert into public.chests (id, zone_id, items) values ('t_c3', z, '[{"item":"potion","qty":99}]'); r := r || E'cantidad 99 ACEPTADA (BAD)\n'; exception when others then r := r || E'cantidad 99: rechazada ok\n'; end;
  begin insert into public.chests (id, zone_id, items) values ('t_c4', 'nowhere', '[{"item":"potion","qty":1}]'); r := r || E'zona falsa ACEPTADA (BAD)\n'; exception when others then r := r || E'zona falsa: rechazada ok\n'; end;
  insert into public.chests (id, zone_id, items) values ('t_c5', case when z = 'meadow' then 'sendero' else 'meadow' end, '[{"item":"potion","qty":1}]');

  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select coalesce(sum(quantity), 0) into n from public.save_items where save_id = mine and item_id = 'potion';
  items := public.open_chest(mine, 't_c1');
  r := r || 'abrir cofre: ' || items::text || E' ok\n';
  begin perform public.open_chest(mine, 't_c1'); r := r || E'abrir dos veces: PERMITIDO (BAD)\n'; exception when others then r := r || E'abrir dos veces: rechazado ok\n'; end;
  begin perform public.open_chest(mine, 't_c5'); r := r || E'cofre de otra zona: PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre de otra zona: rechazado ok\n'; end;
  begin perform public.open_chest(mine, 'no_existe'); r := r || E'cofre inexistente: PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre inexistente: rechazado ok\n'; end;
  if other_save is not null then
    begin perform public.open_chest(other_save, 't_c1'); r := r || E'partida ajena: PERMITIDO (BAD)\n'; exception when others then r := r || E'partida ajena: rechazado ok\n'; end;
  end if;
  begin perform 1 from public.chests; r := r || 'leer cofres (tabla): ' || coalesce((select count(*)::text from public.chests), '0') || E' filas\n'; exception when others then r := r || E'leer cofres: denegado ok\n'; end;
  begin insert into public.save_chests (save_id, chest_id) values (mine, 't_c5'); r := r || E'insertar apertura a mano: PERMITIDO (BAD)\n'; exception when others then r := r || E'insertar apertura a mano: rechazado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 9 · Capítulo 4 (v0.54.0): el Risco y el Santuario del Alba solo se abren con chapter3_done; salvajes de fuego o voladores (11-14);
-- sin salvajes en el santuario; la cadena de banderas y los cofres de las dos zonas. Ejecuta con tu cuenta de administrador jugando.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; bad int := 0; i int; e jsonb; maxlv int := 0; minlv int := 99; items jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"prologue_done":true,"met_aska":true,"circle_reached":true,"lumen_duel_done":true,"ardan_spoke":true,"altar_done":true,"chapter2_done":true}'::jsonb, zone_id = 'aldea' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'alba'); r := r || E'alba sin chapter3_done PERMITIDO (BAD)\n'; exception when others then r := r || E'alba sin chapter3_done: rechazado ok\n'; end;
  begin perform public.set_zone(mine, 'santuario_alba'); r := r || E'santuario sin chapter3_done PERMITIDO (BAD)\n'; exception when others then r := r || E'santuario sin chapter3_done: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'alba_braseros'); r := r || E'braseros sin chapter3_done PERMITIDO (BAD)\n'; exception when others then r := r || E'braseros sin chapter3_done: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'met_heliana'); r := r || E'Heliana sin chapter3_done PERMITIDO (BAD)\n'; exception when others then r := r || E'Heliana sin chapter3_done: rechazado ok\n'; end;
  reset role;
  update public.saves set story_flags = story_flags || '{"vigias_arrived":true,"met_cierzo":true,"vigias_trial_done":true,"mirador_done":true,"chapter3_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'alba'); r := r || E'alba con chapter3_done: ok\n';
  perform public.set_story_flag(mine, 'met_heliana'); perform public.set_story_flag(mine, 'met_garra_alba'); r := r || E'banderas del campamento: ok\n';
  for i in 1..40 loop
    res := public.start_wild_encounter(mine);
    for e in select * from jsonb_array_elements(res->'enemies') loop
      maxlv := greatest(maxlv, (e->>'level')::int); minlv := least(minlv, (e->>'level')::int);
      if not exists (select 1 from public.species where id = (e->>'species_id')::int and types && array['fire','flying']) then bad := bad + 1; end if;
    end loop;
  end loop;
  r := r || '40 encuentros: fuera de tipo=' || bad || E' (0 ok), niveles ' || minlv || '-' || maxlv || E' (11-14 ok)\n';
  items := public.open_chest(mine, 'alba_cofre_ruta'); r := r || 'cofre de la ruta: ' || items::text || E' ok\n';
  begin perform public.open_chest(mine, 'alba_cofre'); r := r || E'cofre del santuario desde el Risco: PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre del santuario desde el Risco: rechazado ok\n'; end;
  perform public.set_zone(mine, 'santuario_alba'); r := r || E'santuario con chapter3_done: ok\n';
  begin perform public.start_wild_encounter(mine); r := r || E'salvajes en el santuario: PERMITIDO (BAD)\n'; exception when others then r := r || E'salvajes en el santuario: rechazado ok\n'; end;
  items := public.open_chest(mine, 'alba_cofre'); r := r || 'cofre del santuario: ' || items::text || E' ok\n';
  perform public.set_story_flag(mine, 'alba_braseros'); r := r || E'bandera de los braseros: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 10 · Capítulo 4, historia (v0.55.0): la cadena de banderas no se puede saltar y el duelo de Moltres lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"prologue_done":true,"met_aska":true,"circle_reached":true,"lumen_duel_done":true,"ardan_spoke":true,"altar_done":true,"chapter2_done":true,"vigias_arrived":true,"met_cierzo":true,"vigias_trial_done":true,"mirador_done":true,"chapter3_done":true}'::jsonb, zone_id = 'santuario_alba' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'moltres_trial_done'); r := r || E'prueba sin braseros ni Ascua PERMITIDO (BAD)\n'; exception when others then r := r || E'prueba sin braseros ni Ascua: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'ember_moltres'); r := r || E'Brasa sin combate PERMITIDO (BAD)\n'; exception when others then r := r || E'Brasa sin combate: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter4_done'); r := r || E'capítulo 4 sin Brasa PERMITIDO (BAD)\n'; exception when others then r := r || E'capítulo 4 sin Brasa: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'met_ascua'); perform public.set_story_flag(mine, 'alba_braseros'); perform public.set_story_flag(mine, 'moltres_trial_done');
  r := r || E'cadena hasta la prueba: ok\n';
  tk := public.start_duel(mine, 'moltres'); r := r || 'duelo de Moltres: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'moltres_duel_done'); perform public.set_story_flag(mine, 'ember_moltres'); perform public.set_story_flag(mine, 'chapter4_done');
  r := r || E'cadena hasta el final del capítulo: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 11 · Capítulo 5, ruta y caldera (v0.56.0): zonas cerradas sin la Brasa de Moltres, pool salvaje y cofres.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter3_done":true}'::jsonb, zone_id = 'aldea' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'ceniza'); r := r || E'ruta sin chapter4_done PERMITIDA (BAD)\n'; exception when others then r := r || E'ruta sin chapter4_done: rechazada ok\n'; end;
  begin perform public.set_zone(mine, 'caldera'); r := r || E'caldera sin chapter4_done PERMITIDA (BAD)\n'; exception when others then r := r || E'caldera sin chapter4_done: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'met_fumarola'); r := r || E'Fumarola sin chapter4_done PERMITIDO (BAD)\n'; exception when others then r := r || E'Fumarola sin chapter4_done: rechazado ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter3_done":true,"chapter4_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'ceniza'); perform public.set_story_flag(mine, 'met_fumarola');
  r := r || E'ruta y Fumarola con chapter4_done: ok\n';
  perform public.set_zone(mine, 'caldera'); perform public.set_story_flag(mine, 'caldera_plataformas');
  r := r || E'caldera y plataformas: ok\n';
  begin perform public.open_chest(mine, 'ceniza_cofre'); r := r || E'cofre de la ruta desde la caldera PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre de la ruta desde la caldera: rechazado ok\n'; end;
  res := public.open_chest(mine, 'caldera_cofre'); r := r || 'cofre de la caldera: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'caldera_cofre'); r := r || E'segunda apertura PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda apertura: rechazada ok\n'; end;
  reset role;
  select count(*) into n from public.wild_zone_pools where zone_id = 'ceniza' and types = array['fire','ground','rock'];
  r := r || 'pool de la ruta (1 esperado): ' || n || E'\n';
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 12 · Capítulo 5, historia (v0.57.0): la cadena de banderas no se puede saltar y el duelo de Entei lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter3_done":true,"chapter4_done":true}'::jsonb, zone_id = 'caldera' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'entei_trial_done'); r := r || E'prueba sin plataformas ni Forja PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba sin plataformas ni Forja: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'ember_entei'); r := r || E'Brasa sin combate PERMITIDA (BAD)\n'; exception when others then r := r || E'Brasa sin combate: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter5_done'); r := r || E'capítulo 5 sin Brasa PERMITIDO (BAD)\n'; exception when others then r := r || E'capítulo 5 sin Brasa: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'met_forja'); perform public.set_story_flag(mine, 'caldera_plataformas'); perform public.set_story_flag(mine, 'entei_trial_done');
  r := r || E'cadena hasta la prueba: ok\n';
  tk := public.start_duel(mine, 'entei'); r := r || 'duelo de Entei: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'entei_duel_done'); perform public.set_story_flag(mine, 'ember_entei'); perform public.set_story_flag(mine, 'chapter5_done');
  r := r || E'cadena hasta el final del capítulo: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 13 · Capítulo 6, Senda y Cumbre de Escarcha (v0.58.0): zonas cerradas sin la Brasa de Entei, pool salvaje, cofres y banderas.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter4_done":true}'::jsonb, zone_id = 'vigias' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'escarcha'); r := r || E'senda sin chapter5_done PERMITIDA (BAD)\n'; exception when others then r := r || E'senda sin chapter5_done: rechazada ok\n'; end;
  begin perform public.set_zone(mine, 'cumbre_escarcha'); r := r || E'cumbre sin chapter5_done PERMITIDA (BAD)\n'; exception when others then r := r || E'cumbre sin chapter5_done: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'cumbre_hielo'); r := r || E'prueba del hielo sin chapter5_done PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba del hielo sin chapter5_done: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter4_done":true,"chapter5_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'escarcha'); perform public.set_story_flag(mine, 'met_nivea'); perform public.set_story_flag(mine, 'met_garra_escarcha');
  r := r || E'senda, Nívea y Garra con chapter5_done: ok\n';
  begin perform public.open_chest(mine, 'cumbre_cofre'); r := r || E'cofre de la cumbre desde la senda PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre de la cumbre desde la senda: rechazado ok\n'; end;
  res := public.open_chest(mine, 'escarcha_cofre'); r := r || 'cofre de la senda: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'escarcha_cofre'); r := r || E'segunda apertura PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda apertura: rechazada ok\n'; end;
  perform public.set_zone(mine, 'cumbre_escarcha'); perform public.set_story_flag(mine, 'cumbre_hielo');
  r := r || E'cumbre y prueba del hielo: ok\n';
  reset role;
  select count(*) into n from public.wild_zone_pools where zone_id = 'escarcha' and types = array['ice','flying'];
  r := r || 'pool de la senda (1 esperado): ' || n || E'\n';
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 14 · Capítulo 6, historia (v0.59.0): la cadena de banderas no se puede saltar y el duelo de Articuno lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter4_done":true,"chapter5_done":true}'::jsonb, zone_id = 'cumbre_escarcha' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'articuno_trial_done'); r := r || E'prueba sin rueda ni Gélida PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba sin rueda ni Gélida: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'ember_articuno'); r := r || E'Brasa sin combate PERMITIDA (BAD)\n'; exception when others then r := r || E'Brasa sin combate: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter6_done'); r := r || E'capítulo 6 sin Brasa PERMITIDO (BAD)\n'; exception when others then r := r || E'capítulo 6 sin Brasa: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'met_gelida'); perform public.set_story_flag(mine, 'cumbre_hielo'); perform public.set_story_flag(mine, 'articuno_trial_done');
  r := r || E'cadena hasta la prueba: ok\n';
  tk := public.start_duel(mine, 'articuno'); r := r || 'duelo de Articuno: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'articuno_duel_done'); perform public.set_story_flag(mine, 'ember_articuno'); perform public.set_story_flag(mine, 'chapter6_done');
  r := r || E'cadena hasta el final del capítulo: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 15 · Perder un duelo no lo da por ganado (v0.60.0): se puede reintentar hasta ganar.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb; res jsonb; n integer; team jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  delete from public.save_duels where save_id = mine and duel_id = 'forja';
  delete from public.battle_tickets where save_id = mine;
  set local role authenticated;
  team := (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'status', null, 'held_item', held_item, 'shares', slot = 0)) from public.party_members where save_id = mine);
  tk := public.start_duel(mine, 'forja');
  res := public.claim_battle((tk->>'ticket')::uuid, 'loss', team, '{}'::jsonb);
  r := r || E'derrota reclamada: ok\n';
  reset role;
  select count(*) into n from public.save_duels where save_id = mine and duel_id = 'forja';
  r := r || 'duelo marcado como ganado tras perder (0 esperado): ' || n || E'\n';
  set local role authenticated;
  tk := public.start_duel(mine, 'forja');
  r := r || E'reintento tras perder: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 16 · Capítulo 7, Orilla y Santuario de la Aurora (v0.61.0): zonas cerradas sin la Brasa de Articuno, pool salvaje, cofres y banderas.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter5_done":true}'::jsonb, zone_id = 'meadow' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'orilla'); r := r || E'orilla sin chapter6_done PERMITIDA (BAD)\n'; exception when others then r := r || E'orilla sin chapter6_done: rechazada ok\n'; end;
  begin perform public.set_zone(mine, 'santuario_aurora'); r := r || E'santuario sin chapter6_done PERMITIDO (BAD)\n'; exception when others then r := r || E'santuario sin chapter6_done: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'aurora_compuertas'); r := r || E'prueba de las compuertas sin chapter6_done PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba de las compuertas sin chapter6_done: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter5_done":true,"chapter6_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'orilla'); perform public.set_story_flag(mine, 'met_marea');
  r := r || E'orilla y Marea con chapter6_done: ok\n';
  begin perform public.open_chest(mine, 'aurora_cofre'); r := r || E'cofre del santuario desde la orilla PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre del santuario desde la orilla: rechazado ok\n'; end;
  res := public.open_chest(mine, 'orilla_cofre'); r := r || 'cofre de la orilla: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'orilla_cofre'); r := r || E'segunda apertura PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda apertura: rechazada ok\n'; end;
  perform public.set_zone(mine, 'santuario_aurora'); perform public.set_story_flag(mine, 'aurora_compuertas');
  r := r || E'santuario y prueba de las compuertas: ok\n';
  reset role;
  select count(*) into n from public.wild_zone_pools where zone_id = 'orilla' and types = array['water','ice'];
  r := r || 'pool de la orilla (1 esperado): ' || n || E'\n';
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 17 · Capítulo 7, historia (v0.62.0): la cadena de banderas no se puede saltar y el duelo de Suicune lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter5_done":true,"chapter6_done":true}'::jsonb, zone_id = 'santuario_aurora' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'suicune_trial_done'); r := r || E'prueba sin compuertas ni Cala PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba sin compuertas ni Cala: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'ember_suicune'); r := r || E'Brasa sin combate PERMITIDA (BAD)\n'; exception when others then r := r || E'Brasa sin combate: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter7_done'); r := r || E'capítulo 7 sin Brasa PERMITIDO (BAD)\n'; exception when others then r := r || E'capítulo 7 sin Brasa: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'met_cala'); perform public.set_story_flag(mine, 'aurora_compuertas'); perform public.set_story_flag(mine, 'suicune_trial_done');
  r := r || E'cadena hasta la prueba: ok\n';
  tk := public.start_duel(mine, 'suicune'); r := r || 'duelo de Suicune: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'suicune_duel_done'); perform public.set_story_flag(mine, 'ember_suicune'); perform public.set_story_flag(mine, 'chapter7_done');
  r := r || E'cadena hasta el final del capítulo: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 18 · Capítulo 8, Senda del Trueno y Cumbre de la Tormenta (v0.63.0): zonas cerradas sin la Brasa de Suicune, pool salvaje, cofres y banderas.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter6_done":true}'::jsonb, zone_id = 'vigias' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'trueno'); r := r || E'senda sin chapter7_done PERMITIDA (BAD)\n'; exception when others then r := r || E'senda sin chapter7_done: rechazada ok\n'; end;
  begin perform public.set_zone(mine, 'cumbre_tormenta'); r := r || E'cumbre sin chapter7_done PERMITIDA (BAD)\n'; exception when others then r := r || E'cumbre sin chapter7_done: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'tormenta_pararrayos'); r := r || E'prueba de los pararrayos sin chapter7_done PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba de los pararrayos sin chapter7_done: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter6_done":true,"chapter7_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'trueno'); perform public.set_story_flag(mine, 'met_faro'); perform public.set_story_flag(mine, 'met_garra_trueno');
  r := r || E'senda, Faro y Garra con chapter7_done: ok\n';
  begin perform public.open_chest(mine, 'tormenta_cofre'); r := r || E'cofre de la cumbre desde la senda PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre de la cumbre desde la senda: rechazado ok\n'; end;
  res := public.open_chest(mine, 'trueno_cofre'); r := r || 'cofre de la senda: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'trueno_cofre'); r := r || E'segunda apertura PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda apertura: rechazada ok\n'; end;
  perform public.set_zone(mine, 'cumbre_tormenta'); perform public.set_story_flag(mine, 'tormenta_pararrayos');
  r := r || E'cumbre y prueba de los pararrayos: ok\n';
  reset role;
  select count(*) into n from public.wild_zone_pools where zone_id = 'trueno' and types = array['electric','flying'];
  r := r || 'pool de la senda (1 esperado): ' || n || E'\n';
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 19 · Capítulo 8, historia (v0.64.0): la cadena de banderas no se puede saltar y el duelo de Zapdos lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter6_done":true,"chapter7_done":true}'::jsonb, zone_id = 'cumbre_tormenta' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'zapdos_trial_done'); r := r || E'prueba sin pararrayos ni Centella PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba sin pararrayos ni Centella: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'ember_zapdos'); r := r || E'Brasa sin combate PERMITIDA (BAD)\n'; exception when others then r := r || E'Brasa sin combate: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter8_done'); r := r || E'capítulo 8 sin Brasa PERMITIDO (BAD)\n'; exception when others then r := r || E'capítulo 8 sin Brasa: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'met_centella'); perform public.set_story_flag(mine, 'tormenta_pararrayos'); perform public.set_story_flag(mine, 'zapdos_trial_done');
  r := r || E'cadena hasta la prueba: ok\n';
  tk := public.start_duel(mine, 'zapdos'); r := r || 'duelo de Zapdos: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'zapdos_duel_done'); perform public.set_story_flag(mine, 'ember_zapdos'); perform public.set_story_flag(mine, 'chapter8_done');
  r := r || E'cadena hasta el final del capítulo: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;
-- Bloque 20 · Capítulo 9, Llanura de la Tormenta y Santuario del Rayo (v0.65.0): zonas cerradas sin la Brasa de Zapdos, pool salvaje, cofres y banderas.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter7_done":true}'::jsonb, zone_id = 'meadow' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'llanura'); r := r || E'llanura sin chapter8_done PERMITIDA (BAD)\n'; exception when others then r := r || E'llanura sin chapter8_done: rechazada ok\n'; end;
  begin perform public.set_zone(mine, 'santuario_rayo'); r := r || E'santuario sin chapter8_done PERMITIDO (BAD)\n'; exception when others then r := r || E'santuario sin chapter8_done: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'rayo_postes'); r := r || E'prueba de los postes sin chapter8_done PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba de los postes sin chapter8_done: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'met_pelusa'); r := r || E'Pelusa sin chapter8_done PERMITIDA (BAD)\n'; exception when others then r := r || E'Pelusa sin chapter8_done: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter7_done":true,"chapter8_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'llanura'); perform public.set_story_flag(mine, 'met_pelusa');
  r := r || E'llanura y Pelusa con chapter8_done: ok\n';
  begin perform public.open_chest(mine, 'rayo_cofre'); r := r || E'cofre del santuario desde la llanura PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre del santuario desde la llanura: rechazado ok\n'; end;
  res := public.open_chest(mine, 'llanura_cofre'); r := r || 'cofre de la llanura: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'llanura_cofre'); r := r || E'segunda apertura PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda apertura: rechazada ok\n'; end;
  perform public.set_zone(mine, 'santuario_rayo'); perform public.set_story_flag(mine, 'rayo_postes');
  r := r || E'santuario y prueba de los postes: ok\n';
  res := public.open_chest(mine, 'rayo_cofre'); r := r || 'cofre del santuario: ' || res::text || E'\n';
  reset role;
  select count(*) into n from public.wild_zone_pools where zone_id = 'llanura' and types = array['electric','normal'];
  r := r || 'pool de la llanura (1 esperado): ' || n || E'\n';
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 21 · Capítulo 9, historia (v0.66.0): la cadena de banderas no se puede saltar y el duelo de Raikou lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter7_done":true,"chapter8_done":true}'::jsonb, zone_id = 'santuario_rayo' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'raikou_trial_done'); r := r || E'prueba sin postes ni Vislumbre PERMITIDA (BAD)\n'; exception when others then r := r || E'prueba sin postes ni Vislumbre: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'ember_raikou'); r := r || E'Brasa sin combate PERMITIDA (BAD)\n'; exception when others then r := r || E'Brasa sin combate: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'chapter9_done'); r := r || E'capítulo 9 sin Brasa PERMITIDO (BAD)\n'; exception when others then r := r || E'capítulo 9 sin Brasa: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'met_vislumbre'); perform public.set_story_flag(mine, 'rayo_postes'); perform public.set_story_flag(mine, 'raikou_trial_done');
  r := r || E'cadena hasta la prueba: ok\n';
  tk := public.start_duel(mine, 'raikou'); r := r || 'duelo de Raikou: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'raikou_duel_done'); perform public.set_story_flag(mine, 'ember_raikou'); perform public.set_story_flag(mine, 'chapter9_done');
  r := r || E'cadena hasta el final del capítulo: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 22 · Capítulo 10, Ruinas de la Torre Ceniza (v0.67.0): zona cerrada sin la sexta Brasa, pool salvaje y cofre.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter8_done":true}'::jsonb, zone_id = 'ceniza' where id = mine;
  set local role authenticated;
  begin perform public.set_zone(mine, 'ruinas'); r := r || E'ruinas sin chapter9_done PERMITIDAS (BAD)\n'; exception when others then r := r || E'ruinas sin chapter9_done: rechazadas ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter8_done":true,"chapter9_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'ruinas');
  r := r || E'ruinas con chapter9_done: ok\n';
  res := public.open_chest(mine, 'ruinas_cofre'); r := r || 'cofre de las ruinas: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'ruinas_cofre'); r := r || E'segunda apertura PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda apertura: rechazada ok\n'; end;
  reset role;
  select count(*) into n from public.wild_zone_pools where zone_id = 'ruinas' and types = array['ghost','dark'];
  r := r || 'pool de las ruinas (1 esperado): ' || n || E'\n';
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 23 · Capítulo 10, historia (v0.68.0): la cadena de banderas no se puede saltar y el duelo de El Silencio lleva sus datos de jefe.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"chapter8_done":true}'::jsonb, zone_id = 'ceniza' where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'ruinas_arrived'); r := r || E'llegada a las ruinas sin chapter9_done PERMITIDA (BAD)\n'; exception when others then r := r || E'llegada a las ruinas sin chapter9_done: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"chapter8_done":true,"chapter9_done":true}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'act2_done'); r := r || E'fin del acto sin combate PERMITIDO (BAD)\n'; exception when others then r := r || E'fin del acto sin combate: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'silencio_duel_done'); r := r || E'combate sin llegada PERMITIDO (BAD)\n'; exception when others then r := r || E'combate sin llegada: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'ruinas_arrived');
  tk := public.start_duel(mine, 'silencio'); r := r || 'duelo de El Silencio: ' || (tk->'enemies')::text || E'\n';
  perform public.set_story_flag(mine, 'silencio_duel_done'); perform public.set_story_flag(mine, 'act2_done');
  r := r || E'cadena hasta el final del acto: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------

-- ---------------------------------------------------------------------------------------------------------------
-- 24 · Métricas de jugadores (tablas, permisos y funciones internas)
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  other_uid uuid := (select user_id from public.saves where user_id <> (select id from public.profiles where lower(username) = 'danikileitor') limit 1);
  n bigint; v bigint;
begin
  perform public.bump_metric(uid, 'battles_won', 3);
  perform public.bump_metric(uid, 'battles_won', 2);
  select value into v from public.player_metrics where user_id = uid and metric = 'battles_won';
  r := r || 'suma 3+2 = ' || v || E' (+5 sobre el valor previo)\n';
  perform public.max_metric(uid, 'best_streak', 4);
  perform public.max_metric(uid, 'best_streak', 2);
  begin perform public.bump_metric(uid, 'no_existe', 1); r := r || E'clave desconocida ACEPTADA (BAD)\n'; exception when others then r := r || E'clave desconocida: rechazada ok\n'; end;
  begin perform public.bump_metric(uid, 'best_streak', 1); r := r || E'sumar un máximo ACEPTADO (BAD)\n'; exception when others then r := r || E'sumar un máximo: rechazado ok\n'; end;
  begin perform public.set_metric(uid, 'battles_won', 9); r := r || E'fijar una métrica pública ACEPTADO (BAD)\n'; exception when others then r := r || E'fijar una métrica pública: rechazado ok\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', other_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.bump_metric(other_uid, 'battles_won', 1000); r := r || E'jugador llama bump_metric: PERMITIDO (BAD)\n'; exception when others then r := r || E'jugador llama bump_metric: denegado ok\n'; end;
  select count(*) into n from public.player_metrics; r := r || 'jugador lee player_metrics: ' || n || E' filas (0 esperado)\n';
  begin insert into public.player_metrics (user_id, metric, value) values (other_uid, 'battles_won', 99); r := r || E'jugador inserta métrica: PERMITIDO (BAD)\n'; exception when others then r := r || E'jugador inserta métrica: denegado ok\n'; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.player_metrics; r := r || 'admin jugando lee player_metrics: ' || n || E' filas (0 esperado)\n';
  perform set_config('request.headers', '{"x-admin-panel":"1"}', true);
  select count(*) into n from public.player_metrics; r := r || 'admin en el panel lee player_metrics: ' || n || E' filas (>0 esperado)\n';
  begin insert into public.player_metrics (user_id, metric, value) values (uid, 'sessions', 99); r := r || E'admin escribe directo: PERMITIDO (BAD)\n'; exception when others then r := r || E'admin escribe directo: denegado ok\n'; end;
  reset role;
  set local role anon;
  begin perform count(*) from public.player_metrics; r := r || E'anon lee player_metrics: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon lee player_metrics: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 25 · Métricas: las funciones del servidor registran cada acción (se compara antes y después)
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid := (select id from public.saves where user_id = (select id from public.profiles where lower(username) = 'danikileitor') order by updated_at desc limit 1);
  b jsonb; a jsonb; tk jsonb; k text; mem uuid; res jsonb;
  snap text := 'select coalesce(jsonb_object_agg(metric, value), ''{}''::jsonb) from public.player_metrics where user_id = ''' || (select id from public.profiles where lower(username) = 'danikileitor') || '''';
begin
  execute snap into b;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.heal_party(mine);
  perform public.shop_buy(mine, 'potion', 2);
  perform public.shop_sell(mine, 'potion', 1);
  tk := public.start_wild_encounter(mine);
  reset role;
  update public.battle_tickets set created_at = now() - interval '10 seconds' where id = (tk ->> 'ticket')::uuid;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select id into mem from public.party_members where save_id = mine order by slot limit 1;
  res := public.claim_battle((tk ->> 'ticket')::uuid, 'win', jsonb_build_array(jsonb_build_object('id', mem, 'hp', 10, 'shares', true)), '{}'::jsonb);
  reset role;
  execute snap into a;
  foreach k in array array['items_bought','shards_spent','items_sold','shards_earned','wild_battles','battles_won','foes_defeated','exp_gained','best_streak'] loop
    r := r || k || ': ' || coalesce((b ->> k), '0') || ' -> ' || coalesce((a ->> k), '0') || E'\n';
  end loop;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 26 · Métricas: latido del tiempo de juego (nunca más que el tiempo real)
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  n integer;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  n := public.track_play(0);   r := r || 'abre sesión: ' || n || E' (0)\n';
  n := public.track_play(60);  r := r || 'sin tiempo real: ' || n || E' (0)\n';
  reset role;
  update public.play_state set last_beat = now() - interval '70 seconds' where user_id = uid;
  set local role authenticated;
  n := public.track_play(5000); r := r || '70 s de reserva, 5000 declarados: ' || n || E' (70)\n';
  reset role;
  set local role anon;
  begin perform public.track_play(60); r := r || E'anon: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 27 · Acto III, banderas (v0.70.0): la elección es una sola, los finales se excluyen, `requires_any`,
--             y un cofre especial marca su bandera en la misma transacción.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"act2_done":true}'::jsonb, zone_id = 'santuario_alba' where id = mine;
  delete from public.save_chests where save_id = mine and chest_id = 'tmp_eco';
  insert into public.chests (id, zone_id, items, sets_flag) values ('tmp_eco', 'santuario_alba', '[{"item":"potion","qty":1}]', 'eco_moltres');
  set local role authenticated;
  -- Antes de llegar a la Grieta no se puede elegir ni avanzar.
  begin perform public.set_story_flag(mine, 'choice_impose'); r := r || E'elegir sin llegar a la Grieta PERMITIDO (BAD)\n'; exception when others then r := r || E'elegir sin llegar a la Grieta: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'choque_fuego_done'); r := r || E'duelo doble sin llegar PERMITIDO (BAD)\n'; exception when others then r := r || E'duelo doble sin llegar: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'grieta_arrived');
  -- requires_any: llegar no basta; hace falta haber elegido.
  begin perform public.set_story_flag(mine, 'choque_fuego_done'); r := r || E'duelo doble sin elegir PERMITIDO (BAD)\n'; exception when others then r := r || E'duelo doble sin elegir: rechazado ok\n'; end;
  -- La elección: una sola.
  perform public.set_story_flag(mine, 'choice_mediate');
  begin perform public.set_story_flag(mine, 'choice_impose'); r := r || E'segunda elección (imponer) PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda elección (imponer): rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'choice_listen'); r := r || E'segunda elección (escuchar) PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda elección (escuchar): rechazada ok\n'; end;
  perform public.set_story_flag(mine, 'choice_mediate');
  r := r || E'repetir la misma elección: idempotente ok\n';
  perform public.set_story_flag(mine, 'choque_fuego_done');
  r := r || E'duelo doble tras elegir: ok\n';
  -- El final de otra elección no se puede alcanzar aunque se acabe el capítulo.
  reset role;
  update public.saves set story_flags = story_flags || '{"choque_hielo_done":true,"choque_rayo_done":true,"choque_tormenta_done":true,"chapter11_done":true}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'ending_impose'); r := r || E'final de otra elección PERMITIDO (BAD)\n'; exception when others then r := r || E'final de otra elección: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'game_complete'); r := r || E'fin del juego sin final PERMITIDO (BAD)\n'; exception when others then r := r || E'fin del juego sin final: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'ending_seventh'); r := r || E'final oculto sin Ecos PERMITIDO (BAD)\n'; exception when others then r := r || E'final oculto sin Ecos: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'ending_mediate');
  begin perform public.set_story_flag(mine, 'ending_listen'); r := r || E'segundo final PERMITIDO (BAD)\n'; exception when others then r := r || E'segundo final: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'game_complete');
  r := r || E'fin del juego con un final: ok\n';
  begin perform public.set_story_flag(mine, 'trust_raikou'); r := r || E'(trust con game_complete: ok)\n'; exception when others then r := r || E'trust con game_complete RECHAZADO (BAD)\n'; end;
  -- Final oculto: con los seis Ecos y mediar o escuchar, y sin otro final previo.
  reset role;
  update public.saves set story_flags = '{"act2_done":true,"grieta_arrived":true,"choice_listen":true,"choque_fuego_done":true,"choque_hielo_done":true,"choque_rayo_done":true,"choque_tormenta_done":true,"chapter11_done":true,"eco_moltres":true,"eco_entei":true,"eco_articuno":true,"eco_suicune":true,"eco_zapdos":true}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'ending_seventh'); r := r || E'final oculto con 5 Ecos PERMITIDO (BAD)\n'; exception when others then r := r || E'final oculto con 5 Ecos: rechazado ok\n'; end;
  reset role;
  update public.saves set story_flags = story_flags || '{"eco_raikou":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_story_flag(mine, 'ending_seventh');
  r := r || E'final oculto con 6 Ecos y escuchar: ok\n';
  reset role;
  update public.saves set story_flags = story_flags - 'ending_seventh' || '{"choice_listen":false,"choice_impose":true}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'ending_seventh'); r := r || E'final oculto tras imponer PERMITIDO (BAD)\n'; exception when others then r := r || E'final oculto tras imponer: rechazado ok\n'; end;
  -- Cofre especial: marca la bandera al abrirse; si todavía no se puede, el cofre queda cerrado.
  reset role;
  update public.saves set story_flags = '{}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.open_chest(mine, 'tmp_eco'); r := r || E'Eco antes de acabar el Acto II PERMITIDO (BAD)\n'; exception when others then r := r || E'Eco antes de acabar el Acto II: rechazado ok\n'; end;
  reset role;
  r := r || 'cofre quedó cerrado tras el rechazo (0 esperado): ' || (select count(*) from public.save_chests where save_id = mine and chest_id = 'tmp_eco') || E'\n';
  update public.saves set story_flags = '{"act2_done":true}'::jsonb where id = mine;
  set local role authenticated;
  res := public.open_chest(mine, 'tmp_eco');
  r := r || 'Eco abierto: ' || res::text || E'\n';
  reset role;
  r := r || 'bandera eco_moltres marcada (true esperado): ' || coalesce((select story_flags ->> 'eco_moltres' from public.saves where id = mine), 'null') || E'\n';
  set local role authenticated;
  begin perform public.open_chest(mine, 'tmp_eco'); r := r || E'segundo Eco PERMITIDO (BAD)\n'; exception when others then r := r || E'segundo Eco: rechazado ok\n'; end;
  reset role;
  set local role anon;
  begin perform public.set_story_flag(mine, 'grieta_arrived'); r := r || E'anon marca bandera PERMITIDO (BAD)\n'; exception when others then r := r || E'anon marca bandera: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 28 · Duelos de jefe dobles (v0.70.1): dos rivales a la vez; la experiencia, las esquirlas y las métricas
--             cuentan a los dos, y el duelo solo se cobra una vez. Abrir un duelo nuevo anula el ticket anterior.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb; tid uuid; tid2 uuid; res jsonb;
  f0 bigint; b0 bigint; e0 bigint; f1 bigint; b1 bigint; e1 bigint;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  delete from public.save_duels where save_id = mine and duel_id = 'tmp_doble';
  insert into public.duels (id, enemies) values ('tmp_doble',
    '[{"species_id":146,"level":40,"moves":["flamethrower","air-slash"],"ability":"pressure","boss":true},
      {"species_id":244,"level":40,"moves":["sacred-fire","crunch"],"ability":"pressure","boss":true}]');
  select coalesce(max(value), 0) into f0 from public.player_metrics where user_id = uid and metric = 'foes_defeated';
  select coalesce(max(value), 0) into b0 from public.player_metrics where user_id = uid and metric = 'boss_wins';
  select coalesce(max(value), 0) into e0 from public.player_metrics where user_id = uid and metric = 'exp_gained';
  set local role authenticated;
  tk := public.start_duel(mine, 'tmp_doble'); tid := (tk ->> 'ticket')::uuid;
  r := r || 'rivales del ticket (2 esperados): ' || jsonb_array_length(tk -> 'enemies') || E'\n';
  r := r || 'ambos de jefe: ' || (select bool_and((x ->> 'boss')::boolean) from jsonb_array_elements(tk -> 'enemies') x) || E'\n';
  tk := public.start_duel(mine, 'tmp_doble'); tid2 := (tk ->> 'ticket')::uuid;
  reset role; update public.battle_tickets set created_at = now() - interval '1 minute' where id = tid2; set local role authenticated;
  begin
    perform public.claim_battle(tid, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'shares', slot = 0)) from public.party_members where save_id = mine));
    r := r || E'cobrar el ticket anulado PERMITIDO (BAD)\n';
  exception when others then r := r || E'cobrar el ticket anulado por uno nuevo: rechazado ok\n'; end;
  res := public.claim_battle(tid2, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'shares', slot = 0)) from public.party_members where save_id = mine));
  r := r || 'duelo doble ganado: pagado=' || (res ->> 'rewarded') || E' (true)\n';
  reset role;
  select coalesce(max(value), 0) into f1 from public.player_metrics where user_id = uid and metric = 'foes_defeated';
  select coalesce(max(value), 0) into b1 from public.player_metrics where user_id = uid and metric = 'boss_wins';
  select coalesce(max(value), 0) into e1 from public.player_metrics where user_id = uid and metric = 'exp_gained';
  r := r || 'foes_defeated +' || (f1 - f0) || ' (2), boss_wins +' || (b1 - b0) || ' (1), exp ganada ' || (e1 - e0) || E' (>0)\n';
  set local role authenticated;
  begin perform public.start_duel(mine, 'tmp_doble'); r := r || E'repetir el duelo doble PERMITIDO (BAD)\n'; exception when others then r := r || E'repetir el duelo doble: rechazado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Bloque 29 · Capítulo 11, zonas (v0.72.0): el Camino de la Grieta y La Grieta exigen `act2_done`; Calma también;
--             cada cofre solo se abre en su zona y una vez; los salvajes del camino son de roca, tierra o acero.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; res jsonb; tk jsonb; n integer; mn integer; mx integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{}'::jsonb, zone_id = 'ruinas' where id = mine;
  delete from public.save_chests where save_id = mine and chest_id in ('camino_grieta_cofre', 'grieta_cofre');
  set local role authenticated;
  begin perform public.set_zone(mine, 'camino_grieta'); r := r || E'Camino sin act2_done PERMITIDO (BAD)\n'; exception when others then r := r || E'Camino sin act2_done: rechazado ok\n'; end;
  begin perform public.set_zone(mine, 'grieta'); r := r || E'Grieta sin act2_done PERMITIDA (BAD)\n'; exception when others then r := r || E'Grieta sin act2_done: rechazada ok\n'; end;
  begin perform public.set_story_flag(mine, 'met_calma'); r := r || E'Calma sin act2_done PERMITIDA (BAD)\n'; exception when others then r := r || E'Calma sin act2_done: rechazada ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"act2_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_zone(mine, 'camino_grieta');
  perform public.set_story_flag(mine, 'met_calma');
  r := r || E'Camino y Calma con act2_done: ok\n';
  begin perform public.open_chest(mine, 'grieta_cofre'); r := r || E'cofre de la Grieta desde el Camino PERMITIDO (BAD)\n'; exception when others then r := r || E'cofre de la Grieta desde el Camino: rechazado ok\n'; end;
  res := public.open_chest(mine, 'camino_grieta_cofre');
  r := r || 'cofre del Camino: ' || res::text || E'\n';
  begin perform public.open_chest(mine, 'camino_grieta_cofre'); r := r || E'segundo cofre del Camino PERMITIDO (BAD)\n'; exception when others then r := r || E'segundo cofre del Camino: rechazado ok\n'; end;
  perform public.set_zone(mine, 'grieta');
  res := public.open_chest(mine, 'grieta_cofre');
  r := r || 'cofre de la Grieta: ' || res::text || E'\n';
  perform public.set_zone(mine, 'camino_grieta');
  n := 0;
  for i in 1..40 loop
    tk := public.start_wild_encounter(mine);
    if exists (select 1 from jsonb_array_elements(tk -> 'enemies') e join public.species s on s.id = (e ->> 'species_id')::integer where not (s.types && array['rock','ground','steel'])) then n := n + 1; end if;
  end loop;
  r := r || 'salvajes fuera de tipo en 40 encuentros (0 esperado): ' || n || E'\n';
  select min((e ->> 'level')::integer), max((e ->> 'level')::integer) into mn, mx from (select jsonb_array_elements(public.start_wild_encounter(mine) -> 'enemies') e) q;
  r := r || 'niveles del último encuentro: ' || mn || '-' || mx || E' (36-40)\n';
  perform public.set_zone(mine, 'grieta');
  begin perform public.start_wild_encounter(mine); r := r || E'encuentro salvaje en la Grieta PERMITIDO (BAD)\n'; exception when others then r := r || E'encuentro salvaje en la Grieta: rechazado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 30. Los tres duelos dobles del Choque: dos jefes cada uno, y la cadena fuego, hielo, rayo no se puede saltar.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb;
  d text;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = (select coalesce(jsonb_object_agg(f, true), '{}'::jsonb) from unnest(array['prologue_done','chapter1_done','chapter2_done','chapter3_done','chapter4_done','chapter5_done','chapter6_done','chapter7_done','chapter8_done','chapter9_done','ruinas_arrived','silencio_duel_done','act2_done']) f) where id = mine;
  delete from public.save_duels where save_id = mine and duel_id like 'choque_%';
  set local role authenticated;
  for d in select unnest(array['choque_fuego','choque_hielo','choque_rayo']) loop
    tk := public.start_duel(mine, d);
    r := r || d || ': rivales=' || jsonb_array_length(tk -> 'enemies') || ', todos jefe=' || (select bool_and((x ->> 'boss')::boolean) from jsonb_array_elements(tk -> 'enemies') x) || E'\n';
  end loop;
  begin perform public.set_story_flag(mine, 'choque_fuego_done'); r := r || E'fuego sin llegar ni elegir PERMITIDO (BAD)\n'; exception when others then r := r || E'fuego sin llegar ni elegir: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'grieta_arrived');
  begin perform public.set_story_flag(mine, 'choque_fuego_done'); r := r || E'fuego sin elección PERMITIDO (BAD)\n'; exception when others then r := r || E'fuego sin elección: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'choice_mediate');
  begin perform public.set_story_flag(mine, 'choque_hielo_done'); r := r || E'hielo antes que fuego PERMITIDO (BAD)\n'; exception when others then r := r || E'hielo antes que fuego: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'choque_rayo_done'); r := r || E'rayo antes que hielo PERMITIDO (BAD)\n'; exception when others then r := r || E'rayo antes que hielo: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'choque_fuego_done');
  perform public.set_story_flag(mine, 'choque_hielo_done');
  perform public.set_story_flag(mine, 'choque_rayo_done');
  r := r || E'cadena fuego, hielo, rayo en orden: ok\n';
  begin perform public.set_story_flag(mine, 'choice_impose'); r := r || E'segunda elección PERMITIDA (BAD)\n'; exception when others then r := r || E'segunda elección: rechazada ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 31. La tormenta del Día Partido: jefe único de nivel 52, y chapter11_done solo tras ganarla (y tras los tres duelos).
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; tk jsonb; tid uuid; res jsonb;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = (select coalesce(jsonb_object_agg(f, true), '{}'::jsonb) from unnest(array['prologue_done','chapter1_done','chapter2_done','chapter3_done','chapter4_done','chapter5_done','chapter6_done','chapter7_done','chapter8_done','chapter9_done','ruinas_arrived','silencio_duel_done','act2_done']) f) where id = mine;
  delete from public.save_duels where save_id = mine and duel_id like 'choque_%';
  set local role authenticated;
  tk := public.start_duel(mine, 'choque_tormenta');
  tid := (tk ->> 'ticket')::uuid;
  r := r || 'tormenta: rivales=' || jsonb_array_length(tk -> 'enemies') || ', especie=' || (tk -> 'enemies' -> 0 ->> 'species_id') || ', nivel=' || (tk -> 'enemies' -> 0 ->> 'level') || ', jefe=' || (tk -> 'enemies' -> 0 ->> 'boss') || E'\n';
  begin perform public.set_story_flag(mine, 'chapter11_done'); r := r || E'chapter11 sin tormenta PERMITIDO (BAD)\n'; exception when others then r := r || E'chapter11 sin tormenta: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'choque_tormenta_done'); r := r || E'tormenta sin los tres duelos PERMITIDA (BAD)\n'; exception when others then r := r || E'tormenta sin los tres duelos: rechazada ok\n'; end;
  perform public.set_story_flag(mine, 'grieta_arrived');
  perform public.set_story_flag(mine, 'choice_listen');
  perform public.set_story_flag(mine, 'choque_fuego_done');
  perform public.set_story_flag(mine, 'choque_hielo_done');
  begin perform public.set_story_flag(mine, 'choque_tormenta_done'); r := r || E'tormenta sin rayo PERMITIDA (BAD)\n'; exception when others then r := r || E'tormenta sin rayo: rechazada ok\n'; end;
  perform public.set_story_flag(mine, 'choque_rayo_done');
  begin perform public.set_story_flag(mine, 'chapter11_done'); r := r || E'chapter11 antes de la tormenta PERMITIDO (BAD)\n'; exception when others then r := r || E'chapter11 antes de la tormenta: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'choque_tormenta_done');
  perform public.set_story_flag(mine, 'chapter11_done');
  r := r || E'cadena rayo, tormenta, chapter11: ok\n';
  reset role; update public.battle_tickets set created_at = now() - interval '1 minute' where id = tid; set local role authenticated;
  res := public.claim_battle(tid, 'win', (select jsonb_agg(jsonb_build_object('id', id, 'hp', current_hp, 'shares', slot = 0)) from public.party_members where save_id = mine));
  r := r || 'duelo ganado pagado=' || (res ->> 'rewarded') || E' (true)\n';
  begin perform public.start_duel(mine, 'choque_tormenta'); r := r || E'repetir la tormenta PERMITIDO (BAD)\n'; exception when others then r := r || E'repetir la tormenta: rechazado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 32. Los Ecos Perdidos: cofres que marcan su bandera, cerrados antes de act2_done, una sola vez y solo en su zona.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; items jsonb; n integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set zone_id = 'santuario_alba', story_flags = '{"prologue_done":true,"chapter1_done":true,"chapter2_done":true,"chapter3_done":true,"chapter4_done":true}'::jsonb where id = mine;
  delete from public.save_chests where save_id = mine and chest_id like 'eco_%';
  set local role authenticated;
  begin perform public.open_chest(mine, 'eco_moltres_cofre'); r := r || E'Eco sin act2_done PERMITIDO (BAD)\n'; exception when others then r := r || E'Eco sin act2_done: rechazado ok\n'; end;
  reset role;
  select count(*) into n from public.save_chests where save_id = mine and chest_id = 'eco_moltres_cofre';
  r := r || 'cofre tras el rechazo sigue cerrado (0 esperado): ' || n || E'\n';
  update public.saves set story_flags = story_flags || '{"chapter5_done":true,"chapter6_done":true,"chapter7_done":true,"chapter8_done":true,"chapter9_done":true,"ruinas_arrived":true,"silencio_duel_done":true,"act2_done":true}'::jsonb where id = mine;
  set local role authenticated;
  items := public.open_chest(mine, 'eco_moltres_cofre');
  reset role;
  r := r || 'Eco abierto: ' || items::text || E'\n';
  r := r || 'bandera eco_moltres marcada (true): ' || coalesce((select story_flags ->> 'eco_moltres' from public.saves where id = mine), 'null') || E'\n';
  set local role authenticated;
  begin perform public.open_chest(mine, 'eco_moltres_cofre'); r := r || E'abrir dos veces PERMITIDO (BAD)\n'; exception when others then r := r || E'abrir dos veces: rechazado ok\n'; end;
  begin perform public.open_chest(mine, 'eco_entei_cofre'); r := r || E'Eco de otra zona PERMITIDO (BAD)\n'; exception when others then r := r || E'Eco de otra zona: rechazado ok\n'; end;
  reset role;
  update public.saves set story_flags = story_flags || '{"eco_entei":true,"eco_articuno":true,"eco_suicune":true,"eco_zapdos":true,"eco_raikou":true,"grieta_arrived":true,"choice_listen":true,"choque_fuego_done":true,"choque_hielo_done":true,"choque_rayo_done":true,"choque_tormenta_done":true,"chapter11_done":true}'::jsonb where id = mine;
  set local role authenticated;
  perform public.set_story_flag(mine, 'ending_seventh');
  r := r || E'final oculto con los seis Ecos y escuchar: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 33. Los finales: game_complete solo tras un final, un solo final, el oculto exige los seis Ecos y mediar o escuchar.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid;
  base text := '"prologue_done":true,"chapter1_done":true,"chapter2_done":true,"chapter3_done":true,"chapter4_done":true,"chapter5_done":true,"chapter6_done":true,"chapter7_done":true,"chapter8_done":true,"chapter9_done":true,"ruinas_arrived":true,"silencio_duel_done":true,"act2_done":true,"grieta_arrived":true,"choque_fuego_done":true,"choque_hielo_done":true,"choque_rayo_done":true,"choque_tormenta_done":true,"chapter11_done":true';
  ecos text := '"eco_moltres":true,"eco_entei":true,"eco_articuno":true,"eco_suicune":true,"eco_zapdos":true,"eco_raikou":true';
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  -- Escuchar, sin Ecos
  reset role;
  update public.saves set story_flags = ('{' || base || ',"choice_listen":true}')::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'game_complete'); r := r || E'game_complete sin final PERMITIDO (BAD)\n'; exception when others then r := r || E'game_complete sin final: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'ending_impose'); r := r || E'final de otra elección PERMITIDO (BAD)\n'; exception when others then r := r || E'final de otra elección: rechazado ok\n'; end;
  begin perform public.set_story_flag(mine, 'ending_seventh'); r := r || E'final oculto sin Ecos PERMITIDO (BAD)\n'; exception when others then r := r || E'final oculto sin Ecos: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'ending_listen');
  begin perform public.set_story_flag(mine, 'ending_mediate'); r := r || E'segundo final PERMITIDO (BAD)\n'; exception when others then r := r || E'segundo final: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'game_complete');
  r := r || E'escuchar → ending_listen → game_complete: ok\n';
  -- Imponer con los seis Ecos: el final oculto sigue vetado
  reset role;
  update public.saves set story_flags = ('{' || base || ',' || ecos || ',"choice_impose":true}')::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'ending_seventh'); r := r || E'oculto tras imponer PERMITIDO (BAD)\n'; exception when others then r := r || E'oculto tras imponer: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'ending_impose');
  r := r || E'imponer con los seis Ecos → ending_impose: ok\n';
  -- Mediar con los seis Ecos: el oculto sí
  reset role;
  update public.saves set story_flags = ('{' || base || ',' || ecos || ',"choice_mediate":true}')::jsonb where id = mine;
  set local role authenticated;
  perform public.set_story_flag(mine, 'ending_seventh');
  begin perform public.set_story_flag(mine, 'ending_mediate'); r := r || E'normal tras el oculto PERMITIDO (BAD)\n'; exception when others then r := r || E'normal tras el oculto: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'game_complete');
  r := r || E'mediar con los seis Ecos → ending_seventh → game_complete: ok\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 34. Lumen evoluciona tras el final: lumen_evolved solo con game_complete.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid;
  base text := '"prologue_done":true,"chapter1_done":true,"chapter2_done":true,"chapter3_done":true,"chapter4_done":true,"chapter5_done":true,"chapter6_done":true,"chapter7_done":true,"chapter8_done":true,"chapter9_done":true,"ruinas_arrived":true,"silencio_duel_done":true,"act2_done":true,"grieta_arrived":true,"choque_fuego_done":true,"choque_hielo_done":true,"choque_rayo_done":true,"choque_tormenta_done":true,"chapter11_done":true,"choice_mediate":true,"ending_mediate":true';
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = ('{' || base || '}')::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'lumen_evolved'); r := r || E'lumen_evolved sin game_complete PERMITIDO (BAD)\n'; exception when others then r := r || E'lumen_evolved sin game_complete: rechazado ok\n'; end;
  perform public.set_story_flag(mine, 'game_complete');
  perform public.set_story_flag(mine, 'lumen_evolved');
  r := r || E'game_complete → lumen_evolved: ok\n';
  reset role;
  update public.saves set story_flags = '{"prologue_done":true}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.set_story_flag(mine, 'lumen_evolved'); r := r || E'lumen_evolved al principio PERMITIDO (BAD)\n'; exception when others then r := r || E'lumen_evolved al principio: rechazado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 35. Reclutar a un Guardián: solo tras game_complete, con su prueba ganada (save_duels), una vez, con el equipo
--     completo hay que liberar a alguien y el Guardián queda como Pokémon de la historia (no se puede liberar).
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; total integer; rel uuid; res jsonb; lv integer; locked boolean; sp integer;
begin
  select id into mine from public.saves where user_id = uid order by updated_at desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.saves set story_flags = '{"prologue_done":true}'::jsonb where id = mine;
  delete from public.save_duels where save_id = mine and duel_id like 'trust_%';
  select count(*) into total from public.party_members where save_id = mine;
  select id into rel from public.party_members where save_id = mine and not is_starter and not story_locked order by slot desc limit 1;
  set local role authenticated;
  begin perform public.recruit_guardian(mine, 'moltres'); r := r || E'sin game_complete PERMITIDO (BAD)\n'; exception when others then r := r || E'sin game_complete: rechazado ok\n'; end;
  reset role;
  update public.saves set story_flags = '{"prologue_done":true,"game_complete":true}'::jsonb where id = mine;
  set local role authenticated;
  begin perform public.recruit_guardian(mine, 'moltres'); r := r || E'sin ganar la prueba PERMITIDO (BAD)\n'; exception when others then r := r || E'sin ganar la prueba: rechazado ok\n'; end;
  begin perform public.recruit_guardian(mine, 'mew'); r := r || E'guardián inventado PERMITIDO (BAD)\n'; exception when others then r := r || E'guardián inventado: rechazado ok\n'; end;
  reset role;
  insert into public.save_duels (save_id, duel_id) values (mine, 'trust_moltres');
  set local role authenticated;
  if total >= 8 then
    begin perform public.recruit_guardian(mine, 'moltres'); r := r || E'equipo lleno sin liberar PERMITIDO (BAD)\n'; exception when others then r := r || E'equipo lleno sin liberar: rechazado ok\n'; end;
    res := public.recruit_guardian(mine, 'moltres', rel);
  else
    begin perform public.recruit_guardian(mine, 'moltres', rel); r := r || E'liberar con hueco libre PERMITIDO (BAD)\n'; exception when others then r := r || E'liberar con hueco libre: rechazado ok\n'; end;
    res := public.recruit_guardian(mine, 'moltres');
  end if;
  reset role;
  select level, story_locked, species_id into lv, locked, sp from public.party_members where id = (res ->> 'id')::uuid;
  r := r || 'Moltres unido: especie=' || sp || ', nivel=' || lv || ', story_locked=' || locked || E'\n';
  set local role authenticated;
  begin perform public.recruit_guardian(mine, 'moltres'); r := r || E'reclutar dos veces PERMITIDO (BAD)\n'; exception when others then r := r || E'reclutar dos veces: rechazado ok\n'; end;
  begin perform public.release_party_member((res ->> 'id')::uuid); r := r || E'liberar al Guardián PERMITIDO (BAD)\n'; exception when others then r := r || E'liberar al Guardián: rechazado ok\n'; end;
  begin perform public.recruit_guardian(mine, 'entei'); r := r || E'otro Guardián sin su prueba PERMITIDO (BAD)\n'; exception when others then r := r || E'otro Guardián sin su prueba: rechazado ok\n'; end;
  set local role anon;
  begin perform public.recruit_guardian(mine, 'raikou'); r := r || E'anon PERMITIDO (BAD)\n'; exception when others then r := r || E'anon: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 36. Surtido de Garra por tienda: cada zona vende solo lo suyo, vender vale en cualquier sitio, y todo el surtido se
-- puede comprar en su tienda. Esperado: prado compra poción ok, revive y piedra de fuego rechazados; alba compra piedra
-- de fuego ok y poción rechazada; ceniza (sin tienda) rechaza; vender fuera de tienda ok; compras de todo el surtido 30.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid;
  pairs text[][] := (select array_agg(array[zone_id, item_id]) from public.shop_stock);
  i integer;
begin
  select id into mine from public.saves where user_id = uid;
  update public.saves set money = 100000, zone_id = 'meadow' where id = mine;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.shop_buy(mine, 'potion', 1); r := r || E'prado compra poción: ok\n';
  begin perform public.shop_buy(mine, 'revive', 1); r := r || E'prado compra revive: PERMITIDO (BAD)\n'; exception when others then r := r || E'prado compra revive: rechazado ok\n'; end;
  begin perform public.shop_buy(mine, 'fire-stone', 1); r := r || E'prado compra piedra fuego: PERMITIDO (BAD)\n'; exception when others then r := r || E'prado compra piedra fuego: rechazado ok\n'; end;
  reset role; update public.saves set zone_id = 'alba' where id = mine; set local role authenticated;
  perform public.shop_buy(mine, 'fire-stone', 1); r := r || E'alba compra piedra fuego: ok\n';
  begin perform public.shop_buy(mine, 'potion', 1); r := r || E'alba compra poción: PERMITIDO (BAD)\n'; exception when others then r := r || E'alba compra poción: rechazado ok\n'; end;
  reset role; update public.saves set zone_id = 'ceniza' where id = mine; set local role authenticated;
  begin perform public.shop_buy(mine, 'potion', 1); r := r || E'ceniza compra poción: PERMITIDO (BAD)\n'; exception when others then r := r || E'ceniza compra poción: rechazado ok\n'; end;
  perform public.shop_sell(mine, 'potion', 1); r := r || E'vender fuera de tienda: ok\n';
  for i in 1 .. array_length(pairs, 1) loop
    reset role; update public.saves set zone_id = pairs[i][1] where id = mine; set local role authenticated;
    perform public.shop_buy(mine, pairs[i][2], 1);
  end loop;
  r := r || 'compras de todo el surtido: ' || array_length(pairs, 1) || E' (30)\n';
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 37. Tienda de Garra editable: cualquiera lee surtido y precios, solo un administrador los cambia, y el servidor aplica
-- el cambio en la siguiente compra. Esperado: anon lee 30 filas de surtido y 18 de precios y no puede borrar; un
-- jugador normal no cambia nada (0 filas, inserción denegada); el administrador cambia un precio (1 fila), no puede
-- poner 0 ni renombrar, la poción a 100 gasta 100, añade revivir al Prado y se compra, quita el antídoto y se rechaza,
-- y un objeto inexistente se rechaza.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  other_uid uuid := (select user_id from public.saves where user_id <> uid limit 1);
  mine uuid;
  n integer;
  m1 integer; m2 integer;
begin
  select id into mine from public.saves where user_id = uid;
  update public.saves set money = 100000, zone_id = 'meadow' where id = mine;
  set local role anon;
  select count(*) into n from public.shop_stock; r := r || 'anon lee surtido: ' || n || E' (30)\n';
  select count(*) into n from public.shop_items; r := r || 'anon lee precios: ' || n || E' (18)\n';
  begin delete from public.shop_stock where zone_id = 'meadow'; r := r || E'anon borra surtido: PERMITIDO (BAD)\n'; exception when others then r := r || E'anon borra surtido: denegado ok\n'; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', other_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.shop_items set base_price = 1 where item_id = 'potion'; get diagnostics n = row_count; r := r || 'jugador cambia precio (filas, 0 esperado): ' || n || E'\n';
  begin insert into public.shop_stock values ('meadow', 'revive'); r := r || E'jugador añade surtido: PERMITIDO (BAD)\n'; exception when others then r := r || E'jugador añade surtido: denegado ok\n'; end;
  delete from public.shop_stock where zone_id = 'meadow'; get diagnostics n = row_count; r := r || 'jugador quita surtido (filas, 0 esperado): ' || n || E'\n';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.shop_items set base_price = 100 where item_id = 'potion'; get diagnostics n = row_count; r := r || 'admin cambia precio (filas, 1 esperado): ' || n || E'\n';
  begin update public.shop_items set base_price = 0 where item_id = 'potion'; r := r || E'precio 0: PERMITIDO (BAD)\n'; exception when others then r := r || E'precio 0: rechazado ok\n'; end;
  begin update public.shop_items set item_id = 'otra' where item_id = 'potion'; r := r || E'renombrar objeto: PERMITIDO (BAD)\n'; exception when others then r := r || E'renombrar objeto: denegado ok\n'; end;
  select money into m1 from public.saves where id = mine;
  perform public.shop_buy(mine, 'potion', 1);
  select money into m2 from public.saves where id = mine;
  r := r || 'poción a 100 (gasta 100 esperado): ' || (m1 - m2) || E'\n';
  insert into public.shop_stock values ('meadow', 'revive');
  perform public.shop_buy(mine, 'revive', 1); r := r || E'admin añade revivir al Prado y se compra: ok\n';
  delete from public.shop_stock where zone_id = 'meadow' and item_id = 'antidote';
  begin perform public.shop_buy(mine, 'antidote', 1); r := r || E'antídoto quitado, se compra: PERMITIDO (BAD)\n'; exception when others then r := r || E'antídoto quitado: rechazado ok\n'; end;
  begin insert into public.shop_stock values ('meadow', 'master-ball'); r := r || E'objeto inexistente en surtido: PERMITIDO (BAD)\n'; exception when others then r := r || E'objeto inexistente en surtido: rechazado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 38. Varias partidas: open_save marca la partida como jugada ahora, solo la propia, y la fecha no se escribe a mano.
-- Esperado: ninguna partida sin fecha, open_save sube la mía (true), una ajena se rechaza, escribir la fecha a mano
-- afecta a 0 filas, la ajena no cambia (true) y un anónimo se deniega.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; other uuid;
  before_t timestamptz; after_t timestamptz; other_t timestamptz; after_other timestamptz;
  n integer;
begin
  select id into mine from public.saves where user_id = uid;
  select id into other from public.saves where user_id <> uid limit 1;
  select count(*) into n from public.saves where last_played_at is null; r := r || 'partidas sin fecha (0): ' || n || E'\n';
  select last_played_at into before_t from public.saves where id = mine;
  select last_played_at into other_t from public.saves where id = other;
  update public.saves set last_played_at = now() - interval '2 days' where id = mine;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.open_save(mine);
  reset role;
  select last_played_at into after_t from public.saves where id = mine;
  r := r || 'open_save sube la fecha de la mía (esperado true): ' || (after_t > now() - interval '1 minute') || E'\n';
  set local role authenticated;
  begin perform public.open_save(other); r := r || E'open_save de una ajena: PERMITIDO (BAD)\n'; exception when others then r := r || E'open_save de una ajena: rechazado ok\n'; end;
  begin update public.saves set last_played_at = now() where id = mine; get diagnostics n = row_count; r := r || 'escribir la fecha a mano (filas, 0 esperado): ' || n || E'\n'; exception when others then r := r || E'escribir la fecha a mano: denegado ok\n'; end;
  reset role;
  select last_played_at into after_other from public.saves where id = other;
  r := r || 'la ajena no cambió (esperado true): ' || (after_other = other_t) || E'\n';
  set local role anon;
  begin perform public.open_save(mine); r := r || E'anon PERMITIDO (BAD)\n'; exception when others then r := r || E'anon: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;


-- ---------------------------------------------------------------------------------------------------------------
-- 39. Borrar partidas: delete_save borra la partida propia con todo lo suyo, nunca una ajena, y no toca las métricas.
-- Esperado: creo una partida de prueba con equipo, mochila y cofre, la borro (0 partidas, 0 miembros, 0 objetos, 0 cofres),
-- la mía de siempre sigue (true), una ajena se rechaza y sigue existiendo, borrar directamente afecta a 0 filas,
-- las métricas siguen y un anónimo se deniega.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  uid uuid := (select id from public.profiles where lower(username) = 'danikileitor');
  mine uuid; other uuid; tmp uuid;
  starter integer;
  n integer; m_before bigint; m_after bigint;
begin
  select id into mine from public.saves where user_id = uid order by created_at limit 1;
  select id into other from public.saves where user_id <> uid limit 1;
  select starter_species_id into starter from public.saves where id = mine;
  select coalesce(sum(value), 0) into m_before from public.player_metrics where user_id = uid;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  tmp := (public.create_game(starter) ->> 'id')::uuid;
  reset role;
  insert into public.save_items (save_id, item_id, quantity) values (tmp, 'potion', 3);
  insert into public.save_chests (save_id, chest_id) select tmp, id from public.chests limit 1;
  select count(*) into n from public.party_members where save_id = tmp; r := r || 'partida de prueba: miembros (1 esperado): ' || n || E'\n';
  set local role authenticated;
  perform public.delete_save(tmp);
  reset role;
  select count(*) into n from public.saves where id = tmp; r := r || 'partida borrada (0): ' || n || E'\n';
  select count(*) into n from public.party_members where save_id = tmp; r := r || 'su equipo (0): ' || n || E'\n';
  select count(*) into n from public.save_items where save_id = tmp; r := r || 'su mochila (0): ' || n || E'\n';
  select count(*) into n from public.save_chests where save_id = tmp; r := r || 'sus cofres (0): ' || n || E'\n';
  r := r || 'mi partida de siempre sigue (esperado true): ' || exists (select 1 from public.saves where id = mine) || E'\n';
  set local role authenticated;
  begin perform public.delete_save(other); r := r || E'borrar una ajena: PERMITIDO (BAD)\n'; exception when others then r := r || E'borrar una ajena: rechazado ok\n'; end;
  begin delete from public.saves where id = mine; get diagnostics n = row_count; r := r || 'borrar directamente (filas, 0 esperado): ' || n || E'\n'; exception when others then r := r || E'borrar directamente: denegado ok\n'; end;
  reset role;
  r := r || 'la ajena sigue (esperado true): ' || exists (select 1 from public.saves where id = other) || E'\n';
  r := r || 'la mía sigue tras intentar borrar directo (esperado true): ' || exists (select 1 from public.saves where id = mine) || E'\n';
  select coalesce(sum(value), 0) into m_after from public.player_metrics where user_id = uid;
  r := r || 'métricas intactas (esperado true): ' || (m_after >= m_before) || E'\n';
  set local role anon;
  begin perform public.delete_save(mine); r := r || E'anon PERMITIDO (BAD)\n'; exception when others then r := r || E'anon: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 40. Revisión #210: tras envolver auth.uid() en (select ...), cada jugador sigue viendo solo lo suyo
--     y un jugador normal no puede escribir en el registro de administración.
-- ---------------------------------------------------------------------------------------------------------------
do $$
declare
  r text := '';
  other_uid uuid := (select user_id from public.saves where user_id <> (select id from public.profiles where lower(username) = 'danikileitor') limit 1);
  n bigint;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', other_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.saves where user_id <> other_uid; r := r || 'partidas de otros visibles (0): ' || n || E'\n';
  select count(*) into n from public.saves where user_id = other_uid; r := r || 'las suyas visibles (>0): ' || n || E'\n';
  select count(*) into n from public.party_members m where not exists (select 1 from public.saves s where s.id = m.save_id and s.user_id = other_uid); r := r || 'equipo ajeno visible (0): ' || n || E'\n';
  select count(*) into n from public.save_items i where not exists (select 1 from public.saves s where s.id = i.save_id and s.user_id = other_uid); r := r || 'mochila ajena visible (0): ' || n || E'\n';
  select count(*) into n from public.save_chests c where not exists (select 1 from public.saves s where s.id = c.save_id and s.user_id = other_uid); r := r || 'cofres ajenos visibles (0): ' || n || E'\n';
  begin insert into public.admin_log (admin_id, action) values (other_uid, 'x'); r := r || E'escribir en registro admin: PERMITIDO (BAD)\n'; exception when others then r := r || E'escribir en registro admin: denegado ok\n'; end;
  reset role;
  raise exception E'RESULT\n%', r;
end $$;
