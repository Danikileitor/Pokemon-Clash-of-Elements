# Gráficos del mundo

El mundo (mapas, cofres e interruptores) tiene dos dibujos intercambiables:

| Dibujo | Qué es | Archivos |
| --- | --- | --- |
| **Clásico** | Figuras simples (cajas, cilindros, esferas y conos). Es el aspecto original y se conserva tal cual como respaldo. | `src/engine/WorldMapClassic.tsx`, `src/engine/WorldObjectsClassic.tsx` |
| **Mejorado** | Modelos 3D (`.glb`) con luz, sombras y efectos (en construcción, véase el plan de «Mapas 3D» en el `changelog.md`). | `ENHANCED_RENDERER` en `src/engine/renderers.ts`, `src/engine/WorldMapEnhanced.tsx` |

## Cómo se elige

- `src/game/graphics.ts` guarda el ajuste **Calidad gráfica** en este navegador (`localStorage`, clave `coe.graphics`): `classic`, `enhanced` o `auto`. **Por defecto es `auto`** (mejorado si el dispositivo lo aguanta, clásico si algo falla). `?graphics=classic|enhanced|auto` en la dirección fuerza un valor solo para esa visita y no se guarda.
- `resolveRenderer(calidad, ¿existe el mejorado?, ¿ha fallado?)` decide el dibujo: el clásico siempre se puede; el mejorado solo si existe, se ha pedido y no ha fallado en esta sesión.
- **Caída automática:** `RenderBoundary` envuelve el dibujo mejorado; si algo lanza un error al dibujarse, avisa a los ajustes (`reportEnhancedFailure`) y se pinta el clásico sin romper el mundo. La carga de modelos usa la misma función (si un `.glb` no se descarga o no se decodifica, el mundo pasa al clásico y el cargador deja de esperar). El fallo no se guarda: la siguiente sesión vuelve a intentarlo, y elegir otra calidad lo borra.
- `WorldMap` y `WorldObjects` (los que usa `GameScene`) son solo selectores. La lista de cofres e interruptores que se pueden usar (`activeObjects`, la leen las colisiones y la interacción) vive en `WorldObjects`, no depende de cómo se dibuje.

## Modelos 3D

Los modelos del dibujo mejorado son archivos `.glb` en `public/models/generated/`, listados en `src/engine/models/catalog.ts`
(nombre, categoría y presupuesto de triángulos, peso, huella y altura). Los genera código (`tools/models/`) y cualquiera se
puede sustituir por un modelo de Blender con el mismo nombre. Las convenciones, el paso a paso de la exportación y el
comando de comprobación (`npm run models:check`) están en [`tools/models/README.md`](../tools/models/README.md).

## Cómo se dibuja el decorado (dibujo mejorado)

1. `placeAll(map)` (`src/engine/models/placements.ts`) reúne tres funciones **puras y deterministas**. `placeScenery` dice qué pieza va en cada casilla: `tree` → `tree-round-a`, `tree-pine-a` o `tree-dead-a` (árbol muerto, donde hay ruinas) según el mapa (dos árboles grandes en las casillas del borde), `rock` → la roca de su bioma (`rockStyle`: `rock-c` volcánica donde hay lava, `rock-e` de pizarra oscura donde hay ruinas, `rock-d` gris azulada con nieve donde hay nieve o hielo, `rock-b` de arenisca donde hay dunas y `rock-a` gris con musgo en el resto), `lava` → `lava-a` (una losa brillante por casilla, con costras y brasas), `ice` → `ice-a` (losa de hielo pálido con grietas y escarcha, giro múltiplo de 90°), `flower` → `flowers-a`, `tower` → `tower-a`, `banner` → `banner-a`, `ember` → `brazier-a`, con un giro, tamaño y desvío estables por casilla. `placeBuildings` convierte cada rectángulo de casillas `wall` de **4×3** en una casa (`house-b`, de piedra, en mapas con suelo de piedra; `house-a`, de madera y yeso, en el resto) con la puerta al sur; los rectángulos de otro tamaño se dejan al dibujo clásico (`skipAt`). `placeDecor` añade matas de hierba (`tuft-a`) y alguna flor suelta sobre la hierba, hierba seca (`drygrass-a`) en las dunas y guijarros (`pebbles-a`) en la ceniza, juncos (`reeds-a`) en la hierba que toca el agua, nenúfares (`lilypad-a`) sobre el agua profunda (no en mapas helados), montículos de nieve (`snowmound-a`) y cristales de hielo (`icecrystal-a`) en nieve y hielo, escombros (`rubble-a`) y alguna columna rota (`column-a`) en las casillas de ruina, y en los cuatro mapas de rayo (`ELECTRIC_MAPS`) cristales de tormenta luminosos (`stormcrystal-a`) y una losa chamuscada con grietas brillantes (`scorch-a`) en cada casilla de ceniza (la huella del rayo del Santuario): solo adorno, sin colisión. No cambia la jugabilidad: las colisiones siguen saliendo de `collides`. `MODELLED_TILES` lista las casillas que ya tienen modelo; las demás las sigue dibujando `WorldMapClassic` (recibe `skip` para no pintar dos veces lo que ya tiene modelo).
2. `src/engine/models/loader.ts` descarga los `.glb` una sola vez (`fetchPieceBytes`), los decodifica con PlayCanvas (`loadPiece`, en caché por aplicación) y avisa con `markModelsReady()` cuando el mundo ya los tiene colocados.
3. `WorldMapEnhanced` crea una entidad `scenery` en el origen y, por cada pieza y material, una `MeshInstance` con `setInstancing`: **una sola llamada de dibujo por pieza y material para todo el mapa**, con una matriz por instancia (escala, giro en Y y posición ya en coordenadas de mundo).
4. **Terreno** (`src/engine/models/terrain.ts`, `GroundTerrain` en `WorldMapEnhanced`): una sola malla con color por vértice que sustituye al suelo plano y a las losetas de camino, ceniza, nieve, duna, ruina y piedra (`TERRAIN_TILES`). Hay un vértice por esquina, borde y centro de casilla; cada uno promedia el color de las casillas que lo tocan (transiciones suaves entre suelos) y lleva un moteado leve. Los colores son los de `COLORS` del dibujo clásico. El suelo natural (hierba, nieve, duna, ceniza) tiene un **relieve decorativo de ±0,045 casillas** que se aplana a 0 donde algún vecino es camino, piedra, edificio, agua o lava; el jugador sigue andando a y = 0 y las colisiones no cambian. Los vértices que tocan agua se hunden en una **cubeta** de 0,12 casillas con barro oscuro en la orilla, y `buildWater` añade una segunda malla con un cuadrado por casilla de agua a y = -0,04 cuyo color va de turquesa claro (poca profundidad, con espuma junto a la orilla) a azul oscuro (profundo), calculado por distancia a la orilla (`waterDepths`). Se construye al instante, sin esperar a ningún archivo. `WorldMapClassic` recibe `ground={false}` para no pintar su suelo plano.
5. `WorldLoader` espera a los modelos (con tope de tiempo) antes de quitar «Cargando», para que el decorado no aparezca de golpe al rato.

Medido en el navegador de pruebas (llamadas de dibujo, clásico → con modelos → con modelos y terreno): prado 219 → 102 → 64, escarcha 571 → 401 → 7, Grieta 583 → 519 → 73. Con las piezas de las zonas de casa (v0.92.0): prado 46, Aldea 16, Paso de los Vigías 12. Con las de fuego (v0.93.0): Risco del Alba 12, Ruta de la Ceniza 6, Caldera 24. Seguirá bajando a medida que más tipos de casilla pasen a modelos.

## Ambiente por zona (cielo, luz, niebla y sombras)

- **Dato puro:** `src/world/look.ts` define, para cada uno de los siete biomas (casa, fuego, hielo, agua, tormenta, ruinas y Grieta), el color del cielo, la luz ambiente, el sol (color, intensidad, inclinación y giro), la niebla lineal y si hay sombras. `ZONE_BIOME` es un `Record` completo de las 20 zonas: si se añade una zona, no compila hasta que tenga bioma.
- **Solo con el dibujo mejorado:** `lookFor(zona, dibujo)` devuelve `CLASSIC_LOOK` con el clásico (exactamente el aspecto de siempre, sin niebla ni sombras), así que cambiar de calidad o caer al clásico deja el juego como estaba.
- **Cómo se aplica:** `Atmosphere` (en `GameScene`) pone la luz ambiente, el color de fondo de la cámara, la niebla (`FOG_LINEAR`) y el sol (entidad `Sun`: color, intensidad, ángulos y sombras). React puede volver a aplicar las propiedades de la cámara y la luz al montarlas, así que el ambiente se reaplica durante los primeros 45 fotogramas.
- **Niebla:** empieza a 14–24 casillas (la zona de juego queda libre) y su color es casi el del cielo, para que el borde del mapa se funda con el fondo.
- **Sombras:** el sol proyecta sombras hasta 36 unidades; el mapa de sombras es de 2048 en ordenador y 1024 en móvil o tableta. Proyectan los modelos del decorado y las recibe el terreno; el agua y el terreno no proyectan.

## Objetos del mundo (cofres, interruptores y verjas)

- **Verjas:** son casillas `gate` y las coloca el mapa como una pieza más (`gate-a`, barrotes de hierro entre dos pilares de piedra). Al resolver su grupo, `effectiveMap` cambia la casilla y el decorado se recoloca sin ella.
- **Cofres:** `WorldObjectsEnhanced` pone el cuerpo (`chest-a`) y, aparte, la tapa (`chestlid-a`), cuyo origen es la bisagra. Al abrirse, la tapa gira de 0° a −112° alrededor de x con un suavizado exponencial (`stepLid`, igual a 30 que a 60 fps, menos de un segundo). Al entrar en la zona los cofres ya abiertos aparecen abiertos, sin animación.
- **Interruptores:** cada estilo (brasero, pararrayos, placa y rueda) tiene dos modelos, `sw-<estilo>-off` y `sw-<estilo>-on`; se muestra el que toca según el estado de la prueba (`usePuzzle`). El encendido lleva partes luminosas (`glow`).
- **Cuántos son:** pocos por zona, así que van como entidades sueltas y no por instancias. Los modelos los comparte la caché del cargador: al salir de la zona solo se destruyen las entidades.
- **Respaldo:** si algo falla, `RenderBoundary` vuelve a `WorldObjectsClassic`. La lista de lo que se puede usar (colisiones e interacción) la mantiene `WorldObjects` y no depende del dibujo, así que no cambia.

## Cofres e interruptores: el nodo de cada instancia

Cada pieza de `WorldObjectsEnhanced` es una entidad con un componente `render`. El nodo de sus `MeshInstance` tiene que ser **la propia entidad**: con un `GraphNode` suelto (como el de los terrenos y las piezas por instancias, que llevan la posición dentro de los vértices o de la matriz) el modelo se dibuja siempre en el origen del mundo. Eso pasó entre la v0.96.0 y la v0.103.0 (cofres e interruptores en el centro del mapa); se vio al comprobar el brillo de los Ecos con la cámara pegada al cofre (`node=true` y el centro del AABB en la casilla del cofre).

## Efectos de pantalla (HD-2D)

Solo con el dibujo mejorado (el clásico se queda sin efectos). `src/world/fx.ts` define los niveles y `src/engine/PostFx.tsx` los aplica a la cámara con `CameraFrame` de PlayCanvas.

| Nivel | Qué activa |
|---|---|
| `off` | nada |
| `low` | viñeta y corrección de color (más saturación y contraste) |
| `medium` | + brillo (bloom) suave en las partes luminosas: lava, llamas, cristales |
| `high` | + desenfoque de profundidad estilo maqueta: nítido a la distancia del jugador (`FOCUS_DISTANCE`), borroso lejos y muy cerca |

- **Nivel de partida:** ordenador `high`; móvil o tableta `medium` (nunca con desenfoque).
- **Automático:** con la calidad en `Automático`, `FpsGovernor` mide ventanas de 90 fotogramas (tras 120 de calentamiento, ignorando cortes de más de 0,25 s) y baja un nivel si la media queda por debajo de 42 fps en dos ventanas seguidas. Solo baja: no vuelve a subir en la misma sesión, para no oscilar. Con `Mejorado` el nivel queda fijo.
- **Si falla:** si la tarjeta gráfica no puede crear los efectos, se apagan (`off`) sin tocar el resto del dibujo mejorado.
- **Estado:** `src/game/fx.ts` guarda el nivel activo; el menú de gráficos (#200) lo mostrará.
- **Coste:** el desenfoque y el brillo añaden pasadas de pantalla completa; la medición de rendimiento está prevista en la #200.

## Animación ambiental (partículas y agua)

Solo con el dibujo mejorado. La lógica pura está en `src/world/ambient.ts` y `src/engine/AmbientFx.tsx` la dibuja: cada tipo de partícula es una sola llamada de dibujo (esferas diminutas por instancias, con el búfer actualizado cada fotograma, hasta 4 llamadas por mapa).

| Tipo | De dónde sale | Reserva |
|---|---|---|
| Humo | chimenea de cada casa (`house-a` y `house-b`), 2,4 bocanadas por segundo | 140 |
| Brasas | braseros (3,2 por segundo) y casillas de lava (0,45) | 90 |
| Nieve | solo en los biomas de hielo (`escarcha` y `cumbre_escarcha`), cae sobre la cámara en una caja de 26 casillas | 170 |
| Destellos | casillas de agua (0,22 por segundo cada una) | 36 |

- **Agua:** además de los destellos, su emisión late despacio (`waterShimmer`).
- **Presupuesto:** solo emiten las cosas a menos de 24 casillas de la cámara. La densidad depende del nivel de efectos (`DENSITY`: alto 1, medio 0,75, bajo 0,5, apagado 0,25), así que si bajan los fotogramas salen menos partículas.
- **Fotogramas largos:** un salto de más de 0,1 s (pestaña dormida) se recorta, para que no haya una ráfaga al volver.
- **Movimiento reducido:** con `prefers-reduced-motion` no hay partículas ni latido del agua.
- **Sin sprites ni transparencias caras:** el humo y los destellos usan mezcla simple; las brasas, mezcla aditiva con emisión alta, para que el brillo (bloom) las realce.

## Que lo alto no tape al jugador

Solo con el dibujo mejorado. Con la cámara girada, un árbol, una casa o una torre puede quedar entre la cámara y el jugador. Como las piezas se dibujan por instancias (sin transparencia por instancia), lo que estorba se **aplasta hacia el suelo** mientras estorba y recupera la altura al apartarse la cámara. Lógica pura en `src/world/occlusion.ts`; la aplica `InstancedScenery` (`WorldMapEnhanced.tsx`).

- **Qué puede estorbar (`isOccluder`):** piezas de categoría árbol, edificio o prop con `maxHeight` de 1,3 casillas o más (árboles, casas, torres, estandartes). Matas, rocas bajas, braseros y columnas no.
- **Cuándo estorba (`occlusionTarget`):** está sobre la línea cámara-jugador vista desde arriba, entre los dos (a más de 0,5 casillas del jugador) y la línea de visión al torso del jugador (`TARGET_HEIGHT`, 1,2) pasa por debajo de su copa. Un árbol pegado a la cámara no tapa al jugador porque la línea pasa por encima.
- **Cuánto:** el borde es suave (`smoothstep`): cuanto más centrado en la línea, más se aplasta, hasta `MIN_FACTOR` (16 % de su altura). La huella no cambia, solo la altura.
- **Transición:** exponencial (`FACTOR_SPEED` 9, independiente de los fotogramas) y con un salto máximo de 0,1 s.
- **Presupuesto:** solo se evalúan las piezas a menos de 13 casillas del jugador (más las que aún no han recuperado la altura). Sus búferes de instancias son dinámicos y se vuelven a subir solo si algún factor cambia; el resto de piezas del mapa sigue con búferes estáticos.
- **Sombras:** lo aplastado proyecta una sombra más corta, que es lo esperable.

## Marco de suelo (borde del mapa)

Más allá del borde del mapa no había nada que dibujar, así que con la cámara baja asomaba una banda del color del cielo (en el prado, en el borde inferior). `buildSkirt` añade un anillo de cuatro rectángulos que rodea el terreno, `SKIRT_MARGIN` = 48 casillas hacia fuera, a `SKIRT_Y` = -0,06 (por debajo del relieve máximo, para no tapar el suelo). Cada lado toma el color medio del suelo de las casillas de su borde, y comparte el material del terreno, sin sombras. Es una sola entidad (`terrain-skirt`) y solo existe con el dibujo mejorado.

## Piedra en mapas oscuros

En los mapas de suelo casi negro (Ruinas, Caldera, Camino de la Grieta y La Grieta, `baseGround` = `scorch`) la piedra clara (`#a3a6b3`) se mezclaba con el suelo a lo largo de una casilla y, con el desenfoque, quedaba como un parche gris pálido y borroso (la plaza del campamento del Camino de la Grieta). `tileGroundColor` usa en esos mapas la piedra apagada `stoneDark` (`#5e5b6b`) para piedra, torres, estandartes y verjas. Sigue siendo más clara que las ruinas y la lava, así que se lee como piedra. En el resto de mapas no cambia, y el dibujo clásico queda como estaba.

## El ambiente no se deshace al cambiar de pantalla

`Atmosphere` pone el cielo, el sol y las sombras de la zona sobre la cámara y el sol que crea React. Cuando `Screens` volvía a dibujar la escena por un cambio de la interfaz (empezar un diálogo, abrir el menú de equipo, la tienda o el mapa), React reaplicaba los valores por defecto de `Camera` y `Light`: el sol perdía las sombras y el cielo volvía a su color de arranque, y el mundo se veía plano. Se arregló de tres maneras:

- `GameScene` es un componente memorizado (`memo`) y no recibe propiedades, así que esos cambios ya no lo vuelven a dibujar entero.
- La cámara y el sol son elementos fijos (`CAMERA_ELEMENT` y `SUN_ELEMENT`) fuera del componente: React no los revisa de nuevo cuando cambia otra cosa de la escena.
- `Atmosphere` sigue vigilando después de los primeros 45 fotogramas: cada 15 fotogramas compara las sombras, la intensidad del sol y el color del cielo (`atmosphereDrifted`, en `look.ts`) y, si se desvían, vuelve a aplicar el ambiente. Es una comprobación de tres valores, sin coste apreciable.

## Menú de gráficos

Botón ⚙️ a la izquierda del selector de idioma (`src/ui/GraphicsButton.tsx`, visible en la portada y en el mundo). Se cierra con Escape o pulsando fuera. Los cambios se aplican al momento y se guardan en el dispositivo.

- **Calidad del mundo:** Clásico, Mejorado o Automático (`coe.graphics`).
- **Opciones del dibujo mejorado** (`coe.graphics.options`, JSON), con todo encendido por defecto y deshabilitadas con el dibujo clásico:
  - **Efectos de pantalla:** viñeta, color, brillo y desenfoque (ver «Efectos de pantalla»).
  - **Partículas y animaciones:** humo, brasas, nieve, destellos y el latido del agua.
  - **Sombras:** las sombras del sol.
- **Estado:** si el dibujo mejorado falló, el panel lo avisa; con los efectos encendidos muestra el nivel que está usando ahora (`off`, bajo, medio o alto, que `Automático` puede bajar solo).
- **Prueba en navegador:** apagar los tres interruptores quita las sombras y las partículas y deja los efectos en `off` (en el prado, de 25 a 13 llamadas de dibujo); volver a encenderlos lo recupera; pasar a Clásico deja el aspecto de siempre.

## Presupuesto y medidas

Medido en el navegador con sprites de prueba (renderizado por software, así que **no hay fotogramas por segundo comparables**: las cifras fiables son las llamadas de dibujo, las primitivas y las entidades). Primitivas incluye el pase de sombras.

| Zona | Dibujos clásico | Dibujos mejorado | Primitivas clásico | Primitivas mejorado | Entidades clásico | Entidades mejorado |
|---|---:|---:|---:|---:|---:|---:|
| Prado Albor | 219 | 25 | 43.038 | 162.706 | 338 | 14 |
| Sendero | 258 | 17 | 50.058 | 213.236 | 453 | 11 |
| Aldea de Ceniza | 466 | 36 | 14.610 | 130.030 | 628 | 16 |
| Camino | 482 | 13 | 33.778 | 52.322 | 849 | 11 |
| Paso de los Vigías | 628 | 24 | 52.788 | 63.574 | 882 | 14 |
| Risco del Alba | 287 | 21 | 70.066 | 204.418 | 536 | 15 |
| Santuario del Alba | 531 | 33 | 58.794 | 48.134 | 679 | 24 |
| Ruta de la Ceniza | 604 | 17 | 117.070 | 98.958 | 926 | 14 |
| Caldera | 479 | 40 | 39.938 | 50.242 | 601 | 20 |
| Senda de Escarcha | 571 | 20 | 58.362 | 63.598 | 900 | 15 |
| Cumbre de Escarcha | 549 | 32 | 64.090 | 80.846 | 717 | 18 |
| Orilla | 239 | 25 | 15.022 | 160.090 | 360 | 15 |
| Santuario de la Aurora | 489 | 33 | 51.442 | 48.086 | 660 | 23 |
| Senda del Trueno | 210 | 33 | 15.686 | 157.522 | 332 | 16 |
| Cumbre de la Tormenta | 553 | 41 | 62.714 | 50.584 | 723 | 25 |
| Llanura de la Tormenta | 229 | 27 | 33.846 | 123.282 | 394 | 14 |
| Santuario del Rayo | 567 | 45 | 61.342 | 59.742 | 775 | 23 |
| Ruinas | 661 | 18 | 96.406 | 47.922 | 1018 | 14 |
| Camino de la Grieta | 574 | 19 | 99.314 | 42.598 | 850 | 14 |
| La Grieta | 583 | 57 | 47.994 | 73.734 | 1109 | 26 |

- **Llamadas de dibujo:** el mejorado usa entre 13 y 57 por zona frente a 210–661 del clásico. Es la mejora que más importa en móvil.
- **Primitivas:** el mejorado sube en las zonas con mucho bosque (el máximo medido fue de 213,236 por fotograma con sombras, frente a 117,070 del clásico). Es el coste de los modelos; si en un móvil real va justo, el interruptor de sombras (que dobla las primitivas) es lo primero que se apaga.
- **Entidades:** de 332–1109 a 11–26: lo que antes era una entidad por casilla ahora son instancias.

Límites que vigila `src/engine/models/budget.test.ts` en los 20 mapas: hasta 400 000 triángulos de modelos (cota superior sacada del catálogo), 10 000 de terreno, 1 000 de agua, 700 piezas colocadas y 40 tipos de pieza distintos (una llamada de dibujo por tipo y material, nunca una por colocación); y por pieza, 1 500 triángulos y 120 KB.

## Coherencia entre lo que se ve y lo que bloquea

`src/engine/models/visibility.ts` dice quién dibuja cada casilla del dibujo mejorado (`drawerOf`: agua, casa, modelo, terreno o el dibujo clásico) y `visibility.test.ts` comprueba, en los 20 mapas:

- Toda casilla que bloquea el paso (según las colisiones reales, `blockedAt`) la dibuja agua, una casa, un modelo o el dibujo clásico, nunca solo suelo.
- Toda casilla con modelo tiene su modelo colocado encima.
- Las piezas sólidas (árboles, rocas, casas, torres, estandartes, braseros, lava y verjas) solo están sobre casillas que bloquean, y las casas cubren 4×3 casillas bloqueadas.
- Los adornos (matas, flores, guijarros, escombros…) no se plantan sobre obstáculos sólidos, y todo lo colocado cae dentro del mapa.
- Quitar una casilla de las modeladas rompe la prueba (comprobado).

## Peso de la descarga

PlayCanvas pesa unos 3 MB y solo hace falta en el mundo 3D. `GameScene` ya se cargaba bajo demanda, pero `WorldLoader` (que se muestra antes) importaba el motor de forma estática y lo arrastraba al paquete principal. Ahora usa `import('@/engine/models/loader')` y decide el dibujo con `resolveRenderer` desde el almacén de gráficos. Resultado medido con `npm run build`: paquete principal **921 KB (284 KB comprimido)**, antes 3.056 KB (805 KB); escena 3D 2.394 KB, perezosa. `src/ui/bundleSplit.test.ts` falla si algo fuera de `src/engine` importa PlayCanvas o si el cargador vuelve a importar el motor de forma estática.

El cliente de Supabase también va en el paquete principal. `createClient` de `supabase-js` trae siempre tiempo real, almacenamiento y funciones de borde, que el juego no usa, así que `src/lib/liteClient.ts` monta solo `auth` (`@supabase/auth-js`) y las consultas `from`/`rpc` (`@supabase/postgrest-js`) con el mismo cableado: mismas cabeceras, misma clave de sesión en el navegador (`sb-<proyecto>-auth-token`, así nadie pierde la sesión) y los mismos valores por defecto. Ahorra 102 KB (28 KB comprimidos): paquete principal **819 KB (255 KB)**. `supabase-js` sigue en las dependencias solo para los scripts de `scripts/`; `liteClient.test.ts` lo usa para comprobar que ambos clientes hacen las mismas peticiones. Si algún día hicieran falta tiempo real o almacenamiento, basta con volver a `createClient` en `src/lib/supabase.ts`.

## Reglas del respaldo

El dibujo clásico no debe depender de los ajustes gráficos, de los modelos ni de `RenderBoundary` (lo comprueba `src/engine/classicBackup.test.ts`). Así, si lo nuevo falla o se quita, el mundo se ve igual que siempre.
