# Reglas de progreso en el servidor

El juego guarda el progreso en Supabase. Para que un jugador no pueda inventarse experiencia, esquirlas u objetos
llamando a la API por su cuenta, **las reglas que dan recompensas viven en funciones de la base de datos** y el navegador
solo cuenta lo que ha pasado. Todas son `security definer`, comprueban con `auth.uid()` que la partida es de quien llama
y solo se pueden ejecutar con sesión iniciada (los visitantes sin sesión no pueden).

## Límite conocido (importante)

**El combate lo sigue simulando el navegador**, así que el servidor no puede demostrar que se ganó. Lo que sí hace es
acotar lo que se puede conseguir: un combate abierto cada vez, rivales elegidos por el servidor, tiempo mínimo de
4 segundos, tope de 4 Pokémon repartiéndose la experiencia, PS recortados al máximo y recompensas siempre calculadas por
el servidor con los ajustes del panel. Un jugador técnico puede «ganar» combates sin jugarlos; no puede fijarse la
experiencia, las esquirlas ni el botín que cobra. Simular el combate entero en el servidor sería otro proyecto mucho mayor.

## Piezas

| Pieza | Para qué |
| --- | --- |
| `game_setting_defaults` + `setting(clave)` | Valores por defecto de los ajustes (espejo de `SETTING_DEFS`) y valor en uso (el del panel de admin o el de por defecto) |
| `calc_max_hp`, `exp_for_level`, `level_for_exp` | Las mismas fórmulas del motor del juego |
| `battle_tickets`, `duels`, `save_duels` | Un ticket por combate (un solo uso, caduca a las 3 h) y si un duelo ya se cobró |
| `start_wild_encounter(partida)` | Elige especies y niveles según la zona y emite el ticket |
| `start_duel(partida, duelo)` | Emite el ticket de un duelo guionizado (los rivales están en `duels`) |
| `claim_battle(ticket, resultado, equipo, objetos)` | Guarda PS/estados y **calcula** experiencia, niveles, amistad, esquirlas, botín y reclutas |
| `recruit_from_ticket(ticket, oferta, liberar?)` | Reclutar solo contra un combate salvaje ganado; con el equipo lleno libera a quien se elija |
| `shop_items`, `recipes`, `shop_buy/sell/craft` | Tienda y taller con los precios del servidor |
| `item_defs`, `use_item`, `equip_item`, `heal_party`, `evolve_member`, `ensure_bag` | Objetos, curandera, evolución y kit inicial |

## Qué manda el navegador y qué decide el servidor

- **El navegador manda:** el resultado (ganar / perder / huir), cómo ha acabado cada miembro (PS, estado, objeto equipado,
  quién estaba en el campo) y qué objetos gastó.
- **El servidor decide:** los rivales, la experiencia, los niveles, la amistad, las esquirlas, el botín, quién pide unirse,
  qué cuesta cada cosa y si una evolución es posible. Una prueba (`src/data/battles.test.ts`) comprueba que el cliente
  nunca envía cantidades ganadas.

## Datos duplicados cliente ↔ servidor

Algunos datos están en el código (para mostrarlos) y en la base de datos (para validarlos). Hay pruebas automáticas que
fallan si dejan de coincidir:

- Ajustes por defecto, rangos y tipos: `src/game/settingsParity.test.ts`.
- Precios y recetas: `src/data/shopServer.test.ts`.
- Efecto de cada objeto y kit inicial: `src/data/itemsServer.test.ts`.
- Rival del duelo de Lumen (`duels`): lo fija la tabla, no el cliente.

Si cambias un precio, una receta o un objeto, cámbialo en el código **y** en una migración nueva.

## Pruebas de seguridad

`supabase/tests/server-rules.sql` intenta todas las trampas (cobrar al instante o dos veces, miembros ajenos, objetos que
no tienes, PS inflados, liberar al inicial, repetir un duelo, comprar sin dinero, evolucionar donde no se puede…). Se
ejecuta contra la base de datos real y no deja nada guardado. Cualquier línea con «BAD» es un fallo.

## Pendiente

El equipo (mote, orden, movimientos, liberar), la historia y la zona todavía se escriben desde el navegador. Se cierra en
la tarea «Servidor 2/2».
