-- Métricas de jugadores (2/6): las funciones del servidor registran cada acción.
--  · Solo se anota lo que el servidor ya ha validado, dentro de la misma transacción que la acción.
--  · Las estadísticas que declara el navegador (Pokémon propios debilitados) se acotan: solo cuentan los miembros que tenían PS > 0
--    y acaban en 0, y nunca más que el equipo enviado.
--  · Se redefinen: claim_battle, create_game, evolve_member, heal_party, open_chest, recruit_from_ticket, release_party_member,
--    set_story_flag, set_zone, shop_buy, shop_craft, shop_sell y use_item.

create or replace function public.claim_battle(p_ticket uuid, p_outcome text, p_team jsonb, p_items_used jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  t public.battle_tickets;
  s public.saves;
  m public.party_members;
  win boolean := p_outcome = 'win';
  rewards boolean := false;
  rep jsonb;
  e jsonb;
  it record;
  dr record;
  sp integer;
  seen uuid[] := '{}';
  total_levels integer := 0;
  n_share integer := 0;
  each_exp integer := 0;
  earned integer := 0;
  loot jsonb := '{}'::jsonb;
  new_offers jsonb := '[]'::jsonb;
  members jsonb := '[]'::jsonb;
  max_hp integer;
  new_max integer;
  hp_in integer;
  hp_out integer;
  new_status text;
  new_held text;
  new_lvl integer;
  new_exp bigint;
  new_friend integer;
  shares boolean;
  gained integer;
  qty integer;
  inserted integer;
  fainted integer := 0;
  exp_total bigint := 0;
  lvls_total integer := 0;
  items_total integer := 0;
  streak bigint := 0;
  was_boss boolean := false;
begin
  if p_outcome not in ('win', 'loss', 'flee') then raise exception 'Resultado no válido'; end if;
  if p_team is null or jsonb_typeof(p_team) <> 'array' or jsonb_array_length(p_team) > 8 then raise exception 'Equipo no válido'; end if;
  if p_items_used is null or jsonb_typeof(p_items_used) <> 'object' then raise exception 'Objetos no válidos'; end if;

  select * into t from public.battle_tickets where id = p_ticket for update;
  if not found then raise exception 'Combate no válido'; end if;
  select * into s from public.saves where id = t.save_id and user_id = auth.uid() for update;
  if not found then raise exception 'Combate no válido'; end if;
  if t.claimed_at is not null then raise exception 'Este combate ya se cobró'; end if;
  if t.expires_at < now() then raise exception 'Este combate ha caducado'; end if;
  if win and now() - t.created_at < interval '4 seconds' then raise exception 'Combate demasiado corto'; end if;

  for e in select * from jsonb_array_elements(t.enemies) loop
    total_levels := total_levels + (e ->> 'level')::integer;
  end loop;

  if win then
    if t.kind = 'duel' then
      insert into public.save_duels (save_id, duel_id) values (t.save_id, t.duel_id) on conflict do nothing;
      get diagnostics inserted = row_count;
      rewards := inserted = 1;
    else
      rewards := true;
    end if;
  end if;

  if rewards then
    select count(*) into n_share from jsonb_array_elements(p_team) r where coalesce((r ->> 'shares')::boolean, false) and coalesce((r ->> 'hp')::integer, 0) > 0;
    if n_share > 4 then raise exception 'Equipo no válido'; end if;
    if n_share > 0 then each_exp := greatest(1, floor((total_levels * public.setting('exp.per_enemy_level')) / n_share)::integer); end if;
  end if;

  for rep in select * from jsonb_array_elements(p_team) loop
    select * into m from public.party_members where id = (rep ->> 'id')::uuid and save_id = s.id;
    if not found or m.id = any (seen) then raise exception 'Miembro del equipo no válido'; end if;
    seen := seen || m.id;

    max_hp := public.calc_max_hp(m.species_id, m.level);
    hp_in := greatest(0, least(coalesce((rep ->> 'hp')::integer, 0), max_hp));
    if m.current_hp > 0 and hp_in = 0 then fainted := fainted + 1; end if;
    new_status := nullif(rep ->> 'status', '');
    if new_status is not null and new_status not in ('paralysis', 'burn', 'poison', 'sleep', 'freeze') then new_status := null; end if;
    new_held := nullif(rep ->> 'held_item', '');
    if new_held is distinct from m.held_item then new_held := null; end if;
    new_lvl := m.level;
    new_exp := m.exp;
    new_friend := m.friendship;
    hp_out := hp_in;
    shares := rewards and coalesce((rep ->> 'shares')::boolean, false) and hp_in > 0;

    if shares then
      new_exp := greatest(m.exp, public.exp_for_level(m.level)) + each_exp;
      new_lvl := public.level_for_exp(new_exp);
      gained := new_lvl - m.level;
      exp_total := exp_total + each_exp;
      lvls_total := lvls_total + gained;
      if new_lvl = 100 then new_exp := greatest(new_exp, public.exp_for_level(100)); end if;
      new_friend := least(255, m.friendship + public.setting('friendship.per_win')::integer
                                + case when gained > 0 then public.setting('friendship.per_level_up')::integer else 0 end);
      if gained > 0 then
        new_max := public.calc_max_hp(m.species_id, new_lvl);
        hp_out := least(new_max, hp_in + (new_max - max_hp));
      end if;
    end if;
    if hp_out = 0 then new_status := null; end if;

    update public.party_members
       set level = new_lvl, exp = new_exp, current_hp = hp_out, status = new_status, held_item = new_held, friendship = new_friend
     where id = m.id;
    members := members || jsonb_build_array(jsonb_build_object(
      'id', m.id, 'level_before', m.level, 'level', new_lvl, 'exp_gain', case when shares then each_exp else 0 end,
      'hp', hp_out, 'status', new_status, 'friendship', new_friend));
  end loop;

  if p_outcome = 'loss' then
    update public.party_members set current_hp = public.calc_max_hp(species_id, level), status = null where save_id = s.id;
  end if;

  for it in select key, value from jsonb_each(p_items_used) loop
    qty := (it.value #>> '{}')::integer;
    if qty is null or qty < 1 or qty > 99 then raise exception 'Objetos no válidos'; end if;
    items_total := items_total + qty;
    update public.save_items set quantity = quantity - qty where save_id = s.id and item_id = it.key and quantity >= qty;
    if not found then raise exception 'No tienes suficientes objetos'; end if;
  end loop;

  if rewards then
    earned := (total_levels * public.setting('money.per_enemy_level'))::integer;
    update public.saves set money = money + earned where id = s.id returning * into s;

    for e in select * from jsonb_array_elements(t.enemies) loop
      sp := (e ->> 'species_id')::integer;
      for dr in select * from public.drop_tables where species_id = sp loop
        if random() * 100 < dr.chance then
          qty := dr.min_qty + floor(random() * (dr.max_qty - dr.min_qty + 1))::integer;
          loot := jsonb_set(loot, array[dr.item_id], to_jsonb(coalesce((loot ->> dr.item_id)::integer, 0) + qty));
        end if;
      end loop;
    end loop;
    for it in select key, value from jsonb_each(loot) loop
      insert into public.save_items (save_id, item_id, quantity) values (s.id, it.key, (it.value #>> '{}')::integer)
      on conflict (save_id, item_id) do update set quantity = public.save_items.quantity + excluded.quantity;
    end loop;

    if t.kind = 'wild' then
      for e in select * from jsonb_array_elements(t.enemies) loop
        if random() < public.setting('recruit.chance') then
          new_offers := new_offers || jsonb_build_array(e || jsonb_build_object('taken', false));
        end if;
      end loop;
    end if;
  end if;

  update public.battle_tickets set claimed_at = now(), outcome = p_outcome, offers = new_offers where id = t.id;

  -- métricas (solo estadísticas: no afectan a las reglas del juego)
  perform public.bump_metric(s.user_id, case p_outcome when 'win' then 'battles_won' when 'loss' then 'battles_lost' else 'battles_fled' end, 1);
  perform public.bump_metric(s.user_id, case when t.kind = 'duel' then 'duel_battles' else 'wild_battles' end, 1);
  perform public.bump_metric(s.user_id, 'own_fainted', least(fainted, jsonb_array_length(p_team)));
  perform public.bump_metric(s.user_id, 'items_used', items_total);
  if win then
    perform public.bump_metric(s.user_id, 'foes_defeated', jsonb_array_length(t.enemies));
    if rewards and t.kind = 'duel' then
      select coalesce(bool_or(coalesce((x ->> 'boss')::boolean, false)), false) into was_boss from jsonb_array_elements(t.enemies) x;
      if was_boss then perform public.bump_metric(s.user_id, 'boss_wins', 1); end if;
    end if;
    select coalesce(pm.value, 0) + 1 into streak from (select 1) one left join public.player_metrics pm on pm.user_id = s.user_id and pm.metric = 'streak_now';
    perform public.set_metric(s.user_id, 'streak_now', streak);
    perform public.max_metric(s.user_id, 'best_streak', streak);
  elsif p_outcome = 'loss' then
    perform public.set_metric(s.user_id, 'streak_now', 0);
  end if;
  if rewards then
    perform public.bump_metric(s.user_id, 'shards_earned', earned);
    perform public.bump_metric(s.user_id, 'exp_gained', exp_total);
    perform public.bump_metric(s.user_id, 'levels_gained', lvls_total);
  end if;
  return jsonb_build_object('outcome', p_outcome, 'rewarded', rewards, 'money_earned', case when rewards then earned else 0 end,
    'money', s.money, 'members', members, 'loot', loot, 'offers', new_offers);
end;
$function$;


create or replace function public.create_game(p_starter integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  pname text;
  sid uuid;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  if not exists (select 1 from public.starter_candidates where id = p_starter) then raise exception 'Ese Pokémon no se puede elegir como inicial'; end if;
  if (select count(*) from public.saves where user_id = uid) >= 10 then raise exception 'Has alcanzado el máximo de partidas'; end if;
  select username into pname from public.profiles where id = uid;
  insert into public.saves (user_id, player_name, starter_species_id)
  values (uid, coalesce(pname, 'Entrenador'), p_starter) returning id into sid;
  insert into public.party_members (save_id, slot, species_id, level, exp, current_hp, friendship, is_starter)
  values (sid, 0, p_starter, 5, public.exp_for_level(5), public.calc_max_hp(p_starter, 5), public.setting('friendship.start')::integer, true);
  perform public.bump_metric(uid, 'saves_created', 1);
  return jsonb_build_object('id', sid, 'zone_id', 'meadow');
end;
$function$;


create or replace function public.evolve_member(p_member uuid, p_to integer, p_item text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  m public.party_members;
  s public.species;
  old_max integer;
  new_max integer;
  new_hp integer;
  allowed boolean;
  items jsonb := '{}'::jsonb;
begin
  m := public.owned_member(p_member);
  select * into s from public.species where id = p_to and evolves_from = m.species_id;
  if not found then raise exception 'Esa evolución no es posible'; end if;
  if m.current_hp <= 0 then raise exception 'Un Pokémon debilitado no puede evolucionar'; end if;

  if p_item is null then
    allowed := (s.evolution_method = 'level' and s.evolution_level is not null and s.evolution_level <= m.level)
            or (s.evolution_method = 'friendship' and m.friendship >= public.setting('friendship.to_evolve'));
  else
    allowed := (s.evolution_method = 'item' and s.evolution_item = p_item)
            or (s.evolution_method = 'trade' and p_item = 'link-cable');
    if allowed and public.bag_qty(m.save_id, p_item) < 1 then raise exception 'No te quedan de esos'; end if;
  end if;
  if not allowed then raise exception 'Esa evolución no es posible'; end if;

  old_max := public.calc_max_hp(m.species_id, m.level);
  new_max := public.calc_max_hp(p_to, m.level);
  new_hp := least(new_max, m.current_hp + greatest(0, new_max - old_max));
  update public.party_members set species_id = p_to, current_hp = new_hp where id = m.id;
  if p_item is not null then
    items := jsonb_build_object(p_item, public.bag_add(m.save_id, p_item, -1));
    perform public.bump_metric(auth.uid(), 'items_used', 1);
  end if;
  perform public.bump_metric(auth.uid(), 'evolutions', 1);
  return jsonb_build_object('species_id', p_to, 'hp', new_hp, 'items', items);
end;
$function$;


create or replace function public.heal_party(p_save uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  n integer;
begin
  perform public.assert_save_owner(p_save);
  update public.party_members
     set current_hp = public.calc_max_hp(species_id, level), status = null
   where save_id = p_save
     and (current_hp < public.calc_max_hp(species_id, level) or status is not null);
  get diagnostics n = row_count;
  if n > 0 then perform public.bump_metric(auth.uid(), 'heals', 1); end if;
  return n;
end;
$function$;


create or replace function public.open_chest(p_save uuid, p_chest text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.chests;
  here text;
  i jsonb;
begin
  perform public.assert_save_owner(p_save);
  select * into c from public.chests where id = p_chest;
  if not found then raise exception 'Cofre desconocido'; end if;
  select zone_id into here from public.saves where id = p_save;
  if here is distinct from c.zone_id then raise exception 'Ese cofre no está aquí'; end if;
  insert into public.save_chests (save_id, chest_id) values (p_save, p_chest) on conflict do nothing;
  if not found then raise exception 'Este cofre ya está abierto'; end if;
  for i in select * from jsonb_array_elements(c.items) loop
    perform public.bag_add(p_save, i ->> 'item', (i ->> 'qty')::integer);
  end loop;
  perform public.bump_metric(auth.uid(), 'chests_opened', 1);
  return c.items;
end;
$function$;


create or replace function public.recruit_from_ticket(p_ticket uuid, p_offer integer, p_release uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  t public.battle_tickets;
  o jsonb;
  total integer;
  r public.party_members;
  free_slot integer;
  sp integer;
  lv integer;
  new_id uuid;
begin
  select * into t from public.battle_tickets where id = p_ticket for update;
  if not found then raise exception 'Combate no válido'; end if;
  perform public.assert_save_owner(t.save_id);
  if t.kind <> 'wild' or t.outcome is distinct from 'win' or t.claimed_at is null or t.claimed_at < now() - interval '1 day' then
    raise exception 'No se puede reclutar con este combate';
  end if;
  if p_offer is null or p_offer < 0 or p_offer >= jsonb_array_length(t.offers) then raise exception 'Oferta no válida'; end if;
  o := t.offers -> p_offer;
  if (o ->> 'taken')::boolean then raise exception 'Este Pokémon ya se unió'; end if;
  sp := (o ->> 'species_id')::integer;
  lv := (o ->> 'level')::integer;

  select count(*) into total from public.party_members where save_id = t.save_id;
  if total >= 8 then
    if p_release is null then raise exception 'El equipo está completo: elige a quién liberar'; end if;
    select * into r from public.party_members where id = p_release and save_id = t.save_id;
    if not found then raise exception 'Miembro del equipo no válido'; end if;
    if r.is_starter then raise exception 'El Pokémon inicial no se puede liberar'; end if;
    if r.story_locked then raise exception 'Este Pokémon es importante para la historia y no se puede liberar'; end if;
    if r.held_item is not null then
      insert into public.save_items (save_id, item_id, quantity) values (t.save_id, r.held_item, 1)
      on conflict (save_id, item_id) do update set quantity = public.save_items.quantity + 1;
    end if;
    delete from public.party_members where id = r.id;
    perform public.bump_metric(auth.uid(), 'released', 1);
    update public.party_members set slot = slot - 1 where save_id = t.save_id and slot > r.slot;
  elsif p_release is not null then
    raise exception 'El equipo no está completo';
  end if;

  select min(g) into free_slot from generate_series(0, 7) g
   where not exists (select 1 from public.party_members where save_id = t.save_id and public.party_members.slot = g);
  insert into public.party_members (save_id, slot, species_id, level, exp, current_hp, friendship)
  values (t.save_id, free_slot, sp, lv, public.exp_for_level(lv), public.calc_max_hp(sp, lv), public.setting('friendship.start')::integer)
  returning id into new_id;

  update public.battle_tickets
     set offers = jsonb_set(offers, array[p_offer::text, 'taken'], 'true'::jsonb)
   where id = t.id;
  perform public.bump_metric(auth.uid(), 'recruited', 1);
  return jsonb_build_object('id', new_id, 'slot', free_slot);
end;
$function$;


create or replace function public.release_party_member(p_member uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  m public.party_members;
  total integer;
begin
  m := public.owned_member(p_member);
  if m.is_starter then raise exception 'El Pokémon inicial no se puede liberar'; end if;
  if m.story_locked then raise exception 'Este Pokémon es importante para la historia y no se puede liberar'; end if;
  select count(*) into total from public.party_members where save_id = m.save_id;
  if total <= 1 then raise exception 'No puedes liberar a tu último Pokémon'; end if;
  if m.held_item is not null then
    perform public.bag_add(m.save_id, m.held_item, 1);
  end if;
  delete from public.party_members where id = p_member;
  update public.party_members set slot = slot - 1 where save_id = m.save_id and slot > m.slot;
  perform public.bump_metric(auth.uid(), 'released', 1);
end;
$function$;


create or replace function public.set_story_flag(p_save uuid, p_flag text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  d public.story_flag_defs;
  flags jsonb;
  req text;
begin
  perform public.assert_save_owner(p_save);
  select * into d from public.story_flag_defs where flag = p_flag;
  if not found then raise exception 'Bandera de historia desconocida'; end if;
  select coalesce(story_flags, '{}'::jsonb) into flags from public.saves where id = p_save for update;
  if (flags ->> p_flag)::boolean is not true then
    foreach req in array d.requires loop
      if (flags ->> req)::boolean is not true then raise exception 'Todavía no puedes avanzar en la historia así'; end if;
    end loop;
    flags := jsonb_set(flags, array[p_flag], 'true'::jsonb);
    update public.saves set story_flags = flags where id = p_save;
    perform public.bump_metric(auth.uid(), 'story_flags', 1);
    if p_flag ~ '^chapter[0-9]+_done$' then perform public.bump_metric(auth.uid(), 'chapters_done', 1); end if;
    if p_flag ~ '^ember_' then perform public.bump_metric(auth.uid(), 'embers', 1); end if;
  end if;
  return flags;
end;
$function$;


create or replace function public.set_zone(p_save uuid, p_zone text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  z public.game_zones;
  flags jsonb;
  old_zone text;
begin
  perform public.assert_save_owner(p_save);
  select * into z from public.game_zones where id = p_zone;
  if not found then raise exception 'Zona desconocida'; end if;
  select coalesce(story_flags, '{}'::jsonb) into flags from public.saves where id = p_save for update;
  if z.requires_flag is not null and (flags ->> z.requires_flag)::boolean is not true then
    raise exception 'Todavía no puedes ir a esa zona';
  end if;
  select zone_id into old_zone from public.saves where id = p_save;
  update public.saves set zone_id = p_zone where id = p_save;
  if old_zone is distinct from p_zone then perform public.bump_metric(auth.uid(), 'zones_visited', 1); end if;
end;
$function$;


create or replace function public.shop_buy(p_save uuid, p_item text, p_qty integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  price integer;
  cost integer;
  m integer;
begin
  perform public.assert_save_owner(p_save);
  if p_qty is null or p_qty < 1 or p_qty > 99 then raise exception 'Cantidad no válida'; end if;
  price := public.item_buy_price(p_item);
  if price is null then raise exception 'Ese objeto no está a la venta'; end if;
  cost := price * p_qty;
  select money into m from public.saves where id = p_save for update;
  if m < cost then raise exception 'No tienes suficientes esquirlas'; end if;
  update public.saves set money = money - cost where id = p_save returning money into m;
  perform public.bump_metric(auth.uid(), 'items_bought', p_qty);
  perform public.bump_metric(auth.uid(), 'shards_spent', cost);
  return jsonb_build_object('money', m, 'items', jsonb_build_object(p_item, public.bag_add(p_save, p_item, p_qty)));
end;
$function$;


create or replace function public.shop_craft(p_save uuid, p_recipe text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r public.recipes;
  inp record;
  items jsonb := '{}'::jsonb;
  m integer;
begin
  perform public.assert_save_owner(p_save);
  select * into r from public.recipes where id = p_recipe;
  if not found then raise exception 'Receta desconocida'; end if;
  perform 1 from public.saves where id = p_save for update;
  for inp in select key, value from jsonb_each(r.inputs) loop
    if public.bag_qty(p_save, inp.key) < (inp.value #>> '{}')::integer then raise exception 'Te faltan materiales'; end if;
  end loop;
  for inp in select key, value from jsonb_each(r.inputs) loop
    items := items || jsonb_build_object(inp.key, public.bag_add(p_save, inp.key, -(inp.value #>> '{}')::integer));
  end loop;
  items := items || jsonb_build_object(r.output, public.bag_add(p_save, r.output, r.qty));
  select money into m from public.saves where id = p_save;
  perform public.bump_metric(auth.uid(), 'items_crafted', r.qty);
  return jsonb_build_object('money', m, 'items', items);
end;
$function$;


create or replace function public.shop_sell(p_save uuid, p_item text, p_qty integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  price integer;
  m integer;
begin
  perform public.assert_save_owner(p_save);
  if p_qty is null or p_qty < 1 or p_qty > 9999 then raise exception 'Cantidad no válida'; end if;
  price := public.item_sell_price(p_item);
  if price is null then raise exception 'El mercader no compra eso'; end if;
  perform 1 from public.saves where id = p_save for update;
  if public.bag_qty(p_save, p_item) < p_qty then raise exception 'No tienes tantos'; end if;
  update public.saves set money = money + price * p_qty where id = p_save returning money into m;
  perform public.bump_metric(auth.uid(), 'items_sold', p_qty);
  perform public.bump_metric(auth.uid(), 'shards_earned', price * p_qty);
  return jsonb_build_object('money', m, 'items', jsonb_build_object(p_item, public.bag_add(p_save, p_item, -p_qty)));
end;
$function$;


create or replace function public.use_item(p_member uuid, p_item text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  m public.party_members;
  d public.item_defs;
  max_hp integer;
  new_hp integer;
  new_status text;
begin
  m := public.owned_member(p_member);
  select * into d from public.item_defs where id = p_item and kind in ('heal', 'cure', 'revive');
  if not found then raise exception 'Ese objeto no se puede usar así'; end if;
  if public.bag_qty(m.save_id, p_item) < 1 then raise exception 'No te quedan de esos'; end if;

  max_hp := public.calc_max_hp(m.species_id, m.level);
  new_hp := least(coalesce(m.current_hp, max_hp), max_hp);
  new_status := m.status;
  if d.kind = 'revive' and new_hp = 0 then
    new_hp := greatest(1, floor(max_hp * d.amount / 100.0)::integer);
    new_status := null;
  elsif d.kind = 'heal' and new_hp > 0 and new_hp < max_hp then
    new_hp := least(max_hp, new_hp + d.amount);
  elsif d.kind = 'cure' and new_hp > 0 and new_status is not null and (d.cures = 'all' or d.cures = new_status) then
    new_status := null;
  else
    raise exception 'Este objeto no tiene efecto ahora';
  end if;

  update public.party_members set current_hp = new_hp, status = new_status where id = m.id;
  perform public.bump_metric(auth.uid(), 'items_used', 1);
  return jsonb_build_object('hp', new_hp, 'status', new_status, 'quantity', public.bag_add(m.save_id, p_item, -1));
end;
$function$;
