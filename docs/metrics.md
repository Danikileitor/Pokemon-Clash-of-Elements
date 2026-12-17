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

## Rellenado inicial

Al crear las tablas se rellenaron las métricas que se pueden derivar de las partidas existentes:
`saves_created`, `story_flags`, `chapters_done` y `embers`. El resto empieza a contar desde que se registra cada acción.

## Limitaciones

- Lo que el navegador cuenta de un combate (por ejemplo cuántos Pokémon propios se debilitaron) lo declara el cliente; el servidor lo acota
  (nunca más que los miembros del equipo ni que los rivales del ticket), pero no puede demostrarlo. Son estadísticas, no reglas de juego.
- Las métricas no se pueden editar desde el panel; son un registro, no un ajuste.
