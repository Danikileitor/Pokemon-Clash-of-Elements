-- Métricas de jugadores (1/6): tablas, permisos y rellenado inicial.
--  · Las métricas son POR CUENTA (suman todas las partidas del usuario).
--  · metric_defs es el catálogo; player_metrics guarda el valor de cada usuario; metric_daily, el total global por día.
--  · Solo se escriben desde funciones del servidor mediante bump_metric / max_metric (ningún cliente puede llamarlas).
--  · Solo las leen los administradores, y solo en las peticiones del panel (cabecera x-admin-panel, como las partidas).

create table public.metric_defs (
  key        text primary key check (key ~ '^[a-z0-9_]{1,40}$'),
  category   text not null check (category in ('tiempo', 'combate', 'equipo', 'objetos', 'economia', 'historia', 'interno')),
  name_es    text not null,
  name_en    text not null,
  unit       text not null default 'count' check (unit in ('count', 'seconds', 'shards', 'exp')),
  kind       text not null default 'sum' check (kind in ('sum', 'max')),
  hidden     boolean not null default false,
  sort_order integer not null default 0
);
alter table public.metric_defs enable row level security;

create table public.player_metrics (
  user_id    uuid not null references auth.users (id) on delete cascade,
  metric     text not null references public.metric_defs (key) on delete cascade,
  value      bigint not null default 0 check (value >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, metric)
);
create index player_metrics_metric_value_idx on public.player_metrics (metric, value desc);
alter table public.player_metrics enable row level security;

create table public.metric_daily (
  day    date not null,
  metric text not null references public.metric_defs (key) on delete cascade,
  total  bigint not null default 0 check (total >= 0),
  primary key (day, metric)
);
alter table public.metric_daily enable row level security;

create policy "métricas: catálogo (admin)" on public.metric_defs for select to authenticated using (public.admin_panel_request());
create policy "métricas: jugadores (admin)" on public.player_metrics for select to authenticated using (public.admin_panel_request());
create policy "métricas: diario (admin)" on public.metric_daily for select to authenticated using (public.admin_panel_request());

insert into public.metric_defs (key, category, name_es, name_en, unit, kind, hidden, sort_order) values
  ('play_seconds',  'tiempo',   'Tiempo jugado',                'Time played',                'seconds', 'sum', false, 10),
  ('sessions',      'tiempo',   'Sesiones de juego',            'Play sessions',              'count',   'sum', false, 20),
  ('battles_won',   'combate',  'Combates ganados',             'Battles won',                'count',   'sum', false, 30),
  ('battles_lost',  'combate',  'Combates perdidos',            'Battles lost',               'count',   'sum', false, 40),
  ('battles_fled',  'combate',  'Huidas',                       'Escapes',                    'count',   'sum', false, 50),
  ('wild_battles',  'combate',  'Combates salvajes',            'Wild battles',               'count',   'sum', false, 60),
  ('duel_battles',  'combate',  'Duelos',                       'Duels',                      'count',   'sum', false, 70),
  ('boss_wins',     'combate',  'Jefes derrotados',             'Bosses defeated',            'count',   'sum', false, 80),
  ('foes_defeated', 'combate',  'Pokémon derrotados',           'Pokémon defeated',           'count',   'sum', false, 90),
  ('own_fainted',   'combate',  'Pokémon propios debilitados',  'Own Pokémon fainted',        'count',   'sum', false, 100),
  ('best_streak',   'combate',  'Mejor racha de victorias',     'Best win streak',            'count',   'max', false, 110),
  ('streak_now',    'interno',  'Racha de victorias actual',    'Current win streak',         'count',   'sum', true,  115),
  ('exp_gained',    'combate',  'Experiencia ganada',           'Experience gained',          'exp',     'sum', false, 120),
  ('levels_gained', 'combate',  'Niveles subidos',              'Levels gained',              'count',   'sum', false, 130),
  ('recruited',     'equipo',   'Pokémon reclutados',           'Pokémon recruited',          'count',   'sum', false, 140),
  ('released',      'equipo',   'Pokémon liberados',            'Pokémon released',           'count',   'sum', false, 150),
  ('evolutions',    'equipo',   'Evoluciones',                  'Evolutions',                 'count',   'sum', false, 160),
  ('items_used',    'objetos',  'Objetos usados',               'Items used',                 'count',   'sum', false, 170),
  ('items_bought',  'objetos',  'Objetos comprados',            'Items bought',               'count',   'sum', false, 180),
  ('items_sold',    'objetos',  'Objetos vendidos',             'Items sold',                 'count',   'sum', false, 190),
  ('items_crafted', 'objetos',  'Objetos fabricados',           'Items crafted',              'count',   'sum', false, 200),
  ('chests_opened', 'objetos',  'Cofres abiertos',              'Chests opened',              'count',   'sum', false, 210),
  ('heals',         'objetos',  'Curaciones del equipo',        'Team heals',                 'count',   'sum', false, 220),
  ('shards_earned', 'economia', 'Esquirlas ganadas',            'Shards earned',              'shards',  'sum', false, 230),
  ('shards_spent',  'economia', 'Esquirlas gastadas',           'Shards spent',               'shards',  'sum', false, 240),
  ('saves_created', 'historia', 'Partidas creadas',             'Games created',              'count',   'sum', false, 250),
  ('story_flags',   'historia', 'Banderas de historia',         'Story flags',                'count',   'sum', false, 260),
  ('chapters_done', 'historia', 'Capítulos completados',        'Chapters completed',         'count',   'sum', false, 270),
  ('embers',        'historia', 'Brasas del Eco',               'Echo Embers',                'count',   'sum', false, 280),
  ('zones_visited', 'historia', 'Cambios de zona',              'Zone changes',               'count',   'sum', false, 290);

-- Interna: suma al contador de un usuario y al total del día. Los máximos usan max_metric. Una clave desconocida falla (evita erratas).
create or replace function public.bump_metric(p_user uuid, p_metric text, p_amount bigint default 1)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  def_kind text;
begin
  if p_user is null or p_amount is null or p_amount <= 0 then
    return;
  end if;
  select d.kind into def_kind from public.metric_defs d where d.key = p_metric;
  if def_kind is null then
    raise exception 'Métrica desconocida «%»', p_metric;
  end if;
  if def_kind <> 'sum' then
    raise exception 'La métrica «%» no se suma: usa max_metric', p_metric;
  end if;
  insert into public.player_metrics as pm (user_id, metric, value) values (p_user, p_metric, p_amount)
    on conflict (user_id, metric) do update set value = pm.value + excluded.value, updated_at = now();
  insert into public.metric_daily as md (day, metric, total) values (current_date, p_metric, p_amount)
    on conflict (day, metric) do update set total = md.total + excluded.total;
end;
$$;

-- Interna: guarda un máximo (por ejemplo la mejor racha). Solo sube.
create or replace function public.max_metric(p_user uuid, p_metric text, p_value bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  def_kind text;
begin
  if p_user is null or p_value is null or p_value <= 0 then
    return;
  end if;
  select d.kind into def_kind from public.metric_defs d where d.key = p_metric;
  if def_kind is distinct from 'max' then
    raise exception 'La métrica «%» no es de tipo máximo', p_metric;
  end if;
  insert into public.player_metrics as pm (user_id, metric, value) values (p_user, p_metric, p_value)
    on conflict (user_id, metric) do update set value = greatest(pm.value, excluded.value), updated_at = now();
end;
$$;

-- Interna: pone un contador de estado (racha actual) a un valor concreto.
create or replace function public.set_metric(p_user uuid, p_metric text, p_value bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null or p_value is null or p_value < 0 then
    return;
  end if;
  if not exists (select 1 from public.metric_defs d where d.key = p_metric and d.hidden) then
    raise exception 'La métrica «%» no admite fijar su valor', p_metric;
  end if;
  insert into public.player_metrics as pm (user_id, metric, value) values (p_user, p_metric, p_value)
    on conflict (user_id, metric) do update set value = excluded.value, updated_at = now();
end;
$$;

revoke execute on function public.bump_metric(uuid, text, bigint), public.max_metric(uuid, text, bigint), public.set_metric(uuid, text, bigint)
  from public, anon, authenticated;

-- Rellenado inicial con lo que se puede derivar de las partidas existentes (el resto empieza a contar desde ahora).
insert into public.player_metrics (user_id, metric, value)
select s.user_id, 'saves_created', count(*) from public.saves s group by s.user_id
on conflict (user_id, metric) do nothing;

insert into public.player_metrics (user_id, metric, value)
select s.user_id, 'story_flags', sum(f.n)::bigint
from public.saves s
cross join lateral (select count(*) n from jsonb_each(s.story_flags) e where e.value = 'true'::jsonb) f
group by s.user_id
having sum(f.n) > 0
on conflict (user_id, metric) do nothing;

insert into public.player_metrics (user_id, metric, value)
select s.user_id, 'chapters_done', sum(f.n)::bigint
from public.saves s
cross join lateral (select count(*) n from jsonb_each(s.story_flags) e where e.key ~ '^chapter[0-9]+_done$' and e.value = 'true'::jsonb) f
group by s.user_id
having sum(f.n) > 0
on conflict (user_id, metric) do nothing;

insert into public.player_metrics (user_id, metric, value)
select s.user_id, 'embers', sum(f.n)::bigint
from public.saves s
cross join lateral (select count(*) n from jsonb_each(s.story_flags) e where e.key ~ '^ember_' and e.value = 'true'::jsonb) f
group by s.user_id
having sum(f.n) > 0
on conflict (user_id, metric) do nothing;
