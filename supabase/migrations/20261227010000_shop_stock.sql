-- Surtido de Garra por tienda. Cada tienda (una por zona) vende solo lo suyo: el servidor comprueba que el objeto
-- está en el surtido de la zona donde se encuentra la partida. Vender y fabricar no cambian (valen en cualquier tienda).
-- Espejo de SHOP_STOCK en src/battle/shop.ts; una prueba vigila que coincidan.
create table public.shop_stock (
  zone_id text not null references public.game_zones (id),
  item_id text not null references public.shop_items (item_id),
  primary key (zone_id, item_id)
);
alter table public.shop_stock enable row level security;
revoke all on public.shop_stock from anon, authenticated;

insert into public.shop_stock (zone_id, item_id) values
  -- Prado Albor: lo básico para empezar.
  ('meadow', 'potion'), ('meadow', 'antidote'), ('meadow', 'oran-berry'),
  -- Paso de los Vigías: ya hay con qué curar más.
  ('vigias', 'potion'), ('vigias', 'super-potion'), ('vigias', 'antidote'), ('vigias', 'full-heal'), ('vigias', 'oran-berry'),
  -- Risco del Alba: tierra de fuego y sol.
  ('alba', 'super-potion'), ('alba', 'full-heal'), ('alba', 'revive'), ('alba', 'fire-stone'), ('alba', 'sun-stone'),
  -- Senda de Escarcha: hielo, agua y luna.
  ('escarcha', 'super-potion'), ('escarcha', 'full-heal'), ('escarcha', 'revive'),
  ('escarcha', 'ice-stone'), ('escarcha', 'water-stone'), ('escarcha', 'moon-stone'), ('escarcha', 'dawn-stone'),
  -- Senda del Trueno: la más surtida, con lo raro.
  ('trueno', 'super-potion'), ('trueno', 'full-heal'), ('trueno', 'revive'), ('trueno', 'oran-berry'), ('trueno', 'leftovers'),
  ('trueno', 'thunder-stone'), ('trueno', 'leaf-stone'), ('trueno', 'shiny-stone'), ('trueno', 'dusk-stone'), ('trueno', 'link-cable');

-- Comprar solo lo que vende la tienda de la zona en que está la partida.
create or replace function public.shop_buy(p_save uuid, p_item text, p_qty integer default 1)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  price integer;
  cost integer;
  m integer;
  z text;
begin
  perform public.assert_save_owner(p_save);
  if p_qty is null or p_qty < 1 or p_qty > 99 then raise exception 'Cantidad no válida'; end if;
  price := public.item_buy_price(p_item);
  if price is null then raise exception 'Ese objeto no está a la venta'; end if;
  select zone_id into z from public.saves where id = p_save;
  if not exists (select 1 from public.shop_stock where zone_id = z and item_id = p_item) then
    raise exception 'Esta tienda no vende ese objeto';
  end if;
  cost := price * p_qty;
  select money into m from public.saves where id = p_save for update;
  if m < cost then raise exception 'No tienes suficientes esquirlas'; end if;
  update public.saves set money = money - cost where id = p_save returning money into m;
  return jsonb_build_object('money', m, 'items', jsonb_build_object(p_item, public.bag_add(p_save, p_item, p_qty)));
end;
$$;
