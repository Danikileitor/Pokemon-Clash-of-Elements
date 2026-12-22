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

## Equipo, historia, zona y partida nueva

Desde la v0.42.0 el jugador ya **no puede escribir en `saves`, `party_members` ni `save_items`**: solo leer lo suyo. Lo demás son funciones:

- `create_game(inicial)`: valida el inicial (`starter_candidates`), usa el nombre del perfil, máximo 10 partidas por usuario.
- `open_save(partida)`: marca la partida como jugada ahora (`saves.last_played_at`); solo la propia. «Continuar» abre la de fecha más reciente. La fecha no se puede escribir a mano. Las partidas nuevas empiezan con la fecha de su creación.

### Varias partidas en el cliente

- **Portada:** con sesión, tres botones. **Continuar** abre la última partida jugada, **Cargar partida** lleva a la lista (hasta 10, la última jugada primero, con el inicial, su nivel, el capítulo, la zona, las esquirlas y cuándo se jugó) y **Nueva partida** lleva al cuestionario sin crear nada hasta que se acepta un Pokémon. Sin sesión, un único botón de iniciar sesión.
- **Seguridad ante fallos:** si no se pueden consultar las partidas, los tres botones quedan desactivados con un «Reintentar» (así no se crea una partida duplicada). Con 10 partidas, «Nueva partida» avisa del máximo y manda a «Cargar partida» para borrar alguna.
- **Borrar partidas:** cada partida de «Cargar partida» lleva a su derecha una papelera. Pide confirmación en un diálogo
  (con el nombre y el capítulo de esa partida; Esc o «Cancelar» lo cierran sin borrar nada) y llama a `delete_save(partida)`.
  Los jugadores solo pueden **leer** sus partidas, así que no hay borrado directo: la función comprueba que la partida es
  de quien llama (`assert_save_owner`) y la elimina; equipo, mochila, cofres abiertos, duelos y entradas de combate se van
  con ella (todas sus claves foráneas son `ON DELETE CASCADE`). Las métricas son del jugador, no de la partida, y no se
  tocan. Un anónimo no puede llamarla. Comprobado en la base de datos en el bloque 39 de `supabase/tests/server-rules.sql`.
  Si falla, el aviso sale en la lista y la partida no se quita. Otra pestaña que siga jugando esa partida fallará en su
  siguiente llamada al servidor (la partida ya no existe).
- **Estado limpio:** entrar a una partida (`src/game/flow.ts`: `continueGame`, `loadGame`, `startNewGame`) llama antes a `resetSession`, que borra historia, equipo abierto, tienda, mapa, posición y duelo de la partida anterior.
- **Capítulo mostrado:** sale de las banderas (`src/game/progress.ts`): el siguiente al último `chapterN_done`, o «Historia completada» con `game_complete`.
- `set_story_flag(partida, bandera)`: solo banderas que existen (`story_flag_defs`) y con sus requisitos cumplidos. Cada
  bandera puede llevar tres listas: `requires` (hacen falta todas), `requires_any` (hace falta al menos una) y `excludes`
  (si alguna de esas ya está puesta, se rechaza: caminos que se cierran entre sí, como la elección del capítulo 11 y los
  finales). Marcar una bandera que ya estaba puesta es inocuo.
- `set_zone(partida, zona)`: solo zonas que existen (`game_zones`) y cuya bandera de acceso ya está.
- `rename_member`, `set_move_order`, `swap_party_slots`, `release_party_member`: comprueban que el miembro es tuyo; el mote
  se limpia en el servidor y liberar respeta al inicial, a los de la historia y al último Pokémon.

**Cofres que marcan una bandera**: `chests.sets_flag` (opcional) marca esa bandera al abrir el cofre, en la misma
transacción y con las mismas reglas que `set_story_flag`: si todavía no se puede marcar, el cofre queda cerrado.
Es lo que usan los Ecos Perdidos del Acto III.

**Banderas y zonas nuevas**: al añadir una bandera de historia o una zona hay que añadir su fila en una migración
(`story_flag_defs` / `game_zones`); si no, el servidor la rechaza. `src/game/storyParity.test.ts` falla si el código usa una
bandera que el servidor no conoce, si los requisitos tienen ciclos o si una zona no coincide con su salida.

`src/lib/noDirectWrites.test.ts` impide que el código del juego vuelva a escribir en las tablas de partida.

## Lo que sigue sin demostrar el servidor

Que un combate se ganó (ver «Límite conocido»). Y las banderas de historia que tienen requisitos cumplidos pueden marcarse
sin haber visto la escena: el servidor evita saltarse capítulos, no obliga a verlos.
