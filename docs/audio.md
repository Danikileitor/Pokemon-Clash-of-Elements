# Volumen del audio

La música, los efectos de sonido y los gritos de los Pokémon estaban a niveles muy distintos: los efectos iban de −43 a −13 LUFS
(casi todos entre −20 y −30), la música a unos −15 y los gritos de PokéAPI a −10 de media, con picos que rozaban el máximo. Un
deslizador al 100 % no significaba lo mismo en cada categoría y los efectos apenas se oían. Ahora cada sonido se lleva al mismo
nivel, **−16 LUFS** (`TARGET_LUFS` en `src/game/audioLevels.ts`), y los tres deslizadores (y el general) significan lo mismo.

## Cómo se mide

`src/game/loudness.ts` implementa la medida de sonoridad de la norma ITU-R BS.1770 (EBU R128): filtro «K», energía media por
bloques y puerta que descarta el silencio. Coincide con la de `ffmpeg -af ebur128` (diferencias de 0,05 dB en música). La
música usa los bloques de 0,4 s de la norma; los efectos y gritos, de 0,1 s, para medir solo lo que suena. Una senoide de
997 Hz a fondo de escala mide −3,01 LUFS (hay una prueba).

## Cómo se aplica

| Sonido | Dónde se mide | Cómo se iguala |
| --- | --- | --- |
| **Música** (54 pistas) | Antes, con `npm run audio:levels` (decodifica con ffmpeg). Tabla `MUSIC_LEVELS` en `src/game/audioLevels.data.ts`. | Cada pista se baja con `musicScale` (nunca se sube: los navegadores no dejan pasar de 1 en un elemento de audio). Las pistas de partida están entre −12,4 y −15,4 LUFS. |
| **Efectos** (47 sonidos) | Antes, renderizados sin conexión en un navegador con `tools/audio/measure-sfx.cjs`. Resultado en `tools/audio/sfx-levels.json` y tabla `SFX_LEVELS`. | Cada efecto lleva su ganancia (`sfxScale`), que puede subirlo mucho. Los golpes muy cortos pueden pasar de 0 dBFS hasta `CEILING_DB` = +3 y un limitador a la salida (`audioContext.ts`) los recorta; así su cuerpo llega al nivel común. |
| **Gritos** (1025, de fuera) | Al cargarlos: se descargan, se decodifican con Web Audio y se mide su sonoridad y su pico una vez. | `cryScale` los lleva al nivel común sin pasar de −1 dBFS de pico. Si el servidor de los gritos no deja leerlos (CORS) o falla algo, suena el archivo tal cual, como antes. |

`CHANNEL_BOOST` (`volumeMix.ts`) vale 1 para las tres categorías: la antigua ayuda extra a efectos y gritos ya no hace falta.
Dos efectos se bajan a propósito (`SFX_TRIM_DB`): el *blip* del texto (−12 dB, suena cada pocas letras) y el tictac de la
quemadura (−4 dB).

## Qué hacer cuando cambia algo

- **Se añade o sustituye una pista de música:** `npm run audio:levels` (necesita `ffmpeg`). Una prueba falla si una pista del
  catálogo no tiene su nivel medido.
- **Se toca un efecto en `src/game/sfx.ts` o se añade uno nuevo:** con `npm run dev` en marcha (puerto 5195) y una página
  que exponga el módulo, `node tools/audio/measure-sfx.cjs > tools/audio/sfx-levels.json` (usa Playwright) y luego
  `npm run audio:levels`. Una prueba falla si falta alguna clave. Las claves son `cast:physical`, `cast:<tipo>`,
  `hit:resisted|normal|super[:crit]` y `cue:<aviso>`.
- **Se cambia el nivel común:** basta cambiar `TARGET_LUFS`; las tablas guardan lo medido, no las ganancias.

## Límites

- Igualar la sonoridad medida no iguala del todo lo que se percibe: un sonido de 0,2 s suena algo más flojo que una pista
  continua al mismo nivel, y el ruido (siseos de fuego o viento) se oye distinto que un tono. El nivel común es un buen
  punto de partida; los ajustes finos se hacen con `SFX_TRIM_DB`.
- Los gritos se miden en el navegador del jugador la primera vez que suenan (un grito cuesta unos milisegundos). El combate los
  precarga, así que casi siempre están listos antes de que toque reproducirlos.
