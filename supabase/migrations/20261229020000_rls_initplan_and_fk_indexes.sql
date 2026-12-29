-- Revisión #210: rendimiento de RLS e índices (sin cambios de comportamiento).
-- 1) `auth.uid()` envuelto en `(select ...)` para que Postgres lo evalúe una vez por consulta y no por fila.
drop policy "registro: añadir (admin)" on public.admin_log;
create policy "registro: añadir (admin)" on public.admin_log
  for insert to authenticated
  with check (public.is_admin() and admin_id = (select auth.uid()));

drop policy "partidas propias: leer" on public.saves;
create policy "partidas propias: leer" on public.saves
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy "equipo propio: leer" on public.party_members;
create policy "equipo propio: leer" on public.party_members
  for select to authenticated
  using (exists (select 1 from public.saves s where s.id = party_members.save_id and s.user_id = (select auth.uid())));

drop policy "mochila propia: leer" on public.save_items;
create policy "mochila propia: leer" on public.save_items
  for select to authenticated
  using (exists (select 1 from public.saves s where s.id = save_items.save_id and s.user_id = (select auth.uid())));

drop policy "ver mis cofres abiertos" on public.save_chests;
create policy "ver mis cofres abiertos" on public.save_chests
  for select to authenticated
  using (exists (select 1 from public.saves s where s.id = save_chests.save_id and s.user_id = (select auth.uid())));

-- 2) Índices para las claves foráneas que se recorren al borrar partidas, especies o duelos.
create index if not exists party_members_species_idx   on public.party_members (species_id);
create index if not exists saves_starter_species_idx   on public.saves (starter_species_id);
create index if not exists save_chests_chest_idx       on public.save_chests (chest_id);
create index if not exists save_duels_duel_idx         on public.save_duels (duel_id);
create index if not exists battle_tickets_duel_idx     on public.battle_tickets (duel_id);
create index if not exists chests_zone_idx             on public.chests (zone_id);
create index if not exists moves_type_idx              on public.moves (type);
create index if not exists admin_log_admin_idx         on public.admin_log (admin_id);
