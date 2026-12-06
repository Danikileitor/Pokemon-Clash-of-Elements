-- Pokémon: Clash of Elements — esquema inicial
-- Ejecutar en el SQL Editor de Supabase o con `supabase db push`.

-- ============================================================
-- Datos de referencia (lectura pública, escritura solo service_role)
-- ============================================================

create table public.element_types (
  id text primary key
);

insert into public.element_types (id) values
  ('normal'), ('fire'), ('water'), ('electric'), ('grass'), ('ice'),
  ('fighting'), ('poison'), ('ground'), ('flying'), ('psychic'), ('bug'),
  ('rock'), ('ghost'), ('dragon'), ('dark'), ('steel'), ('fairy');

create table public.type_effectiveness (
  attacking text not null references public.element_types (id),
  defending text not null references public.element_types (id),
  multiplier numeric(3, 1) not null check (multiplier in (0, 0.5, 2)),
  primary key (attacking, defending)
);

-- Solo se guardan las relaciones distintas de x1.
insert into public.type_effectiveness (attacking, defending, multiplier) values
  ('normal','rock',0.5),('normal','steel',0.5),('normal','ghost',0),
  ('fire','fire',0.5),('fire','water',0.5),('fire','grass',2),('fire','ice',2),('fire','bug',2),('fire','rock',0.5),('fire','dragon',0.5),('fire','steel',2),
  ('water','fire',2),('water','water',0.5),('water','grass',0.5),('water','ground',2),('water','rock',2),('water','dragon',0.5),
  ('electric','water',2),('electric','electric',0.5),('electric','grass',0.5),('electric','ground',0),('electric','flying',2),('electric','dragon',0.5),
  ('grass','fire',0.5),('grass','water',2),('grass','grass',0.5),('grass','poison',0.5),('grass','ground',2),('grass','flying',0.5),('grass','bug',0.5),('grass','rock',2),('grass','dragon',0.5),('grass','steel',0.5),
  ('ice','fire',0.5),('ice','water',0.5),('ice','grass',2),('ice','ice',0.5),('ice','ground',2),('ice','flying',2),('ice','dragon',2),('ice','steel',0.5),
  ('fighting','normal',2),('fighting','ice',2),('fighting','poison',0.5),('fighting','flying',0.5),('fighting','psychic',0.5),('fighting','bug',0.5),('fighting','rock',2),('fighting','ghost',0),('fighting','dark',2),('fighting','steel',2),('fighting','fairy',0.5),
  ('poison','grass',2),('poison','poison',0.5),('poison','ground',0.5),('poison','rock',0.5),('poison','ghost',0.5),('poison','steel',0),('poison','fairy',2),
  ('ground','fire',2),('ground','electric',2),('ground','grass',0.5),('ground','poison',2),('ground','flying',0),('ground','bug',0.5),('ground','rock',2),('ground','steel',2),
  ('flying','electric',0.5),('flying','grass',2),('flying','fighting',2),('flying','bug',2),('flying','rock',0.5),('flying','steel',0.5),
  ('psychic','fighting',2),('psychic','poison',2),('psychic','psychic',0.5),('psychic','dark',0),('psychic','steel',0.5),
  ('bug','fire',0.5),('bug','grass',2),('bug','fighting',0.5),('bug','poison',0.5),('bug','flying',0.5),('bug','psychic',2),('bug','ghost',0.5),('bug','dark',2),('bug','steel',0.5),('bug','fairy',0.5),
  ('rock','fire',2),('rock','ice',2),('rock','fighting',0.5),('rock','ground',0.5),('rock','flying',2),('rock','bug',2),('rock','steel',0.5),
  ('ghost','normal',0),('ghost','psychic',2),('ghost','ghost',2),('ghost','dark',0.5),
  ('dragon','dragon',2),('dragon','steel',0.5),('dragon','fairy',0),
  ('dark','fighting',0.5),('dark','psychic',2),('dark','ghost',2),('dark','dark',0.5),('dark','fairy',0.5),
  ('steel','fire',0.5),('steel','water',0.5),('steel','electric',0.5),('steel','ice',2),('steel','rock',2),('steel','steel',0.5),('steel','fairy',2),
  ('fairy','fire',0.5),('fairy','fighting',2),('fairy','poison',0.5),('fairy','dragon',2),('fairy','dark',2),('fairy','steel',0.5);

create table public.species (
  id integer primary key check (id between 1 and 1025), -- número de la Pokédex nacional
  name text not null,
  types text[] not null check (cardinality(types) between 1 and 2),
  hp integer not null,
  attack integer not null,
  defense integer not null,
  sp_attack integer not null,
  sp_defense integer not null,
  speed integer not null,
  evolves_from integer references public.species (id) deferrable initially deferred,
  evolution_stage smallint not null default 1,   -- posición en su línea evolutiva (1, 2, 3...)
  chain_length smallint not null default 1,      -- nº de fases de su línea evolutiva
  is_legendary boolean not null default false,
  is_mythical boolean not null default false
);

-- Candidatos a Pokémon inicial: forma base de una línea de 3 fases (evoluciona 2 veces), no legendario ni mítico.
create view public.starter_candidates as
  select *
  from public.species
  where evolution_stage = 1
    and chain_length >= 3
    and not is_legendary
    and not is_mythical;

create table public.moves (
  id integer primary key,
  name text not null,
  type text not null references public.element_types (id),
  category text not null check (category in ('physical', 'special', 'status')),
  power integer,
  accuracy integer,
  pp integer not null,
  priority smallint not null default 0
);

create table public.species_moves (
  species_id integer not null references public.species (id),
  move_id integer not null references public.moves (id),
  learn_level smallint not null default 1,
  primary key (species_id, move_id, learn_level)
);

-- ============================================================
-- Partidas del jugador
-- ============================================================

create table public.saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  player_name text not null default 'Entrenador',
  starter_species_id integer references public.species (id),
  story_flags jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saves_user_id_idx on public.saves (user_id);

-- slot 0-3: equipo activo (combaten) · slot 4-7: reserva (cambios)
create table public.party_members (
  id uuid primary key default gen_random_uuid(),
  save_id uuid not null references public.saves (id) on delete cascade,
  slot smallint not null check (slot between 0 and 7),
  species_id integer not null references public.species (id),
  nickname text,
  level smallint not null default 5 check (level between 1 and 100),
  exp integer not null default 0,
  current_hp integer not null,
  unique (save_id, slot) deferrable initially deferred
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.element_types enable row level security;
alter table public.type_effectiveness enable row level security;
alter table public.species enable row level security;
alter table public.moves enable row level security;
alter table public.species_moves enable row level security;
alter table public.saves enable row level security;
alter table public.party_members enable row level security;

create policy "lectura publica" on public.element_types for select using (true);
create policy "lectura publica" on public.type_effectiveness for select using (true);
create policy "lectura publica" on public.species for select using (true);
create policy "lectura publica" on public.moves for select using (true);
create policy "lectura publica" on public.species_moves for select using (true);

create policy "partidas propias" on public.saves
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "equipo propio" on public.party_members
  for all
  using (exists (select 1 from public.saves s where s.id = save_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.saves s where s.id = save_id and s.user_id = auth.uid()));

-- La vista respeta los permisos de quien la consulta.
alter view public.starter_candidates set (security_invoker = true);
