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

`play_seconds` y `sessions` los registra `track_play` (ver «Tiempo de juego»).

Un combate solo se cuenta al cobrarse. Si se cierra la pestaña a mitad de combate, no queda registrado.
La racha de victorias sube con cada victoria, se pone a 0 al perder y no cambia al huir.

## Tiempo de juego

- **Cliente** (`src/game/playClock.ts`): mientras hay sesión iniciada y se está en el mundo o en un combate, un reloj cuenta solo el tiempo con
  la pestaña visible y manda un latido (`track_play`) cada minuto, y otro al ocultar la pestaña. Un salto grande entre avisos (equipo dormido)
  cuenta como mucho 30 s. El primer latido manda 0 s y solo abre la sesión.
- **Servidor** (`track_play`): nunca acredita más tiempo real del que ha pasado. Lo que no se ha usado queda en una reserva de como mucho
  150 s y cada llamada acredita como máximo 90 s, así que llamar más rápido o inventar segundos no suma más que el reloj real.
  La tabla `play_state` (último latido) no la lee ningún cliente.
- **Sesión:** empieza cuando pasan más de 10 minutos sin latidos; la primera llamada acredita 0 s y suma 1 a `sessions`.
- **Límite:** la estadística cuenta tiempo con la pestaña visible, no actividad real: una pestaña abierta y sin tocar sigue sumando.

## Panel de administrador: pestaña «Métricas»

`/admin` → «Métricas» (`src/ui/admin/MetricsTab.tsx`). Lee con el cliente del panel (`src/data/adminMetrics.ts`, cabecera `x-admin-panel`).
Los cálculos están aparte, en `src/ui/admin/metricsView.ts`, con pruebas.

- **Tarjetas:** jugadores con datos, activos en los últimos 7 días (alguna métrica anotada), tiempo total jugado y combates ganados.
- **Registro global:** una fila por métrica con el total de todos los jugadores, cuántos la tienen, la media y el líder. En las de tipo máximo
  (mejor racha) el total es el mejor valor de cualquier jugador. Las métricas internas no se enseñan.
- **Evolución diaria:** barras de los últimos 14 días (fechas UTC) con el total global de la métrica elegida.
- **Jugadores:** tabla jugadores × métricas con búsqueda por nombre, orden por cualquier columna y 25 filas por página.
- La lectura va por páginas de 1000 filas hasta un tope de 50 000 (unos 1600 jugadores); si se alcanza, el panel lo avisa.

### Ranking por métrica y ficha de jugador

Dentro de «Métricas» hay tres vistas: **Registro global**, **Ranking por métrica** y **Ficha de jugador** (`src/ui/admin/MetricsRanking.tsx`).

- **Ranking:** se elige una métrica y cuántos puestos mostrar (10, 25, 50 o todos). Cada fila tiene puesto, nombre, valor y una barra proporcional al primero.
  Los empates comparten puesto y el siguiente salta (1, 2, 2, 4). Quien no tiene la métrica no sale. Pulsar una fila abre la ficha de ese jugador.
- **Ficha:** se busca al jugador por nombre y se ven todas sus métricas con su puesto en cada ranking («11.º de 31») o «Sin datos».
  El botón «Ver sus partidas» abre la pestaña Partidas con su nombre ya escrito en la búsqueda.

## Rellenado inicial

Al crear las tablas se rellenaron las métricas que se pueden derivar de las partidas existentes:
`saves_created`, `story_flags`, `chapters_done` y `embers`. El resto empieza a contar desde que se registra cada acción.

## Privacidad

Las estadísticas son datos personales asociados a la cuenta. La política de privacidad (`src/legal/content.ts`, en español e inglés) las menciona
como «estadísticas de juego», explica que solo las consulta la persona que administra el juego, que se usan para equilibrar y mejorar el juego
(interés legítimo) y que se borran junto con la cuenta (`on delete cascade` sobre `auth.users`). Una prueba (`src/legal/metricsDisclosure.test.ts`)
falla si se quita esa mención. Si se añaden métricas de otro tipo (por ejemplo, de dispositivo o ubicación), hay que revisar la política.

## Limitaciones

- Lo que el navegador cuenta de un combate (por ejemplo cuántos Pokémon propios se debilitaron) lo declara el cliente; el servidor lo acota
  (nunca más que los miembros del equipo ni que los rivales del ticket), pero no puede demostrarlo. Son estadísticas, no reglas de juego.
- Las métricas no se pueden editar desde el panel; son un registro, no un ajuste.
