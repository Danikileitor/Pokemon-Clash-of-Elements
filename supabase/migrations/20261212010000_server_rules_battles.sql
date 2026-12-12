-- Reglas de progreso en el servidor (2/n): combates con ticket.
--  · start_wild_encounter / start_duel: el servidor decide los rivales y emite un ticket de un solo uso.
--  · claim_battle: el cliente informa de cómo acabó (resultado, PS y estados) y el SERVIDOR calcula experiencia,
--    niveles, amistad, esquirlas, botín y posibles reclutas con los ajustes del panel.
--  · recruit_from_ticket: reclutar solo es posible contra un combate ganado, y libera a alguien si el equipo está lleno.
-- El combate lo sigue simulando el navegador: el servidor no puede demostrar que se ganó. Los tickets, el tiempo mínimo
-- y los límites solo acotan lo que se puede conseguir; no impiden «ganar» combates que en realidad no se ganaron.

alter table public.battle_tickets
  add column outcome text check (outcome in ('win', 'loss', 'flee')),
  -- [{"species_id": 19, "level": 4, "taken": false}]: quién pidió unirse tras ganar (lo sortea el servidor).
  add column offers jsonb not null default '[]'::jsonb check (jsonb_typeof(offers) = 'array');

-- Comprueba que la partida es del usuario que llama.
create or replace function public.assert_save_owner(p_save uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.saves where id = p_save and user_id = auth.uid()) then
    raise exception 'Partida no encontrada';
  end if;
end;
$$;

-- ---------- Encuentro salvaje ----------
-- Una partida solo tiene un combate abierto a la vez: pedir otro invalida el anterior sin cobrar.
create or replace function public.start_wild_encounter(p_save uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.saves;
  lo integer;
  hi integer;
  pool integer[];
  roll double precision := random();
  cnt integer := case when roll < 0.55 then 1 when roll < 0.9 then 2 else 3 end;
  enemies jsonb := '[]'::jsonb;
  sp integer;
  lv integer;
  tid uuid;
begin
  perform public.assert_save_owner(p_save);
  select * into s from public.saves where id = p_save;
  if not exists (select 1 from public.game_setting_defaults where key = 'wild.' || s.zone_id || '.min') then
    raise exception 'Esta zona no tiene encuentros salvajes';
  end if;
  lo := least(public.setting('wild.' || s.zone_id || '.min'), public.setting('wild.' || s.zone_id || '.max'))::integer;
  hi := greatest(public.setting('wild.' || s.zone_id || '.min'), public.setting('wild.' || s.zone_id || '.max'))::integer;

  select array_agg(id) into pool from public.species
   where evolution_stage = 1 and id <= 386 and not is_legendary and not is_mythical;

  for i in 1..cnt loop
    sp := pool[1 + floor(random() * cardinality(pool))::integer];
    lv := lo + floor(random() * (hi - lo + 1))::integer;
    enemies := enemies || jsonb_build_array(jsonb_build_object('species_id', sp, 'level', lv));
  end loop;

  delete from public.battle_tickets where save_id = p_save and claimed_at is null;
  delete from public.battle_tickets where save_id = p_save and claimed_at < now() - interval '1 day';
  insert into public.battle_tickets (save_id, kind, enemies) values (p_save, 'wild', enemies) returning id into tid;
  return jsonb_build_object('ticket', tid, 'enemies', enemies);
end;
$$;

-- ---------- Duelo guionizado ----------
create or replace function public.start_duel(p_save uuid, p_duel text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.duels;
  tid uuid;
begin
  perform public.assert_save_owner(p_save);
  select * into d from public.duels where id = p_duel;
  if not found then raise exception 'Duelo desconocido'; end if;
  if exists (select 1 from public.save_duels where save_id = p_save and duel_id = p_duel) then
    raise exception 'Este duelo ya se ganó';
  end if;
  delete from public.battle_tickets where save_id = p_save and claimed_at is null;
  insert into public.battle_tickets (save_id, kind, duel_id, enemies) values (p_save, 'duel', p_duel, d.enemies) returning id into tid;
  return jsonb_build_object('ticket', tid, 'enemies', d.enemies);
end;
$$;

-- ---------- Cobrar un combate ----------
-- p_team: [{"id": uuid, "hp": 12, "status": "burn"|null, "held_item": "oran-berry"|null, "shares": true}]
--   «shares»: el miembro estaba en pie en el campo al ganar y se reparte la experiencia (hasta 4).
-- p_items_used: {"potion": 2} objetos gastados durante el combate; se descuentan de la mochila.
create or replace function public.claim_battle(p_ticket uuid, p_outcome text, p_team jsonb, p_items_used jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

  -- Los rivales del ticket (no los que diga el cliente).
  for e in select * from jsonb_array_elements(t.enemies) loop
    total_levels := total_levels + (e ->> 'level')::integer;
  end loop;

  -- Recompensas solo si se gana; un duelo solo paga la primera vez.
  if win then
    if t.kind = 'duel' then
      insert into public.save_duels (save_id, duel_id) values (t.save_id, t.duel_id) on conflict do nothing;
      get diagnostics inserted = row_count;
      rewards := inserted = 1;
    else
      rewards := true;
    end if;
  end if;

  -- Cuántos se reparten la experiencia (como mucho los 4 del campo, y solo si siguen en pie).
  if rewards then
    select count(*) into n_share from jsonb_array_elements(p_team) r where coalesce((r ->> 'shares')::boolean, false) and coalesce((r ->> 'hp')::integer, 0) > 0;
    if n_share > 4 then raise exception 'Equipo no válido'; end if;
    if n_share > 0 then each_exp := greatest(1, floor((total_levels * public.setting('exp.per_enemy_level')) / n_share)::integer); end if;
  end if;

  -- Estado final de cada miembro informado.
  for rep in select * from jsonb_array_elements(p_team) loop
    select * into m from public.party_members where id = (rep ->> 'id')::uuid and save_id = s.id;
    if not found or m.id = any (seen) then raise exception 'Miembro del equipo no válido'; end if;
    seen := seen || m.id;

    max_hp := public.calc_max_hp(m.species_id, m.level);
    hp_in := greatest(0, least(coalesce((rep ->> 'hp')::integer, 0), max_hp));
    new_status := nullif(rep ->> 'status', '');
    if new_status is not null and new_status not in ('paralysis', 'burn', 'poison', 'sleep', 'freeze') then new_status := null; end if;
    -- El objeto equipado solo se puede perder (una baya consumida), nunca cambiar por otro.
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

  -- Derrota: recuperación total de todo el equipo.
  if p_outcome = 'loss' then
    update public.party_members set current_hp = public.calc_max_hp(species_id, level), status = null where save_id = s.id;
  end if;

  -- Objetos gastados en el combate.
  for it in select key, value from jsonb_each(p_items_used) loop
    qty := (it.value #>> '{}')::integer;
    if qty is null or qty < 1 or qty > 99 then raise exception 'Objetos no válidos'; end if;
    update public.save_items set quantity = quantity - qty where save_id = s.id and item_id = it.key and quantity >= qty;
    if not found then raise exception 'No tienes suficientes objetos'; end if;
  end loop;

  if rewards then
    -- Esquirlas
    earned := (total_levels * public.setting('money.per_enemy_level'))::integer;
    update public.saves set money = money + earned where id = s.id returning * into s;

    -- Botín: cada rival derrotado tira su tabla.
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

    -- Reclutas: solo en combates salvajes.
    if t.kind = 'wild' then
      for e in select * from jsonb_array_elements(t.enemies) loop
        if random() < public.setting('recruit.chance') then
          new_offers := new_offers || jsonb_build_array(e || jsonb_build_object('taken', false));
        end if;
      end loop;
    end if;
  end if;

  update public.battle_tickets set claimed_at = now(), outcome = p_outcome, offers = new_offers where id = t.id;
  return jsonb_build_object('outcome', p_outcome, 'rewarded', rewards, 'money_earned', case when rewards then earned else 0 end,
    'money', s.money, 'members', members, 'loot', loot, 'offers', new_offers);
end;
$$;

-- ---------- Reclutar ----------
-- Contra un combate salvaje ganado y cobrado. Con el equipo lleno hay que decir a quién se libera.
create or replace function public.recruit_from_ticket(p_ticket uuid, p_offer integer, p_release uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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
  return jsonb_build_object('id', new_id, 'slot', free_slot);
end;
$$;

revoke execute on function public.assert_save_owner(uuid) from public, anon, authenticated;
revoke execute on function public.start_wild_encounter(uuid), public.start_duel(uuid, text),
  public.claim_battle(uuid, text, jsonb, jsonb), public.recruit_from_ticket(uuid, integer, uuid) from public, anon;
grant execute on function public.start_wild_encounter(uuid), public.start_duel(uuid, text),
  public.claim_battle(uuid, text, jsonb, jsonb), public.recruit_from_ticket(uuid, integer, uuid) to authenticated;
