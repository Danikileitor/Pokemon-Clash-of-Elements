-- Botín por especie: qué puede soltar cada Pokémon al ser derrotado y con qué probabilidad.
-- Los ids de objeto son los del catálogo del código (src/battle/items.ts).
create table public.drop_tables (
  species_id integer not null references public.species (id) on delete cascade,
  item_id text not null,
  chance numeric(5, 2) not null check (chance > 0 and chance <= 100), -- porcentaje por combate
  min_qty smallint not null default 1 check (min_qty >= 1),
  max_qty smallint not null default 1 check (max_qty >= min_qty),
  primary key (species_id, item_id)
);

alter table public.drop_tables enable row level security;
create policy "lectura publica" on public.drop_tables for select using (true);
grant select on public.drop_tables to anon, authenticated;
grant all on public.drop_tables to service_role;

-- Tabla base generada a partir de los datos de cada especie (se puede ajustar fila a fila después):
--  · material de su tipo principal (y del secundario), más probable cuanto más evolucionado
--  · consumibles según la etapa y la fuerza base (Poción → Superpoción), Antídoto, Cura Total y Revivir
--  · legendarios y míticos: botín casi seguro y generoso
with s as (
  select id, types, evolution_stage as stage, (is_legendary or is_mythical) as leg,
         (hp + attack + defense + sp_attack + sp_defense + speed) as bst
  from public.species
),
rows_ as (
  select id, 'mat-' || types[1] as item_id,
         case when leg then 100 else 55 + 5 * (stage - 1) end as chance,
         case when leg then 2 else 1 end as min_qty,
         case when leg then 3 when stage > 1 then 2 else 1 end as max_qty
  from s
  union all
  select id, 'mat-' || types[2], case when leg then 100 else 25 + 5 * (stage - 1) end, 1, case when leg then 2 else 1 end
  from s where array_length(types, 1) > 1
  union all
  select id, 'potion', 22, 1, 2 from s where not leg and stage = 1
  union all
  select id, 'potion', 12, 1, 1 from s where not leg and stage = 2
  union all
  select id, 'super-potion', case when leg then 100 when stage = 3 then 25 else 10 end, case when leg then 2 else 1 end, case when leg then 3 else 1 end
  from s where leg or stage >= 2
  union all
  select id, 'super-potion', 8, 1, 1 from s where not leg and stage = 1 and bst >= 450
  union all
  select id, 'antidote', case when 'poison' = any(types) then 25 else 10 end, 1, 2 from s where not leg
  union all
  select id, 'full-heal', case when leg then 60 when stage = 3 then 6 else 5 end, 1, 1 from s where leg or stage = 3 or bst >= 500
  union all
  select id, 'revive', case when leg then 60 else 4 end, 1, 1 from s where leg or stage = 3 or bst >= 450
)
insert into public.drop_tables (species_id, item_id, chance, min_qty, max_qty)
select id, item_id, max(chance), min(min_qty), max(max_qty)
from rows_
group by id, item_id;
