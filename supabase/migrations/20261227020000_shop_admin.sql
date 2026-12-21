-- Tienda de Garra editable desde el panel de administrador (pestaña Ajustes).
--  · shop_items (precios base) y shop_stock (surtido por tienda) pasan a poder leerlos todos (son reglas del juego, el
--    cliente las carga al entrar para mostrar la tienda) y solo los administradores pueden cambiarlos.
--  · Los precios solo se editan (no se crean ni borran objetos) y el surtido solo se añade o quita.
--  · shop_buy / item_buy_price ya leen estas tablas, así que el cambio vale en el servidor al instante.
alter table public.shop_items add constraint shop_items_price_range check (base_price between 1 and 100000);

create policy "tienda: precios (leer)" on public.shop_items for select to anon, authenticated using (true);
create policy "tienda: precios (admin)" on public.shop_items for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.shop_items to anon, authenticated;
grant update (base_price) on public.shop_items to authenticated;

create policy "tienda: surtido (leer)" on public.shop_stock for select to anon, authenticated using (true);
create policy "tienda: surtido (añadir, admin)" on public.shop_stock for insert to authenticated with check (public.is_admin());
create policy "tienda: surtido (quitar, admin)" on public.shop_stock for delete to authenticated using (public.is_admin());
grant select on public.shop_stock to anon, authenticated;
grant insert, delete on public.shop_stock to authenticated;
