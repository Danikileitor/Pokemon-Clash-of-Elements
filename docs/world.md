# Eldara: mapa del mundo y progresión (Acto II)

Este documento fija la geografía, las conexiones, el clima y los niveles del **Acto II** (capítulos 4 a 10). Es el plano de
trabajo: cada capítulo lo sigue y, si algo cambia al construirlo, se corrige aquí. La historia vive en `docs/story.md`;
las zonas, en `src/world/zones.ts`; los ajustes de niveles, en el panel de administrador (`wild.<zona>.min|max`).

## 1. Qué hay hoy (Acto I)

| Zona | Id | Conexiones | Niveles salvajes | Clima |
| --- | --- | --- | --- | --- |
| Prado Albor | `meadow` | Sur → Sendero | 3–6 | — |
| Sendero de las Brasas | `sendero` | Norte → Prado, sur → Aldea | 5–8 | — |
| Aldea de Ceniza | `aldea` | Norte → Sendero, este → Camino | sin salvajes | — |
| Camino de Escarcha | `camino` | Oeste → Aldea, este → Vigías | 8–11 | nieve |
| Paso de los Vigías | `vigias` | Oeste → Camino, norte → Mirador | sin salvajes | — |

## 2. La forma del mundo

El Acto I dejó una línea (Prado → Sendero → Aldea → Camino → Vigías). El Acto II la convierte en **tres polos** unidos por
esa línea. Cada Guardián vive en el borde de su polo, con una **ruta** (zona de salvajes) y un **santuario** (sin salvajes:
la prueba, el jefe y la Brasa).

```
                 Cumbre de la Tormenta (Zapdos)
                          |  Senda del Trueno
   Cumbre de Escarcha ── Paso de los Vigías ── Camino de Escarcha ── Aldea de Ceniza ── Risco del Alba (Moltres)
   (Articuno)                (polo del Cielo)                            (polo de la Manada)    Ruta de la Ceniza → Caldera (Entei)
                                                                              |
                                                                       Sendero de las Brasas
                                                                              |
   Orilla de la Aurora (Suicune) ── Prado Albor ── Llanura de la Tormenta (Raikou)
                                  (polo del Prado)
```

- **Polo de la Manada (Aldea):** oeste → ruta del Alba y Moltres; sur → ruta de la Ceniza y Entei.
- **Polo del Cielo (Vigías):** norte (desde el Mirador) → ruta de Escarcha y Articuno; este → Senda del Trueno y Zapdos.
- **Polo del Prado:** oeste → Orilla de la Aurora y Suicune; este → Llanura de la Tormenta y Raikou.
- **Capítulo 10:** las **Ruinas de la Torre Ceniza**, al este de la Ruta de la Ceniza (al sur de la Aldea), solo se abren con las seis Brasas.

Las salidas nuevas existen desde el principio, cerradas por la niebla con el mensaje de siempre (`blocked`), y cada
capítulo abre la suya.

## 3. Orden, zonas, clima y niveles

El orden es **lineal** (lo marca `docs/story.md`): cada capítulo exige acabar el anterior. Las zonas de ruta tienen salvajes;
los santuarios no.

| Cap. | Guardián | Ruta (zona) | Santuario (zona) | Clima ruta / santuario | Salvajes (ruta) | Jefe |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | Moltres | Risco del Alba (`alba`) | Santuario del Alba (`santuario_alba`) | sol / sol | 11–14 (fuego, volador) | Moltres 18 |
| 5 | Entei | Ruta de la Ceniza (`ceniza`) | Caldera de Entei (`caldera`) | arena / sol | 14–17 (fuego, tierra, roca) | Entei 22 |
| 6 | Articuno | Senda de Escarcha (`escarcha`) | Cumbre de Escarcha (`cumbre_escarcha`) | granizo / nieve | 17–20 (hielo, volador) | Articuno 26 |
| 7 | Suicune | Orilla de la Aurora (`orilla`) | Santuario de la Aurora (`santuario_aurora`) | lluvia / despejado | 20–23 (agua, hielo) | Suicune 30 |
| 8 | Zapdos | Senda del Trueno (`trueno`) | Cumbre de la Tormenta (`cumbre_tormenta`) | lluvia / lluvia | 23–26 (eléctrico, volador) | Zapdos 34 |
| 9 | Raikou | Llanura de la Tormenta (`llanura`) | Santuario del Rayo (`santuario_rayo`) | arena / lluvia | 26–29 (eléctrico, normal) | Raikou 38 |
| 10 | El Silencio | — | Ruinas de la Torre Ceniza (`ruinas`) | — / sin clima | 30–34 (fantasma, oscuro) | Manifestación 42 |

- Los niveles salvajes y de jefe son un **punto de partida**: son ajustes del panel de administrador, así que se afinan sin
  tocar el código. Cada zona nueva necesita su fila en `game_zones` y sus ajustes `wild.<zona>.min|max` en
  `game_setting_defaults` (las pruebas de paridad lo vigilan).
- Los tipos de cada ruta los elige el servidor (`start_wild_encounter`) con un filtro por tipos como el del Camino de
  Escarcha; las especies legendarias y las demasiado fuertes quedan fuera.
- Los **Guardianes no se reclutan** (decisión de diseño): son aliados de la historia. Entregan la Brasa y siguen en su santuario.
- Las **Brasas del Eco** son solo historia y acceso, sin bonus de combate (decisión de diseño).

## 4. Qué lleva cada capítulo

Cada santuario es una escena en tres tiempos, con la misma estructura para que el servidor y las pruebas la reconozcan:

1. **Llegada:** La Voz presenta el lugar y aparece el **guardián del santuario** (un PNJ de la facción afín).
2. **Prueba:** un pequeño rompecabezas con los interactuables (interruptores, puertas, cofres) y un **duelo** con el guardián.
3. **Guardián:** diálogo con el Guardián, combate de jefe y entrega de la **Brasa del Eco**.

Además, cada **ruta** tiene un campamento con **curandera** y, en los capítulos 4, 6 y 8, a **Garra** con su tienda. Desde la v0.79.2 cada tienda de Garra tiene su propio surtido (§5t).

| Cap. | Prueba (interactuables) |
| --- | --- |
| 4 | Encender los cuatro braseros del Alba en el orden del amanecer. |
| 5 | Cruzar la caldera activando las plataformas de roca sobre la lava. |
| 6 | Atravesar el hielo resbaladizo hasta el interruptor del centro. |
| 7 | Bajar el nivel de las aguas con tres compuertas para abrir el paso. |
| 8 | Reconectar los pararrayos de la cumbre para abrir la puerta. |
| 9 | Seguir el rayo por la llanura hasta los tres postes de la tormenta. |
| 10 | Sin prueba: la revelación de El Silencio y su manifestación. |

## 5. Banderas e hilo de la historia

Las banderas siguen el patrón actual (`story_flag_defs`, con requisitos en cadena). Por cada Guardián `X`:

- `met_<guardián del santuario>` → `X_trial_done` (la prueba y el duelo) → `X_duel_done` (el combate de Guardián) → `ember_X` (la Brasa) → `chapterN_done`.
- El capítulo N exige `chapter(N-1)_done`, y la zona de su ruta se abre con esa bandera.
- El capítulo 10 exige las seis Brasas (`ember_moltres` … `ember_raikou`), y cierra el acto con `act2_done`.

Cada bandera nueva y cada zona nueva necesita su fila en una migración; la prueba de paridad avisa si se olvida.

## 5b. Las Brasas del Eco en el código

- **Datos:** `src/story/embers.ts` define las seis (nombre, Guardián, texto y color) en español e inglés, y `emberFlag(id)` da su bandera `ember_<id>`.
- **En un guion:** el paso `ember('moltres')` muestra la carta de la Brasa (pantalla completa con su brillo y un acorde) y marca la bandera al llegar a ella. La prueba de paridad entiende `ember('x')` como `ember_x`, así que **cada capítulo añade en su migración `ember_<id>`** (requisito: la bandera del combate de Guardián).
- **En el menú de equipo (Esc):** una sección «Brasas del Eco» con las seis y el contador `n/6`; las que faltan salen como `???`.
- Sin bonus de combate.

## 5c. Combates de jefe en el código

- **Servidor:** un duelo (`duels.enemies`) lleva por rival `{"species_id", "level"}` y, para un jefe, también `"moves"` (de 1 a 4 slugs de PokéAPI), `"ability"`, `"held_item"` (un objeto equipable) y `"boss": true`. Un disparador valida cada campo (especie, movimientos y habilidad existentes, nivel de 1 a 100, nada de campos desconocidos), así que una migración con un dato mal escrito falla al aplicarse. Un duelo se cobra una sola vez, no ofrece reclutas y no se puede repetir.
- **Cliente:** `loadCombatants` usa los movimientos y la habilidad fijados en lugar de los del aprendizaje. El rival `boss` se dibuja más grande, con brillo dorado y placa dorada; no cambia nada del cálculo del combate.
- **Presentación:** `DuelDef.intro` (texto ES/EN) es lo primero que se lee al empezar el combate; sin él sale «¡X quiere combatir!». El clima del santuario sale solo, porque es el clima base de su zona. En un duelo el rival ya no se llama «salvaje».
- **Perder un duelo:** solo ganar marca banderas y entrega la Brasa. Un duelo (`DuelDef`) lleva `onWin` (las banderas viven aquí), `onLose` (solo diálogo, sin `flag(`/`ember(`) y `retry` (lo que dice al volver a hablarle tras perder, sin repetir su presentación). El servidor solo da un duelo por ganado al ganarlo (`save_duels`), así que uno perdido se puede repetir; `src/story/duelLoss.test.ts` vigila que ningún guion de derrota avance la historia. El «ya perdí» se recuerda solo durante la sesión: al recargar, el rival vuelve a presentarse una vez.
- **Para añadir un jefe:** una migración con `insert into public.duels (id, enemies) values (...)` y un `DuelDef` en el guion del capítulo. Pruebas: bloque 7 de `supabase/tests/server-rules.sql` y `src/data/bossEnemies.test.ts`.

## 5d. Interactuables del mundo en el código

Las pruebas de los santuarios se montan con piezas que se declaran en la zona (`ZoneDef.objects` y `ZoneDef.puzzles`, ver `src/world/objects.ts`):

- **Casillas nuevas:** `L` lava (bloquea), `I` hielo (el Pokémon resbala con inercia hasta chocar o frenar; sin encuentros salvajes) y `gate` (verja dinámica que bloquea hasta resolver su grupo; no tiene carácter en el mapa).
- **Cofre** (`kind: 'chest'`): se abre una vez por partida. El contenido lo decide el servidor (tabla `chests`, función `open_chest`, solo en la zona donde se está). El id del cofre debe existir en una migración con su zona; una prueba de paridad lo comprueba.
- **Interruptor** (`kind: 'switch'`): pertenece a un grupo y tiene estilo (`brazier`, `rod`, `plate`, `wheel`). Si todos los del grupo llevan `order`, hay que activarlos en esa secuencia; un fallo reinicia el grupo.
- **Verja** (`gate`) y **tramo** (`span`): al resolverse su grupo, la verja se abre y las casillas del tramo pasan a ser pisables (lava → camino, agua → puente...).
- **Prueba** (`puzzles[grupo]`): `flag` opcional (bandera de historia, debe existir en el servidor) para que siga resuelta al volver, y `onSolved` opcional (escena). Los grupos que se resuelven por un combate usan `solvePuzzle`.
- **Uso:** pulsar E junto a un cofre o un interruptor (aviso «E · Abrir» / «E · Activar»; en táctil lo hace el botón de Hablar). Cofres e interruptores son sólidos. Un cofre abierto ya no avisa.
- **Material de los cofres:** objetos del catálogo o materiales `mat-<tipo>`, de 1 a 20 unidades.

## 5e. Mapa del mundo y viaje rápido en el código

- **Abrir:** botón «Mapa» (bajo «Equipo») o la tecla M; Esc cierra. Con un diálogo, la tienda o el menú de equipo abiertos no se abre. El mundo se pausa mientras está abierto.
- **Qué se ve:** `src/world/atlas.ts` da el sitio de cada zona en un lienzo de 100 × 56 y los caminos salen de las salidas de `zones.ts`. Una zona se **descubre** cuando se cumple su `opensWith` (la misma bandera que la abre en el servidor, `game_zones.requires_flag`); la zona donde se está siempre se ve.
- **Viaje rápido:** solo a zonas con `camp` cuya bandera de curandera ya está marcada (`met_savia`, `met_ambar`, `met_cefira`...). La llegada es la casilla del campamento, junto a la curandera, y se usa el mismo fundido y cartel que las salidas (`travelTo`). Se guarda la zona como en cualquier viaje. A zonas sin campamento solo se llega a pie.
- **Para cada zona nueva:** añadir su sitio en `ATLAS`, su `opensWith` (igual que en la migración) y, si tiene curandera, su `camp` con la bandera de la curandera y una casilla de llegada pisable, fuera de salidas y escenas. Las pruebas (`zones.test.ts`, `storyParity.test.ts`) fallan si falta algo, si las banderas no coinciden con el servidor o si la zona queda aislada del resto del mapa.
- **Límite conocido:** el servidor no sabe si has hablado con la curandera; solo comprueba que la zona está abierta (`set_zone`). Es un atajo de comodidad, no una puerta.

## 5f. Capítulo 4 en el código: el Risco y el Santuario del Alba

- **Zonas:** `alba` (Risco del Alba, ruta con salvajes de fuego y voladores, niveles 11-14, clima sol) y `santuario_alba` (sin salvajes, sol). Las dos se abren con `chapter3_done`. La Aldea de Ceniza tiene una salida nueva al oeste (`aldea-oeste`) que lleva al Risco; el Risco tiene una salida al norte que lleva al santuario y la del santuario vuelve al Risco.
- **Campamento:** Heliana (Sunflora, curandera, `met_heliana`) y Garra (tienda, `met_garra_alba`) en el centro del Risco. Heliana es destino de viaje rápido.
- **Prueba de los cuatro braseros:** en la plaza del santuario, el orden es el del sol: sureste, noreste, noroeste, suroeste. Resolverla marca `alba_braseros`, abre la doble verja y deja ver a Moltres en el altar.
- **Cofres:** `alba_cofre_ruta` (Risco: 3 Pociones y 2 Antídotos) y `alba_cofre` (santuario: 2 Superpociones y 3 materiales de fuego).
- **Banderas:** `met_heliana`, `met_garra_alba`, `alba_braseros` y `met_ascua` (requisito `chapter3_done`); después `moltres_trial_done` (braseros + Ascua) → `moltres_duel_done` → `ember_moltres` → `chapter4_done`.
- **Duelos:** `ascua` (Fletchinder 14, Talonflame 16) y el jefe `moltres` (nivel 18, movimientos, habilidad y objeto fijados). Un test comprueba que cada duelo del juego existe en el servidor.
- **Guion y personajes:** `src/story/chapter4.ts` (Ascua, la escena de llegada, la columna de braseros, Moltres y la Brasa); Ascua es una Talonflame a la izquierda de la verja y Moltres aparece en el altar al abrirse.
- **Mapa del mundo:** el Risco y el santuario ya salen en el atlas; al añadir cada capítulo se recoloca el lienzo si hace falta.

## 5g. Capítulo 5 en el código (1/2): la Ruta de la Ceniza y la Caldera de Entei

- **Zonas:** `ceniza` (Ruta de la Ceniza: dunas y roca chamuscada, salvajes de fuego, tierra y roca, niveles 14-17, clima arena) y `caldera` (Caldera de Entei: sin salvajes, sol). Las dos se abren con `chapter4_done`. La Aldea de Ceniza tiene una salida nueva al sur (`aldea-sur`, dos casillas en el hueco del muro) que lleva a la Ruta; la Ruta sale al sur hacia la caldera y la caldera vuelve a la Ruta.
- **Casilla nueva:** `dune` (`d`), arena con encuentros salvajes. El suelo de los mapas con lava se pinta oscuro y chamuscado.
- **Campamento:** Fumarola (Magcargo, curandera, `met_fumarola`) en el claro de la Ruta. Es destino de viaje rápido.
- **Prueba de las plataformas:** dos interruptores de placa (`caldera_a`, `caldera_b`) en las orillas. Cada uno tiende un puente de roca de 2x2 sobre una de las dos franjas de lava. Resolver el segundo marca `caldera_plataformas` y deja llegar al altar.
- **Cofres:** `ceniza_cofre` (Ruta: 2 Superpociones y 3 materiales de tierra) y `caldera_cofre` (isla central: 2 Curas Totales y 4 materiales de fuego).
- **Banderas:** `met_fumarola` y `caldera_plataformas` (requisito `chapter4_done`).
- **Guion:** `src/story/chapter5.ts` (Fumarola, la llegada, la prueba de las plataformas, Forja, Entei y la Brasa).

## 5h. Capítulo 5 en el código (2/2): Forja, Entei y la segunda Brasa

- **Personajes:** Forja (Magmar, `forja`) espera en la orilla norte, a la izquierda de donde cae el puente; Entei (`entei`) aparece en el altar al tender el segundo puente (`caldera_plataformas`). El trigger `caldera-llegada` (orilla sur) presenta la caldera y deja a Forja explicar las placas.
- **Banderas:** `met_forja` (requisito `chapter4_done`) → `entei_trial_done` (plataformas + Forja) → `entei_duel_done` → `ember_entei` → `chapter5_done`.
- **Duelos:** `forja` (Magmar 17, Graveler 18, sin huida ni reclutamiento) y el jefe `entei` (nivel 22; Fuego sagrado, Velocidad extrema, Roca afilada y Triturar; habilidad Presión; Baya Aranja; sol permanente).
- **Cierre:** Entei entrega la Brasa y apunta al norte, más allá del Mirador, hacia Articuno. `chapter5_done` abrirá la ruta del capítulo 6.
- **Prueba de alcance:** `zones.test.ts` ahora comprueba la alcanzabilidad con las pruebas del mundo resueltas (puentes tendidos, verjas abiertas), para validar que todo se puede alcanzar andando una vez resueltas.
## 5i. Capítulo 6 en el código (1/2): la Senda de Escarcha y la Cumbre de Escarcha

- **Zonas:** `escarcha` (Senda de Escarcha: nieve, pinos y roca con salvajes de hielo y voladores, niveles 17-20, clima granizo) y `cumbre_escarcha` (sin salvajes, nieve). Las dos se abren con `chapter5_done`. El Paso de los Vigías tiene una salida nueva al norte (`vigias-norte`, tres casillas en el muro norte del Mirador); la Senda sale al norte hacia la cumbre y al sur hacia el Paso.
- **Campamento:** Nívea (Lapras, curandera, `met_nivea`) y Garra (tienda, `met_garra_escarcha`) en el claro de la Senda. Nívea es destino de viaje rápido.
- **Prueba del hielo:** la cumbre es un campo de hielo resbaladizo (el Pokémon desliza con inercia) con rocas que frenan y una isla de piedra en el centro con la rueda (`cumbre_rueda`). Girarla marca `cumbre_hielo` y abre la doble verja del altar.
- **Cofres:** `escarcha_cofre` (Senda: 3 Superpociones y 3 materiales de hielo) y `cumbre_cofre` (orilla sur de la cumbre: 2 Curas Totales y 4 materiales de hielo).
- **Banderas:** `met_nivea`, `met_garra_escarcha` y `cumbre_hielo` (requisito `chapter5_done`).
- **Guion:** `src/story/chapter6.ts` (Nívea, Garra, la llegada, la rueda del hielo, Gélida, Articuno y la Brasa).
- **Mapa del mundo:** la Senda y la cumbre salen en el atlas al norte del Paso de los Vigías.

## 5j. Capítulo 6 en el código (2/2): Gélida, Articuno y la tercera Brasa

- **Personajes:** Gélida (Glalie, `gelida`) espera en la orilla norte, a la izquierda de la verja; Articuno (`articuno`) aparece en el altar al girar la rueda (`cumbre_hielo`). El trigger `cumbre-llegada` (orilla sur) presenta la cumbre y deja a Gélida explicar el hielo.
- **Banderas:** `met_gelida` (requisito `chapter5_done`) → `articuno_trial_done` (rueda + Gélida) → `articuno_duel_done` → `ember_articuno` → `chapter6_done`.
- **Duelos:** `gelida` (Sneasel 19, Glalie 20, sin huida ni reclutamiento) y el jefe `articuno` (nivel 26; Rayo hielo, Ventisca, Tajo aéreo y Respiro; habilidad Presión; Restos; nieve permanente).
- **Cierre:** Articuno entrega la Brasa y apunta al oeste del Prado, hacia Suicune. `chapter6_done` abrirá la ruta del capítulo 7.

## 5k. Capítulo 7 en el código (1/2): la Orilla de la Aurora y el Santuario de la Aurora

- **Zonas:** `orilla` (Orilla de la Aurora: hierba, estanques y arboledas con salvajes de agua y hielo, niveles 20-23, clima lluvia) y `santuario_aurora` (suelo de losa de piedra, sin salvajes ni clima). Las dos se abren con `chapter6_done`. El Prado Albor tiene una salida nueva al oeste (`prado-oeste`, tres casillas de la columna 0 junto al camino); cerrada con una frase del protagonista hasta la Brasa de Articuno. La Orilla sale al este hacia el Prado y al norte hacia el santuario.
- **Campamento:** Marea (Vaporeon, curandera, `met_marea`) junto al camino de la Orilla; es destino de viaje rápido. Garra no aparece en este capítulo.
- **Prueba de las aguas:** el lago separa la plaza del altar. Tres ruedas (`aurora_rueda1`, `aurora_rueda2`, `aurora_rueda3`, sin orden) en grupo `compuertas`; al girar las tres, la calzada `aurora_calzada` (cuatro casillas de ancho) convierte el agua en piedra y se marca `aurora_compuertas`. Verificado: antes de resolver el Pokémon no cruza, después sí.
- **Cofres:** `orilla_cofre` (Orilla: 3 Superpociones y 3 materiales de agua) y `aurora_cofre` (orilla sur del lago: 2 Curas Totales y 4 materiales de agua).
- **Banderas:** `met_marea` y `aurora_compuertas` (requisito `chapter6_done`).
- **Guion:** `src/story/chapter7.ts` (por ahora Marea, el aviso del oeste y la escena de las compuertas; el Vigía, el duelo y Suicune llegan con el guion).
- **Mapa del mundo:** la Orilla y el santuario salen en el atlas al oeste del Prado Albor.

## 5l. Capítulo 7 en el código (2/2): Cala, Suicune y la cuarta Brasa

- **Personajes:** Cala (Kingdra, `cala`) espera en la orilla norte, a la izquierda de la calzada; Suicune (`suicune`) aparece en el altar al bajar el lago (`aurora_compuertas`). El trigger `aurora-llegada` (plaza sur) presenta el santuario y deja a Cala explicar las compuertas.
- **Banderas:** `met_cala` (requisito `chapter6_done`) → `suicune_trial_done` (compuertas + Cala) → `suicune_duel_done` → `ember_suicune` → `chapter7_done`.
- **Duelos:** `cala` (Poliwhirl 22, Seadra 23, sin huida ni reclutamiento) y el jefe `suicune` (nivel 30; Surf, Rayo hielo, Escaldar y Danza lluvia; habilidad Presión; Restos; sin clima previo: Danza lluvia lo cambia a lluvia 5 rondas).
- **Cierre:** Suicune entrega la Brasa y avisa del trueno que rueda al este del Paso de los Vigías, hacia Zapdos. `chapter7_done` abrirá la ruta del capítulo 8.
- **Duelos y derrota:** como en todos, solo ganar marca banderas y da la Brasa; al perder, Cala y Suicune animan a volver y se puede reintentar.

## 5m. Capítulo 8 en el código (1/2): la Senda del Trueno y la Cumbre de la Tormenta

- **Zonas:** `trueno` (Senda del Trueno: hierba, estanques y arboledas con salvajes eléctricos y voladores, niveles 23-26, clima lluvia) y `cumbre_tormenta` (suelo de losa de piedra, sin salvajes, lluvia). Las dos se abren con `chapter7_done`. El Paso de los Vigías tiene una salida nueva al este (`vigias-este`, tres casillas de la columna 28); cerrada con una frase del protagonista hasta la Brasa de Suicune. La Senda sale al oeste hacia el Paso y al norte hacia la cumbre.
- **Campamento:** Faro (Ampharos, curandero, `met_faro`) y Garra (tienda, `met_garra_trueno`) junto al camino de la Senda. Faro es destino de viaje rápido.
- **Prueba de los pararrayos:** cuatro pararrayos (`tormenta_rayo1`…`4`) en las cuatro esquinas de la meseta, **ordenados en zigzag de abajo arriba** (suroeste, sureste, noroeste, noreste). Un orden incorrecto los reinicia. Al conectar el cuarto se abre la doble verja del altar y se marca `tormenta_pararrayos`. Verificado: antes de resolver el Pokémon no cruza la verja, después sí.
- **Cofres:** `trueno_cofre` (Senda: 3 Superpociones y 3 materiales eléctricos) y `tormenta_cofre` (meseta: 2 Curas Totales y 4 materiales eléctricos).
- **Banderas:** `met_faro`, `met_garra_trueno` y `tormenta_pararrayos` (requisito `chapter7_done`).
- **Guion:** `src/story/chapter8.ts` (por ahora Faro, Garra, el aviso del este y la escena de los pararrayos; el Vigía, el duelo y Zapdos llegan con el guion).
- **Mapa del mundo:** el lienzo del atlas se ensanchó de 100 a 116 para dar sitio a la Senda y la cumbre, al este del Paso.

## 5n. Capítulo 8 en el código (2/2): Centella, Zapdos y la quinta Brasa

- **Personajes:** Centella (Manectric, `centella`) espera en la orilla norte, a la izquierda de la verja; Zapdos (`zapdos`) aparece en el altar al conectar los pararrayos (`tormenta_pararrayos`). El trigger `tormenta-llegada` (meseta sur) presenta la cumbre y deja a Centella explicar el zigzag.
- **Banderas:** `met_centella` (requisito `chapter7_done`) → `zapdos_trial_done` (pararrayos + Centella) → `zapdos_duel_done` → `ember_zapdos` → `chapter8_done`.
- **Duelos:** `centella` (Raichu 26, Manectric 27, sin huida ni reclutamiento) y el jefe `zapdos` (nivel 34; Trueno, Rayo, Pico taladro y Respiro; habilidad Presión; Baya Aranja; lluvia permanente, con la que Trueno no falla).
- **Cierre:** Zapdos entrega la Brasa y revela que era él quien llamaba al trueno: cien años gritando el nombre de Raikou. Pide decirle que el Cielo lo oye. `chapter8_done` abrirá la ruta del capítulo 9 (al este del Prado Albor).
- **Duelos y derrota:** como en todos, solo ganar marca banderas y da la Brasa; al perder, Centella y Zapdos animan a volver y se puede reintentar.

## 5o. Capítulo 9 en el código (1/2): la Llanura de la Tormenta y el Santuario del Rayo

- **Zonas:** `llanura` (Llanura de la Tormenta: dunas y hierba seca con salvajes eléctricos y normales, niveles 26-29, clima arena; la casilla de duna da encuentros) y `santuario_rayo` (suelo de losa de piedra y rastro de ceniza, sin salvajes, lluvia). Las dos se abren con `chapter8_done`. El Prado Albor tiene una salida nueva al este (`prado-este`, tres casillas de la columna 27); cerrada con una frase del protagonista hasta la Brasa de Zapdos. La Llanura sale al oeste hacia el Prado y al sur hacia el santuario.
- **Campamento:** Pelusa (Pachirisu, curandera, `met_pelusa`) en el claro de la Llanura. Es destino de viaje rápido. Garra no aparece en este capítulo.
- **Prueba de los postes:** tres postes (`rayo_poste1`…`3`), **ordenados siguiendo la huella quemada del rayo** sobre la plaza: suroeste, este, noroeste. Un orden incorrecto los reinicia. Al encender el tercero se abre la doble verja del altar y se marca `rayo_postes`. Verificado: antes de resolver el Pokémon no cruza la verja, después sí.
- **Cofres:** `llanura_cofre` (Llanura: 3 Superpociones y 3 materiales normales) y `rayo_cofre` (plaza: 1 Revivir y 4 materiales eléctricos).
- **Banderas:** `met_pelusa` y `rayo_postes` (requisito `chapter8_done`).
- **Guion:** `src/story/chapter9.ts` (por ahora Pelusa, el aviso del este y la escena de los postes; el Vigía, el duelo y Raikou llegan con el guion).
- **Mapa del mundo:** `llanura` y `santuario_rayo` ocupan el hueco al norte del Paso, entre el Prado y la Senda del Trueno.

## 5p. Capítulo 9 en el código (2/2): Vislumbre, Raikou y la sexta Brasa

- **Personajes:** Vislumbre (Luxray, el Vigía) en la plaza, junto al altar, y Raikou en el altar (visible desde que se abre la verja, `rayo_postes`). Al pisar la plaza por primera vez salta la escena de llegada (`rayo-llegada`, filas 16-18).
- **Duelo con Vislumbre:** Electabuzz nivel 29 y Jolteon nivel 30, sin huida ni reclutamiento. Solo ganar marca `raikou_trial_done`; al perder se puede reintentar (texto de reintento propio).
- **Combate de Guardián:** Raikou nivel 38 (Rayo, Triturar, Bola sombra y Paranormal; habilidad Presión; Restos; jefe), bajo lluvia permanente. Solo ganar marca `raikou_duel_done`, da la **Brasa de la Tormenta** (`ember_raikou`) y marca `chapter9_done`, que abre el capítulo 10.
- **Banderas:** `met_vislumbre` (requisito `chapter8_done`) → `raikou_trial_done` (`rayo_postes` + `met_vislumbre`) → `raikou_duel_done` → `ember_raikou` → `chapter9_done`. El servidor no permite saltarse ningún paso.
- **Guion:** `src/story/chapter9.ts`. El cierre anuncia El Silencio al sur de la Aldea de Ceniza y deja las seis Brasas encendidas.

## 5q. Capítulo 10 en el código (1/2): las Ruinas de la Torre Ceniza

- **Zona:** `ruinas`, sin clima. Se abre con `chapter9_done` (que ya exige las seis Brasas en cadena). Se entra por un nuevo borde este de la Ruta de la Ceniza (`ceniza-este`, tres casillas de la columna 29, ahora camino); cerrado con una frase del protagonista hasta la sexta Brasa. Las Ruinas salen al oeste, de vuelta a la Ruta.
- **Mapa:** un patio de escombros y columnas rotas (casilla nueva `r`, suelo en ruinas, **con encuentros**) con un camino que lleva a un muro de columnas con un hueco, y tras él una sala de losa de piedra (sin encuentros) donde se hará oír El Silencio. Hay una casilla de suelo nueva en el motor, con el mismo comportamiento que la hierba, la nieve y la duna.
- **Salvajes:** fantasma y siniestro de nivel 30 a 34 (ajustables desde el panel de administrador). El servidor tiene 11 especies candidatas (Gastly, Murkrow, Misdreavus, Sneasel, Houndour, Poochyena, Sableye, Carvanha, Shuppet, Duskull y Absol).
- **Cofre:** `ruinas_cofre` en el patio (2 Revivir, 2 Curas Totales y 4 materiales fantasma).
- **Mapa del mundo:** `ruinas` ocupa el hueco al este de la Ruta de la Ceniza.
- **Guion:** `src/story/chapter10.ts` (el aviso del camino cerrado, la escena de llegada, la revelación de El Silencio, su manifestación y el cierre del Acto II).
- **Personaje y combate:** El Silencio (Spiritomb) está en la sala interior, visible desde que se llega al patio (`ruinas_arrived`). Combate de jefe de nivel 42 (Bola sombra, Pulso umbrío, Infortunio y Fuego fatuo; habilidad Presión; Restos), sin clima. Solo ganar marca `silencio_duel_done` y `act2_done`.
- **Banderas:** `ruinas_arrived` (requisito `chapter9_done`) → `silencio_duel_done` → `act2_done`.

## 5r. Capítulo 11 en el código (1/n): el Camino de la Grieta y La Grieta del Día Partido

- **Entrada:** la sala interior de las Ruinas gana una salida este (`ruinas-este`, columna 31, filas 11 a 13). Cerrada hasta `act2_done` con una frase del protagonista (`GRIETA_BLOCKED`): un muro de ceniza densa tapa el paso.
- **`camino_grieta` (Camino de la Grieta):** se abre con `act2_done`, sin clima. Suelo en ruinas (`r`, con encuentros), roca y algún árbol; un sendero de oeste a este, un claro de piedra al noroeste con **Calma** (una Blissey, curandera, campamento destino de viaje rápido, bandera `met_calma`) y un nicho al noreste con un cofre. Salvajes de roca, tierra y acero de nivel 36 a 40 (30 especies candidatas; los niveles se ajustan en el panel). Sale al oeste hacia las Ruinas y al este hacia La Grieta.
- **`grieta` (La Grieta del Día Partido):** se abre con `act2_done`, sin salvajes ni clima. Tres zonas: el **risco de las Aves** al norte (losa, estandartes y torres), el **risco de las Bestias** al sur (losa y braseros) y el **cráter** en el centro (ceniza con charcos de lava que bloquean), unidos por dos escaleras de cuatro casillas en el muro de roca. Un cofre en el risco sur. Su única salida lleva al oeste, de vuelta al Camino. **Personajes (v0.73.0):** Lumen en el cráter; las Aves en el risco norte (Moltres, Articuno y Zapdos en fila, con Cierzo, Boreal y Nimbo detrás) y las Bestias en el sur (Entei, Suicune y Raikou con Aska, Ardan y Brasa), cada pareja de elemento en su columna. Dos escenas: `grieta-llegada` al entrar (marca `grieta_arrived`) y `grieta-eleccion` al pisar el cráter (casillas 12 a 23, filas 9 a 18, así que cualquier camino hacia las escaleras pasa por ella), que solo salta si ya se llegó y no hay elección hecha.
- **Cofres:** `camino_grieta_cofre` (2 Revivir, 3 Superpociones y 4 materiales de roca) y `grieta_cofre` (3 Revivir, 3 Curas Totales y 4 materiales de acero).
- **Mapa del mundo:** `camino_grieta` en (86, 57), al este de las Ruinas, y `grieta` en (86, 70), bajo él.
- **Servidor:** zonas, banderas (`met_calma` con `act2_done`), ajustes de niveles, lista de salvajes y cofres en `20261222020000_chapter11_zones.sql`. Bloque 29 de `supabase/tests/server-rules.sql`: nada se abre sin `act2_done`, cada cofre solo en su zona y una vez, y 40 encuentros del Camino solo dieron roca, tierra o acero.

## 5s. Capítulo 12 en el código (1/n): los Ecos Perdidos

- **Cofres de Eco:** seis cofres (`eco_<guardián>_cofre`), uno por santuario de los capítulos 4 a 9, en la esquina del altar (tras la verja): `santuario_alba` (6, 3), `caldera` (4, 4), `cumbre_escarcha` (6, 4), `santuario_aurora` (17, 4), `cumbre_tormenta` (6, 4) y `santuario_rayo` (19, 4). Un `ChestDef` con `flag: 'eco_x'`.
- **Servidor:** `chests.sets_flag`: al abrirse, `open_chest` marca la bandera primero (exige `act2_done`; si no se puede, el cofre queda cerrado). Contenido de cada uno: 1 Revivir y 6 materiales del elemento. Migración `20261224010000_eco_chests.sql`; bloque 32 de `supabase/tests/server-rules.sql`.
- **Cliente:** `useChest` refleja la bandera en la partida abierta, lee el eco (`ECO_SCRIPTS` en `src/story/chapter12.ts`) y luego muestra lo encontrado.

## 5t. Surtido de Garra por tienda

- **Qué cambia:** antes todas las tiendas vendían lo mismo; ahora cada una vende solo lo suyo y el servidor lo comprueba con la zona de la partida (`shop_stock`; `shop_buy` rechaza lo que la tienda no tiene). Vender y fabricar valen en cualquier tienda.
- **Surtido:** Prado Albor (poción, antídoto, baya aranja), Paso de los Vigías (+ superpoción y cura total), Risco del Alba (superpoción, cura total, revivir, piedras fuego y sol), Senda de Escarcha (superpoción, cura total, revivir, piedras hielo, agua, lunar y alba) y Senda del Trueno (la más surtida: también Restos, piedras trueno, hoja, brillante y noche, y cable de enlace).
- **Cliente:** `SHOP_STOCK` y `stockFor(zona)` en `src/battle/shop.ts`; la pantalla de la tienda lista solo el surtido de la zona. Una prueba comprueba que coincide con la migración, que cada objeto con precio se vende en alguna tienda y que las cinco Garra tienen surtido.
- **Para una tienda nueva:** añadir su zona en `DEFAULT_SHOP_STOCK` (y su nombre en `SHOP_NAMES`) y en una migración con `insert into public.shop_stock`.
- **Editable por un administrador (v0.80.0):** el panel (Ajustes → Tienda de Garra) cambia el surtido y los precios base sin tocar el código; el cliente los carga al entrar y `SHOP_STOCK` / `BUY_PRICES` son lo que está en uso, mientras que `DEFAULT_*` son los de siempre. Ver `docs/admin.md`.

## 5u. Cámara del mundo: giro con el botón derecho

- **Cómo se usa:** en el mundo, arrastrar con el **botón derecho del ratón** hace orbitar la cámara alrededor del jugador (solo en horizontal; la inclinación y la distancia no cambian). Arrastrar a la derecha acerca la escena a la derecha, como si se agarrase el mundo. Un **clic derecho sin arrastrar** (menos de 4 píxeles) la recoloca en su posición de siempre por el camino más corto. Al empezar otra partida la cámara parte recta.
- **Sin menú del navegador:** mientras se está en el mundo o en un combate, el clic derecho no abre el menú contextual del navegador. Sí se abre en los campos de texto (para poder pegar) y en el resto de pantallas de la web (portada, acceso, legales, panel de administrador).
- **Cuándo no gira:** con un diálogo, el menú de equipo, la tienda, el mapa o un viaje en curso; ni con el botón izquierdo o el central. Tampoco empieza un arrastre un clic que no sea sobre el mundo (botones y paneles quedan fuera). En pantallas táctiles se gira con el **joystick derecho** (ver abajo).
- **Joystick táctil de la cámara (v0.84.0):** en pantallas táctiles (`wantsTouchControls`: móviles y tabletas, o `?touch=1`) hay un segundo joystick abajo a la derecha, de borde discontinuo para distinguirlo del de movimiento, y los botones **Hablar** y **Saltar** quedan justo encima de él. Solo cuenta el desplazamiento horizontal: a la derecha gira como arrastrar a la derecha con el ratón y a la izquierda al revés. El giro es analógico: la zona central (28 %) no gira y a partir de ahí crece con el empuje hasta unos 140°/s a tope (`stickTurn`, `STICK_TURN_SPEED`); es independiente de la tasa de refresco. Un **toque corto** (menos de 300 ms, sin sacar el pulgar de la zona central) recoloca la cámara, como el clic derecho sin arrastrar. El radio sale del tamaño real del joystick: en pantallas bajas (menos de 460 px de alto, móvil en horizontal) joysticks y botones se reducen para que no se pisen. Comprobado en el navegador en 390×800, 740×360 y 568×320: sin solapes y dentro de la pantalla.
- **Movimiento relativo a la cámara:** «arriba» es siempre alejarse de la cámara, esté como esté girada, y la diagonal va a la misma velocidad. Para ello `stepActor` recibe la dirección pedida girada (`rotateInput`) y reparte la dirección del personaje en las ocho filas por ángulo (`directionToward`), no por signos.
- **Sprites:** la dirección de un personaje sigue siendo la del mundo (a quién mira, hacia dónde anda); lo que cambia es la fila de la hoja que se dibuja (`viewDirection`): quien camina hacia la cámara se ve de frente y quien se aleja, de espaldas, sea cual sea el giro. Vale también para los personajes del mapa. Los sprites ya se orientaban hacia la cámara con su vector de dirección, así que no necesitaban más cambios. **La sombra** (una elipse más ancha que larga) gira con la cámara igual que el sprite (`facingYaw`, v0.84.1): sin eso parecía rotar con el mundo al orbitar.
- **Cómo funciona:** `src/game/cameraOrbit.ts` guarda el ángulo (objetivo y actual, suavizado), las funciones puras (`rotateInput`, `orbitOffset`, `viewDirection`) y el escuchador del ratón (`attachCameraOrbit`). `Player.tsx` mueve la cámara a un punto de enfoque que alcanza al jugador con suavizado y la coloca a la misma distancia, girada. Pruebas en `src/game/cameraOrbit.test.ts` (35: giro, desplazamiento, filas, estado, movimiento, todos los casos del ratón y el joystick táctil).
- **Sin verificar:** con sprites reales (en la prueba del navegador eran cápsulas) ni con un ratón de verdad; sí con ratón simulado: giro de -68,7° tras arrastrar 200 px, distancia horizontal constante de 7, clic derecho que recoloca y cámara quieta con el menú abierto. El joystick táctil se probó con punteros simulados, no con un dedo en un móvil real.

## 6. Estado final del Acto II y decisiones abiertas

**Revisión de la v0.68.1.** El Acto II está completo: diez capítulos (4 al 10), **18 zonas**, **15 duelos** (7 de ellos de jefe: los seis Guardianes y la manifestación de El Silencio), **13 cofres** y **68 banderas**. Comprobado en la base de datos:

- las 68 banderas son alcanzables en cadena, ninguna exige una bandera inexistente y toda zona exige una bandera alcanzable;
- cada cofre y cada lista de salvajes pertenecen a una zona que existe, y toda lista tiene sus niveles ajustables en el panel;
- las zonas del Acto I (`meadow`, `sendero`, `aldea`) usan la lista general de salvajes a propósito (una zona sin fila en `wild_zone_pools` la usa);
- los avisos de seguridad de Supabase son los esperados: las tablas de reglas solo se leen desde funciones del servidor, las funciones del juego son el único camino de escritura y validan al jugador, y la protección de contraseñas filtradas es de pago y se ignora.

**Decisiones abiertas y mejoras para después**

- **Ritmo de niveles:** los saltos de nivel (de 11 a 14 y de 18 a 42 en seis capítulos) suponen un jugador que sube por el camino. Solo se afinan jugando de verdad; todos los niveles de rutas y jefes se ajustan desde el panel de administrador y la tabla `duels`.
- **Distancia:** el mapa del mundo con viaje rápido a los campamentos con curandera ya existe (§5e) y cada capítulo añadió el suyo.
- **Jefes:** los movimientos de los Guardianes y de El Silencio están fijados en el servidor y se pueden cambiar sin tocar el cliente.
- **Texto de reintento:** tras perder un duelo, el rival recuerda el reintento solo durante la sesión; al recargar la página vuelve a presentarse una vez.
- **Garra:** cada tienda tiene su propio surtido (§5t).
- **Climas:** solo algunas zonas tienen clima base; las demás (y las del Acto I) siguen despejadas.
- **Brasas del Eco:** solo cuentan para la historia y los accesos, sin bonus de combate. Los Guardianes no se reclutan durante la historia; tras el final sí, con su Prueba de Confianza (ver `docs/act3.md`).
- **Pendiente de ver con sprites y retratos reales:** todos los recorridos del Acto II se probaron con sprites falsos.
- **Acto III:** hecho (capítulos 11 y 12 y el postjuego); su estado final está en `docs/act3.md` §7.

## 7. Estado final del Acto III

**Revisión de la v0.79.1.** Con el Acto III el juego tiene **20 zonas**, **25 duelos**, **21 cofres** y **102 banderas**. Comprobado en la base de datos: los cuatro finales (imponer, mediar, escuchar y el oculto) son alcanzables cada uno por su camino (97 banderas en cada recorrido, ninguna falta: `game_complete`, `lumen_evolved`, `trust_moltres` y `recruited_raikou` incluidas); ninguna zona, cofre ni duelo nombra una bandera, zona o especie inexistente; y los avisos de seguridad de Supabase son los de siempre (más `recruit_guardian`, que es una función de jugador a propósito).
