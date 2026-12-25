# Gráficos del mundo

El mundo (mapas, cofres e interruptores) tiene dos dibujos intercambiables:

| Dibujo | Qué es | Archivos |
| --- | --- | --- |
| **Clásico** | Figuras simples (cajas, cilindros, esferas y conos). Es el aspecto original y se conserva tal cual como respaldo. | `src/engine/WorldMapClassic.tsx`, `src/engine/WorldObjectsClassic.tsx` |
| **Mejorado** | Modelos 3D (`.glb`) con luz, sombras y efectos (en construcción, véase el plan de «Mapas 3D» en el `changelog.md`). | `ENHANCED_RENDERER` en `src/engine/renderers.ts`, `src/engine/WorldMapEnhanced.tsx` |

## Cómo se elige

- `src/game/graphics.ts` guarda el ajuste **Calidad gráfica** en este navegador (`localStorage`, clave `coe.graphics`): `classic`, `enhanced` o `auto`. **Por defecto es `classic` hasta terminar la revisión final de los mapas 3D** (tarea #201), que lo cambia a `auto`. Para probar el mejorado antes: `?graphics=enhanced` en la dirección (vale solo para esa visita, no se guarda).
- `resolveRenderer(calidad, ¿existe el mejorado?, ¿ha fallado?)` decide el dibujo: el clásico siempre se puede; el mejorado solo si existe, se ha pedido y no ha fallado en esta sesión.
- **Caída automática:** `RenderBoundary` envuelve el dibujo mejorado; si algo lanza un error al dibujarse, avisa a los ajustes (`reportEnhancedFailure`) y se pinta el clásico sin romper el mundo. La carga de modelos usa la misma función (si un `.glb` no se descarga o no se decodifica, el mundo pasa al clásico y el cargador deja de esperar). El fallo no se guarda: la siguiente sesión vuelve a intentarlo, y elegir otra calidad lo borra.
- `WorldMap` y `WorldObjects` (los que usa `GameScene`) son solo selectores. La lista de cofres e interruptores que se pueden usar (`activeObjects`, la leen las colisiones y la interacción) vive en `WorldObjects`, no depende de cómo se dibuje.

## Modelos 3D

Los modelos del dibujo mejorado son archivos `.glb` en `public/models/generated/`, listados en `src/engine/models/catalog.ts`
(nombre, categoría y presupuesto de triángulos, peso, huella y altura). Los genera código (`tools/models/`) y cualquiera se
puede sustituir por un modelo de Blender con el mismo nombre. Las convenciones, el paso a paso de la exportación y el
comando de comprobación (`npm run models:check`) están en [`tools/models/README.md`](../tools/models/README.md).

## Cómo se dibuja el decorado (dibujo mejorado)

1. `placeScenery(map)` (`src/engine/models/placements.ts`) es una función **pura y determinista**: dice qué pieza va en cada casilla (`tree` → `tree-round-a` o `tree-pine-a` según el mapa, dos árboles grandes en las casillas del borde, `rock` → `rock-a`) con un giro, tamaño y desvío estables por casilla. No cambia la jugabilidad: las colisiones siguen saliendo de `collides`. `MODELLED_TILES` lista las casillas que ya tienen modelo; las demás las sigue dibujando `WorldMapClassic` (recibe `skip` para no pintar dos veces lo que ya tiene modelo).
2. `src/engine/models/loader.ts` descarga los `.glb` una sola vez (`fetchPieceBytes`), los decodifica con PlayCanvas (`loadPiece`, en caché por aplicación) y avisa con `markModelsReady()` cuando el mundo ya los tiene colocados.
3. `WorldMapEnhanced` crea una entidad `scenery` en el origen y, por cada pieza y material, una `MeshInstance` con `setInstancing`: **una sola llamada de dibujo por pieza y material para todo el mapa**, con una matriz por instancia (escala, giro en Y y posición ya en coordenadas de mundo).
4. `WorldLoader` espera a los modelos (con tope de tiempo) antes de quitar «Cargando», para que el decorado no aparezca de golpe al rato.

Medido en el navegador de pruebas (llamadas de dibujo, clásico → mejorado): prado 219 → 102, escarcha 571 → 401, Grieta 583 → 519. Seguirá bajando a medida que más tipos de casilla pasen a modelos.

## Reglas del respaldo

El dibujo clásico no debe depender de los ajustes gráficos, de los modelos ni de `RenderBoundary` (lo comprueba `src/engine/classicBackup.test.ts`). Así, si lo nuevo falla o se quita, el mundo se ve igual que siempre.
