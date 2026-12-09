-- Habilidades (catálogo + qué habilidades tiene cada especie) y objeto equipado por miembro del equipo.
create table public.abilities (
  id integer primary key,
  name text not null,
  name_es text,
  name_en text,
  desc_es text,
  desc_en text
);

create table public.species_abilities (
  species_id integer not null references public.species (id) on delete cascade,
  ability_id integer not null references public.abilities (id) on delete cascade,
  slot smallint not null check (slot between 1 and 3), -- 1 y 2 normales, 3 oculta
  is_hidden boolean not null default false,
  primary key (species_id, slot)
);

alter table public.abilities enable row level security;
alter table public.species_abilities enable row level security;
create policy "lectura publica" on public.abilities for select using (true);
create policy "lectura publica" on public.species_abilities for select using (true);
grant select on public.abilities, public.species_abilities to anon, authenticated;
grant all on public.abilities, public.species_abilities to service_role;

-- Un objeto equipado por Pokémon (id del catálogo de src/battle/items.ts).
alter table public.party_members add column held_item text;

-- Botín: los objetos equipables también se pueden encontrar.
insert into public.drop_tables (species_id, item_id, chance, min_qty, max_qty)
select id, 'oran-berry', case when is_legendary or is_mythical then 40 when evolution_stage = 1 then 12 else 8 end, 1, 1
from public.species
on conflict do nothing;

insert into public.drop_tables (species_id, item_id, chance, min_qty, max_qty)
select id, 'leftovers', case when is_legendary or is_mythical then 30 when evolution_stage >= 3 then 4 else 1.5 end, 1, 1
from public.species
on conflict do nothing;
