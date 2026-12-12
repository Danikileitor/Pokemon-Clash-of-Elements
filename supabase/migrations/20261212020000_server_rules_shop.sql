-- Reglas de progreso en el servidor (3/n): tienda y taller.
--  · shop_items / recipes: precios base y recetas (espejo de BUY_PRICES y RECIPES en src/battle/shop.ts; una prueba
--    comprueba que coinciden).
--  · shop_buy / shop_sell / shop_craft: el servidor aplica los precios con los ajustes del panel de admin
--    (shop.buy_multiplier, shop.sell_ratio, shop.material_price) y cambia dinero y mochila en una sola transacción.
-- Nada de esto es accesible directamente desde el cliente.

create table public.shop_items (
  item_id    text primary key,
  base_price integer not null check (base_price > 0)
);
alter table public.shop_items enable row level security;
revoke all on public.shop_items from anon, authenticated;

insert into public.shop_items (item_id, base_price) values
  ('potion', 30),
  ('super-potion', 80),
  ('antidote', 25),
  ('full-heal', 60),
  ('revive', 200),
  ('oran-berry', 90),
  ('leftovers', 500),
  ('fire-stone', 400),
  ('water-stone', 400),
  ('thunder-stone', 400),
  ('leaf-stone', 400),
  ('moon-stone', 400),
  ('sun-stone', 400),
  ('shiny-stone', 400),
  ('dusk-stone', 400),
  ('dawn-stone', 400),
  ('ice-stone', 400),
  ('link-cable', 600);

create table public.recipes (
  id     text primary key,
  output text not null,
  qty    integer not null check (qty > 0),
  inputs jsonb not null check (jsonb_typeof(inputs) = 'object')
);
alter table public.recipes enable row level security;
revoke all on public.recipes from anon, authenticated;

insert into public.recipes (id, output, qty, inputs) values
  ('potion', 'potion', 2, '{"mat-grass":1,"mat-normal":1}'),
  ('super-potion', 'super-potion', 1, '{"mat-grass":2,"mat-water":1}'),
  ('antidote', 'antidote', 2, '{"mat-poison":1}'),
  ('full-heal', 'full-heal', 1, '{"mat-psychic":1,"mat-fairy":1}'),
  ('revive', 'revive', 1, '{"mat-fire":2,"mat-ghost":1}'),
  ('oran-berry', 'oran-berry', 1, '{"mat-grass":2}'),
  ('leftovers', 'leftovers', 1, '{"mat-normal":3,"mat-ground":2}');

-- Precios (con los ajustes del panel). Compra: round(base × multiplicador), mínimo 1.
-- Venta: floor(base × proporción), mínimo 1; los materiales pagan un precio fijo.
create or replace function public.item_buy_price(p_item text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select greatest(1, round(s.base_price * public.setting('shop.buy_multiplier')))::integer from public.shop_items s where s.item_id = p_item
$$;

create or replace function public.item_sell_price(p_item text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_item like 'mat-%' then public.setting('shop.material_price')::integer
    else (select greatest(1, floor(s.base_price * public.setting('shop.sell_ratio')))::integer from public.shop_items s where s.item_id = p_item)
  end
$$;

-- Cantidad actual de un objeto en la mochila de una partida (0 si no hay fila).
create or replace function public.bag_qty(p_save uuid, p_item text)
returns integer
language sql
stable
security definer
set search_path = public
as $$ select coalesce((select quantity from public.save_items where save_id = p_save and item_id = p_item), 0) $$;

-- Suma (o resta) a la mochila; nunca deja cantidades negativas.
create or replace function public.bag_add(p_save uuid, p_item text, p_delta integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  q integer;
begin
  insert into public.save_items (save_id, item_id, quantity) values (p_save, p_item, greatest(0, p_delta))
  on conflict (save_id, item_id) do update set quantity = public.save_items.quantity + p_delta
  returning quantity into q;
  return q;
end;
$$;

-- Comprar: {"money": 70, "items": {"potion": 6}}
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
begin
  perform public.assert_save_owner(p_save);
  if p_qty is null or p_qty < 1 or p_qty > 99 then raise exception 'Cantidad no válida'; end if;
  price := public.item_buy_price(p_item);
  if price is null then raise exception 'Ese objeto no está a la venta'; end if;
  cost := price * p_qty;
  select money into m from public.saves where id = p_save for update;
  if m < cost then raise exception 'No tienes suficientes esquirlas'; end if;
  update public.saves set money = money - cost where id = p_save returning money into m;
  return jsonb_build_object('money', m, 'items', jsonb_build_object(p_item, public.bag_add(p_save, p_item, p_qty)));
end;
$$;

-- Vender: {"money": 130, "items": {"potion": 4}}
create or replace function public.shop_sell(p_save uuid, p_item text, p_qty integer default 1)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  price integer;
  m integer;
begin
  perform public.assert_save_owner(p_save);
  if p_qty is null or p_qty < 1 or p_qty > 9999 then raise exception 'Cantidad no válida'; end if;
  price := public.item_sell_price(p_item);
  if price is null then raise exception 'El mercader no compra eso'; end if;
  perform 1 from public.saves where id = p_save for update;
  if public.bag_qty(p_save, p_item) < p_qty then raise exception 'No tienes tantos'; end if;
  update public.saves set money = money + price * p_qty where id = p_save returning money into m;
  return jsonb_build_object('money', m, 'items', jsonb_build_object(p_item, public.bag_add(p_save, p_item, -p_qty)));
end;
$$;

-- Fabricar (una vez la receta): devuelve las cantidades nuevas de todo lo que cambia.
create or replace function public.shop_craft(p_save uuid, p_recipe text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.recipes;
  inp record;
  items jsonb := '{}'::jsonb;
  m integer;
begin
  perform public.assert_save_owner(p_save);
  select * into r from public.recipes where id = p_recipe;
  if not found then raise exception 'Receta desconocida'; end if;
  perform 1 from public.saves where id = p_save for update;
  for inp in select key, value from jsonb_each(r.inputs) loop
    if public.bag_qty(p_save, inp.key) < (inp.value #>> '{}')::integer then raise exception 'Te faltan materiales'; end if;
  end loop;
  for inp in select key, value from jsonb_each(r.inputs) loop
    items := items || jsonb_build_object(inp.key, public.bag_add(p_save, inp.key, -(inp.value #>> '{}')::integer));
  end loop;
  items := items || jsonb_build_object(r.output, public.bag_add(p_save, r.output, r.qty));
  select money into m from public.saves where id = p_save;
  return jsonb_build_object('money', m, 'items', items);
end;
$$;

revoke execute on function public.item_buy_price(text), public.item_sell_price(text), public.bag_qty(uuid, text),
  public.bag_add(uuid, text, integer) from public, anon, authenticated;
revoke execute on function public.shop_buy(uuid, text, integer), public.shop_sell(uuid, text, integer), public.shop_craft(uuid, text) from public, anon;
grant execute on function public.shop_buy(uuid, text, integer), public.shop_sell(uuid, text, integer), public.shop_craft(uuid, text) to authenticated;
