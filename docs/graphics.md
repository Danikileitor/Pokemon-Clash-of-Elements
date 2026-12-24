# Gráficos del mundo

El mundo (mapas, cofres e interruptores) tiene dos dibujos intercambiables:

| Dibujo | Qué es | Archivos |
| --- | --- | --- |
| **Clásico** | Figuras simples (cajas, cilindros, esferas y conos). Es el aspecto original y se conserva tal cual como respaldo. | `src/engine/WorldMapClassic.tsx`, `src/engine/WorldObjectsClassic.tsx` |
| **Mejorado** | Modelos 3D (`.glb`) con luz, sombras y efectos (en construcción, véase el plan de «Mapas 3D» en el `changelog.md`). | `ENHANCED_RENDERER` en `src/engine/renderers.ts` (vacío por ahora) |

## Cómo se elige

- `src/game/graphics.ts` guarda el ajuste **Calidad gráfica** en este navegador (`localStorage`, clave `coe.graphics`): `classic`, `enhanced` o `auto` (por defecto).
- `resolveRenderer(calidad, ¿existe el mejorado?, ¿ha fallado?)` decide el dibujo: el clásico siempre se puede; el mejorado solo si existe, se ha pedido y no ha fallado en esta sesión.
- **Caída automática:** `RenderBoundary` envuelve el dibujo mejorado; si algo lanza un error al dibujarse, avisa a los ajustes (`reportEnhancedFailure`) y se pinta el clásico sin romper el mundo. La carga de modelos usará la misma función. El fallo no se guarda: la siguiente sesión vuelve a intentarlo, y elegir otra calidad lo borra.
- `WorldMap` y `WorldObjects` (los que usa `GameScene`) son solo selectores. La lista de cofres e interruptores que se pueden usar (`activeObjects`, la leen las colisiones y la interacción) vive en `WorldObjects`, no depende de cómo se dibuje.

## Reglas del respaldo

El dibujo clásico no debe depender de los ajustes gráficos, de los modelos ni de `RenderBoundary` (lo comprueba `src/engine/classicBackup.test.ts`). Así, si lo nuevo falla o se quita, el mundo se ve igual que siempre.
