# Métricas de jugadores

Estadísticas **por cuenta** (suman todas las partidas del usuario) que el administrador consulta en la pestaña
«Métricas» del panel `/admin`. Se guardan en el servidor; el navegador nunca escribe una métrica.

## Tablas

| Tabla | Contenido |
| --- | --- |
| `metric_defs` | Catálogo: clave, categoría, nombre ES/EN, unidad (`count`, `seconds`, `shards`, `exp`), tipo (`sum` o `max`) y si es interna (`hidden`). |
| `player_metrics` | Valor de cada métrica por usuario (`user_id`, `metric`, `value`). |
| `metric_daily` | Total global por día y métrica, para la evolución en el tiempo. Solo las métricas de tipo `sum`. |

## Quién escribe y quién lee

- **Escribir:** solo funciones internas del servidor, que ningún cliente puede llamar (ni jugadores, ni administradores, ni anónimos):
  - `bump_metric(usuario, clave, cantidad)`: suma (y acumula en el total del día). Ignora cantidades ≤ 0.
  - `max_metric(usuario, clave, valor)`: guarda un máximo (la mejor racha); solo sube.
  - `set_metric(usuario, clave, valor)`: fija un contador interno (la racha actual); solo para métricas ocultas.
  - Una clave desconocida, o usar la función que no corresponde al tipo, falla: así una errata no pasa desapercibida.
- **Leer:** solo un administrador y solo en las peticiones del panel, que mandan la cabecera `x-admin-panel: 1` (igual que las partidas).
  Un administrador jugando no ve las métricas de nadie.

## Catálogo (30 métricas)

| Categoría | Clave | Qué cuenta |
| --- | --- | --- |
| tiempo | `play_seconds` | Segundos jugados (con la pestaña visible). |
| tiempo | `sessions` | Sesiones de juego. |
| combate | `battles_won`, `battles_lost`, `battles_fled` | Combates ganados, perdidos y huidas. |
| combate | `wild_battles`, `duel_battles`, `boss_wins` | Combates salvajes, duelos y jefes derrotados. |
| combate | `foes_defeated`, `own_fainted` | Pokémon rivales derrotados y Pokémon propios debilitados. |
| combate | `best_streak` (máximo), `streak_now` (interna) | Mejor racha de victorias y racha actual. |
| combate | `exp_gained`, `levels_gained` | Experiencia y niveles ganados. |
| equipo | `recruited`, `released`, `evolutions` | Reclutados, liberados y evoluciones. |
| objetos | `items_used`, `items_bought`, `items_sold`, `items_crafted` | Uso, compra, venta y fabricación de objetos. |
| objetos | `chests_opened`, `heals` | Cofres abiertos y curaciones del equipo. |
| economía | `shards_earned`, `shards_spent` | Esquirlas ganadas y gastadas. |
| historia | `saves_created`, `story_flags`, `chapters_done`, `embers`, `zones_visited` | Partidas creadas, banderas, capítulos, Brasas del Eco y cambios de zona. |

## Dónde se registra cada métrica

Dentro de la misma transacción que la acción, en la función que la valida (así una acción rechazada no cuenta):

| Función | Métricas |
| --- | --- |
| `claim_battle` | `battles_won/lost/fled`, `wild_battles`, `duel_battles`, `boss_wins`, `foes_defeated`, `own_fainted`, `best_streak`/`streak_now`, `exp_gained`, `levels_gained`, `shards_earned`, `items_used` |
| `recruit_from_ticket` | `recruited` (y `released` si hace sitio) |
| `release_party_member` | `released` |
| `evolve_member` | `evolutions` (y `items_used` si gasta una piedra) |
| `use_item` | `items_used` |
| `heal_party` | `heals` (solo si alguien necesitaba cura) |
| `open_chest` | `chests_opened` |
| `shop_buy`, `shop_sell`, `shop_craft` | `items_bought` y `shards_spent`; `items_sold` y `shards_earned`; `items_crafted` |
| `set_story_flag` | `story_flags` y, según la bandera, `chapters_done` o `embers` |
| `set_zone` | `zones_visited` (solo si cambia de zona) |
| `create_game` | `saves_created` |

`play_seconds` y `sessions` los registra el latido de tiempo de juego (tarea 3/6).

Un combate solo se cuenta al cobrarse. Si se cierra la pestaña a mitad de combate, no queda registrado.
La racha de victorias sube con cada victoria, se pone a 0 al perder y no cambia al huir.

## Rellenado inicial

Al crear las tablas se rellenaron las métricas que se pueden derivar de las partidas existentes:
`saves_created`, `story_flags`, `chapters_done` y `embers`. El resto empieza a contar desde que se registra cada acción.

## Limitaciones

- Lo que el navegador cuenta de un combate (por ejemplo cuántos Pokémon propios se debilitaron) lo declara el cliente; el servidor lo acota
  (nunca más que los miembros del equipo ni que los rivales del ticket), pero no puede demostrarlo. Son estadísticas, no reglas de juego.
- Las métricas no se pueden editar desde el panel; son un registro, no un ajuste.
