-- Reglas de progreso en el servidor (1/n): base común.
--  · game_setting_defaults: los valores por defecto de los ajustes (espejo de SETTING_DEFS en src/game/settings.ts;
--    una prueba comprueba que coinciden) y setting(): el valor en uso (el del panel de administrador o el de por defecto).
--  · battle_tickets: cada combate empieza con un ticket que emite el servidor (rivales y caducidad), de un solo uso.
--  · duels / save_duels: combates guionizados y si una partida ya cobró su recompensa.
--  · calc_max_hp, exp_for_level, level_for_exp: las mismas fórmulas que el motor del juego.
-- Nada de esto es accesible desde el cliente: solo lo usan las funciones del servidor (security definer).

-- ---------- Ajustes ----------
create table public.game_setting_defaults (
  key           text primary key check (key ~ '^[a-z0-9_.]{1,64}$'),
  default_value numeric not null,
  min_value     numeric not null,
  max_value     numeric not null,
  is_integer    boolean not null,
  check (min_value <= default_value and default_value <= max_value)
);
alter table public.game_setting_defaults enable row level security;
revoke all on public.game_setting_defaults from anon, authenticated;

insert into public.game_setting_defaults (key, default_value, min_value, max_value, is_integer) values
  ('exp.per_enemy_level', 12, 0, 500, true),
  ('recruit.chance', 0.35, 0, 1, false),
  ('money.per_enemy_level', 6, 0, 1000, true),
  ('shop.buy_multiplier', 1, 0.1, 10, false),
  ('shop.sell_ratio', 0.5, 0, 1, false),
  ('shop.material_price', 8, 0, 1000, true),
  ('friendship.start', 70, 0, 255, true),
  ('friendship.per_win', 2, 0, 50, true),
  ('friendship.per_level_up', 3, 0, 50, true),
  ('friendship.to_evolve', 220, 0, 255, true),
  ('encounter.chance', 0.09, 0, 1, false),
  ('encounter.grace_steps', 6, 0, 50, true),
  ('wild.meadow.min', 3, 1, 100, true),
  ('wild.meadow.max', 6, 1, 100, true),
  ('wild.sendero.min', 5, 1, 100, true),
  ('wild.sendero.max', 8, 1, 100, true),
  ('wild.aldea.min', 6, 1, 100, true),
  ('wild.aldea.max', 9, 1, 100, true);

-- Valor en uso de un ajuste. Igual que en el cliente: un valor cambiado por el administrador que no sea un número
-- válido (tipo, rango o entero) se ignora y vale el de por defecto. Una clave desconocida es un error.
create or replace function public.setting(p_key text)
returns numeric
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  d public.game_setting_defaults;
  v numeric;
begin
  select * into d from public.game_setting_defaults where key = p_key;
  if not found then raise exception 'Ajuste desconocido: %', p_key; end if;
  select (gs.value #>> '{}')::numeric into v
    from public.game_settings gs
   where gs.key = p_key and jsonb_typeof(gs.value) = 'number';
  if v is null or v < d.min_value or v > d.max_value or (d.is_integer and v <> trunc(v)) then
    return d.default_value;
  end if;
  return v;
end;
$$;

-- ---------- Fórmulas del juego (iguales que src/battle/engine.ts y src/battle/progress.ts) ----------
create or replace function public.exp_for_level(p_level integer)
returns integer language sql immutable set search_path = public
as $$ select (p_level * p_level * p_level)::integer $$;

-- Nivel (1-100) que corresponde a una experiencia total.
create or replace function public.level_for_exp(p_exp bigint)
returns integer language sql immutable set search_path = public
as $$ select coalesce((select max(l) from generate_series(1, 100) l where public.exp_for_level(l) <= p_exp), 1) $$;

-- PS máximos de una especie a un nivel: floor((2·base + 31)·nivel / 100) + nivel + 10.
create or replace function public.calc_max_hp(p_species integer, p_level integer)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select (floor(((2 * s.hp + 31) * p_level) / 100.0) + p_level + 10)::integer from public.species s where s.id = p_species
$$;

-- ---------- Duelos ----------
create table public.duels (
  id      text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  enemies jsonb not null check (jsonb_typeof(enemies) = 'array' and jsonb_array_length(enemies) between 1 and 8)
);
alter table public.duels enable row level security;
revoke all on public.duels from anon, authenticated;
-- Mismos rivales que src/world/npcs.ts (Lumen: Eevee de nivel 6).
insert into public.duels (id, enemies) values ('lumen', '[{"species_id":133,"level":6}]');

-- Qué partida ya cobró la recompensa de un duelo (solo se cobra la primera vez).
create table public.save_duels (
  save_id    uuid not null references public.saves (id) on delete cascade,
  duel_id    text not null references public.duels (id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (save_id, duel_id)
);
alter table public.save_duels enable row level security;
revoke all on public.save_duels from anon, authenticated;

-- ---------- Tickets de combate ----------
create table public.battle_tickets (
  id         uuid primary key default gen_random_uuid(),
  save_id    uuid not null references public.saves (id) on delete cascade,
  kind       text not null check (kind in ('wild', 'duel')),
  duel_id    text references public.duels (id),
  -- [{"species_id": 133, "level": 6}, ...]: lo decide el servidor al emitir el ticket.
  enemies    jsonb not null check (jsonb_typeof(enemies) = 'array' and jsonb_array_length(enemies) between 1 and 8),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 hours',
  claimed_at timestamptz,
  check ((kind = 'duel') = (duel_id is not null))
);
create index battle_tickets_save_idx on public.battle_tickets (save_id, claimed_at);
alter table public.battle_tickets enable row level security;
revoke all on public.battle_tickets from anon, authenticated;

-- Los ayudantes internos no se exponen a la API: solo los llaman otras funciones del servidor.
revoke execute on function public.setting(text), public.exp_for_level(integer), public.level_for_exp(bigint),
  public.calc_max_hp(integer, integer) from public, anon, authenticated;
