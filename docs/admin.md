# Panel de administración

Página `/admin`, pensada para el dueño del juego. No se menciona en ningún sitio: solo las cuentas administradoras
ven el botón **Admin** en la portada (junto a la versión), y quien abra `/admin` sin serlo vuelve a la portada
sin ningún mensaje que delate que la página existe.

## Quién es administrador

La tabla `admins` (`user_id`) decide. Solo se gestiona con SQL o con la clave de servicio; ningún cliente puede leerla
ni escribirla. La cuenta con nombre de usuario **Danikileitor** es administradora desde la migración
`20261211090000_admin.sql`. Para dar o quitar el permiso, en el editor SQL de Supabase:

```sql
insert into public.admins (user_id) select id from public.profiles where username = 'NombreDeUsuario';
delete from public.admins where user_id = (select id from public.profiles where username = 'NombreDeUsuario');
```

## Cómo se protege

El permiso se comprueba **en la base de datos** (políticas RLS que llaman a `is_admin()`), no en la interfaz:
aunque alguien adivine `/admin` o llame a la API a mano, sin ser administrador no ve ni cambia nada de administración.

- `game_settings`: la lee cualquiera (el juego la necesita); solo un administrador la escribe.
- `admin_log`: solo un administrador la lee y solo puede añadir entradas, siempre a su nombre. Nadie puede editarla ni borrarla.
- `saves`, `party_members`, `save_items`, `profiles`: además de sus políticas de siempre (cada jugador, lo suyo), los administradores acceden a todo
  **solo cuando la petición viene del panel**, que manda la cabecera `x-admin-panel: 1` (`adminDb` en `src/lib/supabase.ts`).
  Al jugar, un administrador ve únicamente sus propios datos; si no, «Jugar» podría abrirle la partida de otro jugador
  (fallo de la v0.35.1, corregido en la v0.39.1). Además `loadLatestSave()` filtra siempre por el usuario, y
  `src/lib/adminGuard.test.ts` impide que `adminDb` se use fuera del panel.
- `admin_remove_party_member`: quita un miembro del equipo sin las protecciones del jugador; exige ser administrador.

`supabase/tests/admin-security.sql` comprueba todo esto simulando a un jugador normal, a un visitante sin sesión y a
un administrador. Se ejecuta en el editor SQL; no deja nada guardado y devuelve un informe (cualquier `(BAD)` es un fallo).
Conviene repetirlo tras cambiar políticas.

## Pestañas

- **Ajustes**: 18 variables del juego (experiencia, probabilidad de reclutar, esquirlas, precios, amistad, encuentros
  y niveles salvajes por zona). Se validan (rango y tipo), se pueden restablecer al valor por defecto y los jugadores
  las reciben al entrar al juego. La lista está en `src/game/settings.ts`: para añadir una variable se añade su
  definición y se lee con `getSetting('clave')`.
  - **Índice fijo:** a la izquierda (arriba, en una barra horizontal, en pantallas estrechas) siempre a la vista; marca
    la sección que se está leyendo y salta a cualquiera con un clic. Tiene un grupo por cada grupo de ajustes, cada
    zona dentro de «Zonas» y cada tienda dentro de «Tienda de Garra». Código: `SettingsIndex.tsx` y `settingsIndex.ts`
    (la parte pura, con pruebas).
  - **Tienda de Garra:** qué vende cada una de las cinco tiendas (casillas de marcar, se guardan al instante) y el
    precio base de cada objeto (entero de 1 a 100000, con «Restablecer» al de siempre). Escribe en `shop_stock` y
    `shop_items` (solo un administrador puede; los demás las leen) y anota `shop.stock.add`, `shop.stock.remove` y
    `shop.price` en el registro. El servidor aplica el cambio en la siguiente compra; el cliente carga la tienda al
    entrar (`loadShopConfig`). Solo se editan objetos que ya existen en `shop_items`; añadir un objeto nuevo a la
    tienda sigue pidiendo una migración.
- **Partidas**: todas las partidas, con búsqueda por usuario, jugador, inicial o zona. El detalle permite editar el
  nombre, las esquirlas, la zona, las banderas de la historia, cada miembro del equipo (nivel, experiencia, PS, estado,
  objeto, amistad, marcas de inicial e historia), añadir o quitar Pokémon, la mochila y borrar la partida (hay que
  escribir el nombre del usuario para confirmar).
- **Métricas**: estadísticas de los jugadores por cuenta (tiempo jugado, combates, Pokémon derrotados y debilitados, objetos, esquirlas,
  capítulos...) con tres vistas: registro global, ranking por métrica y ficha de cada jugador. Es solo lectura; se registran desde las
  funciones del servidor. Detalle en `docs/metrics.md`.
- **Registro**: lo que se ha hecho desde el panel, con quién, cuándo y los valores antes y después.

## Qué puede escribir un jugador

Nada directamente. Desde la v0.42.0 la base de datos solo deja a un jugador **leer** sus partidas, equipos y mochilas;
todo cambio (partida nueva, historia, zona, mote, orden de movimientos, equipo, tienda, objetos, combates) pasa por
funciones del servidor que lo validan (ver `docs/server-rules.md`). El panel de administrador escribe con sus propias
políticas, que solo valen con la cabecera `x-admin-panel` y una cuenta admin.
