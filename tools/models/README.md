# Modelos 3D del mundo

Los modelos del mundo (árboles, rocas, casas, braseros…) son archivos `.glb` en `public/models/generated/`. Los hace un
generador con código (`tools/models/`), sin derechos de autor, y cualquiera se puede **sustituir por uno hecho en
Blender** con solo cambiar el archivo.

```bash
npm run models:generate              # regenera todas las piezas del catálogo (o: npm run models:generate -- rock-a)
npm run models:check                 # comprueba todas las piezas del catálogo
npm run models:check -- mi-roca.glb  # comprueba un archivo antes de copiarlo
```

## Convenciones (valen para los generados y para los de Blender)

| Regla | Detalle |
| --- | --- |
| **Escala** | 1 unidad = 1 casilla del mapa. Un árbol mide unas 1,5–2 unidades; una roca, 0,5. |
| **Origen** | En el centro de la base, con la base en `y = 0` (la pieza apoya en el suelo). |
| **Ejes** | +Y arriba. La parte delantera mira a +Z (hacia la cámara inicial). |
| **Huella** | Nada se sale de ±huella/2 en x ni en z (1,3 casillas para los adornos), para no invadir las casillas vecinas. |
| **Color** | **Colores de vértice** (`COLOR_0`), sin texturas. Todo el objeto comparte un material, así que se dibuja en una sola llamada. Lo que brilla (lava, brasas) va en un material aparte llamado `glow…` con color emisivo. |
| **Malla** | Una sola malla, solo triángulos, con normales. Sin animaciones, cámaras ni luces (el movimiento ambiental lo pone el juego y la luz es del juego). |
| **Presupuesto** | Triángulos, peso y altura máximos por pieza, en `src/engine/models/catalog.ts` (adornos: 800 triángulos y 100 KB). |

El estilo es un diorama con aire de maqueta: formas facetadas de pocos polígonos, colores cálidos y algo desaturados, sin
detalles finos (los sprites son de píxel y los modelos no deben competir con ellos).

## Sustituir una pieza por un modelo de Blender

1. **Modela** con 1 unidad de Blender = 1 casilla. Coloca el origen en la base (en *Object ▸ Set Origin* o moviendo la
   geometría) y aplica las transformaciones (*Ctrl+A ▸ All Transforms*). En Blender el frente es −Y (vista frontal, tecla 1):
   al exportar con «+Y Up» queda mirando a +Z.
2. **Pinta los colores** como atributo de color de la malla (*Vertex Paint*, o *Mesh ▸ Color Attributes*). En el material
   (Principled BSDF) conecta ese atributo al *Base Color*.
3. **Une** los objetos en una sola malla (*Ctrl+J*) y deja como máximo 4 materiales.
4. **Exporta** con *File ▸ Export ▸ glTF 2.0*:
   - Formato **glTF Binary (.glb)**.
   - *Include*: solo *Selected Objects*; sin cámaras ni luces.
   - *Transform*: **+Y Up**.
   - *Mesh*: *Apply Modifiers*, **Normals** marcado, **Vertex Colors / Attributes** marcado (el nombre varía según la versión), sin compresión.
   - *Animation*: desactivada.
5. **Comprueba** el archivo: `npm run models:check -- ruta/mi-pieza.glb`. Si hay problemas, los explica (por ejemplo, «la base debe estar en y = 0»).
6. **Cópialo** a `public/models/generated/` con el **mismo nombre** que la pieza (`tree-round-a.glb`) y marca la pieza como
   propia en `src/engine/models/catalog.ts` con `custom: true`. Así `npm run models:generate` no la sobrescribe y las
   pruebas no la comparan con el generador. Para volver a la generada, quita `custom` y ejecuta `npm run models:generate -- tree-round-a`.

Si el modelo lleva una textura propia, añade `allowTextures: true` a su entrada del catálogo (pesa más, úsalo solo si
merece la pena).

## Piezas nuevas

1. Añade su entrada a `PIECES` en `src/engine/models/catalog.ts` (categoría, presupuesto, huella y altura).
2. Si la hace el generador, escribe su función en `tools/models/pieces.mjs` (usa `Piece`, las formas de `lib/geometry.mjs` y
   la paleta de `lib/color.mjs`) y ejecuta `npm run models:generate`. Si es de Blender, cópiala y pon `custom: true`.
3. Las pruebas (`tools/models/models.test.mjs`) comprueban que cada pieza del catálogo existe y cumple lo anterior, que no
   hay archivos sueltos y que el generador es determinista.

## Cómo funciona el generador

- `lib/geometry.mjs`: formas (caja, cilindro, cono, esfera, tejado) como listas de triángulos con la base en `y = 0`, y las
  operaciones `place` (escalar, girar y trasladar) y `wobble` (deformar sin abrir grietas). Una prueba comprueba que todos
  los triángulos miran hacia fuera: una cara del revés es invisible en el juego.
- `lib/build.mjs`: `Piece` convierte las formas en vértices con color y normal de cara (aspecto facetado, con un poco de luz
  horneada: más claro arriba y más oscuro abajo) y escribe el `.glb`.
- Todo es determinista: la semilla sale del nombre de la pieza, así que regenerar da los mismos bytes.
