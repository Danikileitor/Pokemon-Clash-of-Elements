-- Permisos de la API (Data API) sobre las tablas del esquema public.
grant usage on schema public to anon, authenticated, service_role;

-- La secret key (rol service_role) puede cargar y mantener los datos de referencia.
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;

-- Datos de referencia: lectura para todos (RLS ya limita a select).
grant select on
  public.element_types,
  public.type_effectiveness,
  public.species,
  public.moves,
  public.species_moves,
  public.starter_candidates
to anon, authenticated;

-- Partidas y equipo: solo usuarios autenticados (incluye anónimos); la RLS restringe a sus propias filas.
grant select, insert, update, delete on public.saves, public.party_members to authenticated;
