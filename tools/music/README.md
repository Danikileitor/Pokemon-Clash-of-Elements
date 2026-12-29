# Compositor de la música

Genera las pistas de `public/audio/music/generated/` sin samples ni archivos externos: cada una sale de una receta (`tracks.py`) y de una
semilla (su nombre), así que es reproducible.

- `engine.py`: osciladores, envolventes, percusión, armonía (progresiones en cifrado romano) y generación de melodías.
- `render.py`: arreglo (melodía, armonía, bajo, arpegio, acordes, percusión), efectos (eco y reverberación), mezcla y codificación.
- `tracks.py`: las 41 recetas. Cada una fija tonalidad, modo, tempo, instrumentos, percusión y forma.
- `compose.py`: `python3 tools/music/compose.py [pista…]` (sin argumentos, todas). Necesita numpy, scipy y ffmpeg con libvorbis.
- `verify.py`: comprueba duración, volumen, picos, silencios, continua y corte del bucle. No juzga la calidad musical.

Cada pista se renderiza como dos vueltas y se conserva la segunda con las colas de la primera ya dentro, así el bucle no tiene corte.
Para cambiar una pista a mano basta sustituir su `.ogg` por otro con el mismo nombre y ejecutar `npm run audio:levels` para que el juego conozca su volumen. `menu.ogg`, `meadow.ogg` y `battle.ogg` (las de siempre) viven en `public/audio/music/`, fuera de esta carpeta: no las toca el compositor y `meadow` y `battle` solo sirven ya de respaldo.
