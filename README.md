# Pokémon: Clash of Elements

The first game of this saga.

RPG por turnos estilo Final Fantasy clásico ambientado en el universo Pokémon: sprites pixelart 2D sobre un mundo 3D. La historia gira en torno al choque entre el trío de aves legendarias (Articuno, Moltres y Zapdos) y el trío de segunda generación (Entei, Suicune y Raikou).

Proyecto de fans, gratuito y sin ánimo de lucro. Sprites y retratos de [PMDCollab SpriteCollab](https://sprites.pmdcollab.org/).

## Stack

- Vite + React + TypeScript
- PlayCanvas (`@playcanvas/react`) para el motor 3D
- Supabase como base de datos
- Netlify (hosting + Functions)

## Puesta en marcha (primera vez)

Para montar tu propia copia del juego, crea un proyecto en [Supabase](https://supabase.com) y ejecuta un solo comando:

```bash
npm install
npm run setup
```

El asistente hace, en orden, todo lo que hace falta y **se puede repetir sin problema** (continúa por donde se quedó):

1. Comprueba el entorno (Node.js 22 o superior, dependencias y acceso a PokéAPI).
2. Te pide las claves de Supabase y las guarda en `.env.local` (archivo ignorado por git, con permisos solo para ti).
3. Comprueba que las claves funcionan.
4. Aplica las migraciones del esquema.
5. Carga desde PokéAPI las especies, los movimientos, los nombres en español e inglés, los efectos, las habilidades y las evoluciones (unos minutos).
6. Aplica el resto de migraciones: historia, zonas, duelos, tiendas, cofres y reglas del servidor.
7. Opcionalmente hace administradora a una cuenta, y al final verifica los datos con una tabla de comprobación.

Lo que necesitas de Supabase (panel del proyecto → *Connect* y *Settings → API keys*):

| Variable | Dónde va | Para qué |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | navegador | dirección del proyecto |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | navegador | clave publicable (`sb_publishable_…`) |
| `SUPABASE_SECRET_KEY` | solo tu ordenador | clave secreta (`sb_secret_…`) para cargar los datos; **nunca** al cliente, a Netlify ni al repositorio |
| `SUPABASE_DB_URL` | solo tu ordenador | cadena de conexión *Session pooler* (`postgresql://…`) para aplicar las migraciones |

Opciones útiles (`npm run setup -- --help` las lista todas):

```bash
npm run setup -- --yes                      # sin preguntas, con las variables ya definidas en el entorno o en .env.local
npm run setup -- --dry-run                  # solo comprueba y cuenta lo que haría
npm run setup -- --only seeds               # solo recarga los datos de PokéAPI (grupo: species, moves, names, effects, abilities, evolutions)
npm run setup -- --skip seeds --only schema # combina pasos; siempre se ejecutan en su orden
npm run setup -- --admin MiUsuario          # hace administradora a una cuenta ya registrada en la web
npm run setup -- --force                    # vuelve a cargar datos aunque ya estén
npm run setup -- --baseline                 # marca las migraciones como aplicadas sin ejecutarlas
```

**Por qué las migraciones van en dos tandas.** Los duelos de la historia comprueban que sus especies, movimientos y habilidades existen, así que no se pueden aplicar sobre una base vacía: primero va el esquema (migraciones anteriores a `20261215020000`), después los datos de PokéAPI y por último la historia. El asistente lo hace solo; si prefieres la CLI de Supabase, aplica las migraciones en esas mismas tandas.

**Si tu base de datos ya tenía el juego** (creada antes con la CLI o con el panel) y el asistente dice que el esquema existe pero no hay migraciones registradas, ejecuta una vez `npm run setup -- --baseline`: anota todas como aplicadas sin tocarlas. El registro usa la misma tabla que la CLI de Supabase (`supabase_migrations.schema_migrations`).

**Lo que el asistente no puede hacer por ti**, y te recuerda al terminar: añadir las direcciones de tu web en *Authentication → URL Configuration* de Supabase, activar el proveedor de Google si lo quieres, poner en Netlify las variables `VITE_*` (**sin** la clave secreta), y alojar o apuntar los sprites (véase *Sprites*).

## Desarrollo

```bash
npm install
cp .env.example .env.local   # rellena las claves de Supabase (o usa `npm run setup`, que lo hace por ti)
npm run dev
```

Otros comandos: `npm run setup` (puesta en marcha), `npm run build`, `npm run preview`, `npm run typecheck`, `npm test` (pruebas automáticas) y `npm run test:watch`.

### Pruebas automáticas

[Vitest](https://vitest.dev) prueba la lógica pura del juego, sin navegador ni base de datos: el motor de combate (daño, tipos, estados, estadísticas, orden de turnos, objetos, objetos equipados y combates enteros), la experiencia, el botín, la tienda y el taller, las evoluciones, el orden de movimientos, las expresiones de los retratos, el ejecutor de guiones y los mapas (salidas, apariciones y personajes alcanzables). Cada prueba vive junto a su módulo (`*.test.ts`) y las ayudas compartidas, en `src/test/`. GitHub Actions las ejecuta con cada push junto al `typecheck`.

Al añadir un movimiento, un objeto o una zona nuevos, conviene añadir su prueba en el mismo cambio.

## Cuenta y partidas

Para jugar hay que iniciar sesión (o registrarse): con correo y contraseña, o con Google. En ambos casos
el jugador elige un nombre de usuario único (3-16 caracteres: letras, números y `_`). La partida se guarda
en Supabase asociada a la cuenta y se retoma al volver a entrar.

Configuración necesaria en el panel de Supabase (no se puede versionar en el repositorio):

1. **Authentication → URL Configuration:** *Site URL* con la URL de Netlify, y en *Redirect URLs*
   `http://localhost:5173` y la URL de Netlify.
2. **Authentication → Providers → Google:** activar y pegar el *Client ID* y *Client Secret* de una credencial
   OAuth de Google Cloud (tipo «Aplicación web»). En Google Cloud, añadir como *URI de redireccionamiento
   autorizado* la que muestra Supabase en ese mismo panel
   (`https://<id-del-proyecto>.supabase.co/auth/v1/callback`).
3. **Authentication → Sign In / Providers → Email:** decidir si se exige confirmar el correo
   (por defecto sí; la app lo gestiona en ambos casos).
4. El inicio de sesión anónimo **no** es necesario.

## Textos legales

La Política de privacidad y las Condiciones del servicio son páginas públicas (no requieren sesión) y están
enlazadas desde la portada y desde la pantalla de acceso:

| Página | Español | Inglés |
| --- | --- | --- |
| Política de privacidad | `/privacidad` | `/privacy` |
| Condiciones del servicio | `/condiciones` | `/terms` |

El contenido está en `src/legal/content.ts`. Los datos del responsable se configuran con variables de entorno
(en Netlify: *Site configuration → Environment variables*; en local: `.env.local`):

- `VITE_LEGAL_OWNER_NAME`: nombre o alias de la persona responsable.
- `VITE_LEGAL_CONTACT_EMAIL`: correo para privacidad y borrado de cuentas.

Para la pantalla de consentimiento de Google (Google Auth Platform → Branding) se usan la URL de la
portada como *página principal de la aplicación* y `/privacy` y `/terms` como enlaces de política y condiciones.
Estos textos son una plantilla razonable para un proyecto de fans, no asesoramiento jurídico: revísalos si el
proyecto cambia (publicidad, pagos, analítica, más proveedores, etc.).

## Sprites

Los sprites animados y los retratos salen de [SpriteCollab](https://github.com/PMDCollab/SpriteCollab).
`src/lib/sprites.ts` descarga el `AnimData.xml` de cada especie y la hoja `<Animación>-Anim.png`, y
`src/engine/SpriteBillboard.tsx` los dibuja como un plano 2D que mira a la cámara dentro del mundo 3D
(textura sin suavizado, anclado al suelo con el `*-Shadow.png`).

Por defecto se piden a `raw.githubusercontent.com`. Es cómodo para desarrollar, pero no es un CDN pensado
para un juego en producción: antes de publicar conviene copiar los sprites de las especies que se usen a
nuestro propio almacenamiento y apuntar `VITE_SPRITES_BASE_URL` allí.

## Datos del juego (PokéAPI)

Las especies y los movimientos se cargan en Supabase desde PokéAPI con scripts que se ejecutan en tu ordenador
(necesitan `SUPABASE_SECRET_KEY`, que nunca debe ir al cliente ni al repositorio):

```bash
SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run seed:species   # 1025 especies
SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run seed:moves     # movimientos y qué aprende cada especie por nivel
```

Ambos se pueden repetir sin problema (usan upsert). Primero las especies, después los movimientos. Si montas el juego desde cero, `npm run setup` ejecuta todos los scripts de carga en el orden correcto (véase *Puesta en marcha*).

## Música

Las pistas están en `public/audio/music/` (`menu.ogg`, `meadow.ogg` y `battle.ogg`, las de siempre) y las compuestas
con código en `public/audio/music/generated/` (51 archivos, unos 26 MB). Qué suena en cada sitio lo decide
`src/game/musicCatalog.ts`:

- **Portada, acceso y cuestionario:** `menu.ogg`. **Mundo:** la pista de la zona. Las cinco de casa tienen cada una la
  suya (`world-prado`, `-sendero`, `-aldea`, `-camino`, `-vigias`); el resto, por elemento (`world-fire`, `-ice`,
  `-water`, `-thunder`, `-ruins`), y los seis santuarios una propia (`sanctuary-alba`, `-caldera`, `-escarcha`,
  `-aurora`, `-tormenta`, `-rayo`).
- **Combate normal:** `battle-prado|sendero|aldea|camino|vigias` en las zonas de casa y `battle-fire|ice|water|thunder|ruins`
  según el elemento de la zona. **Duelos de la historia:** cada uno suena con su pista, `duel-<id>.ogg` (el id con
  guiones: 25 duelos, de `duel-lumen` a `duel-trust-raikou`).
- **Cambiar una pista:** basta sustituir su `.ogg` por otro con el mismo nombre. Si un archivo falta o no se puede
  reproducir, suena `battle` (combates y duelos) o `meadow` (el resto), que ya solo sirven de respaldo, y no se vuelve a
  pedir. Una prueba comprueba que cada pista del catálogo tiene su archivo y que no sobra ninguno.
- **Carga:** cada pista se descarga cuando se pide y el navegador conserva solo las cuatro últimas.
- **Compositor:** las 51 pistas de `generated/` salen de `tools/music/` (síntesis con Python, numpy y scipy, y ffmpeg para
  codificar). `python3 tools/music/compose.py [pista…]` las regenera y `python3 tools/music/verify.py` comprueba
  duración, volumen (unos −15 LUFS), picos, silencios y corte del bucle. Cada receta está en `tools/music/tracks.py`.

`src/game/music.ts` hace los fundidos entre pistas. La música
empieza encendida, pero los navegadores no permiten sonido hasta que el jugador interactúa con la página, así
que empieza con el primer clic o tecla. El botón 🔊 de la esquina abre un panel con barra de volumen y botón de silencio; ambas elecciones se recuerdan.

## Idiomas

El juego está en español (castellano) e inglés. El idioma se elige con el selector ES/EN de la esquina superior
derecha y se recuerda en el navegador; la primera vez se usa el del navegador. Los textos están en
`src/i18n/es.ts` y `src/i18n/en.ts` (el compilador exige que tengan las mismas claves); el cuestionario en inglés
está en `src/i18n/quizEn.ts`. Los textos legales tienen sus propias páginas por idioma.

Los nombres oficiales de movimientos y especies (español de España, «es», no latino «es-419», e inglés) se cargan
desde PokéAPI en las columnas `name_es` y `name_en` con:

```bash
SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run seed:names
```

Mientras no se hayan cargado, el juego usa el identificador en inglés con formato. Los nombres de Pokémon y
movimientos se fijan al cargar un combate o el menú de equipo, así que un cambio de idioma los actualiza en el
siguiente combate o al reabrir el menú.

### Efectos de los movimientos

Estados alterados (parálisis, quemadura, veneno, sueño, congelación, confusión, retroceso), cambios de
estadísticas (±6 etapas, incluidas precisión y evasión), drenaje, curación, golpes múltiples y críticos
elevados salen de los datos de PokéAPI. Se cargan en las columnas de efectos de `moves` con:

```bash
SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run seed:effects
```

Sin ese paso los movimientos siguen funcionando, pero sin efectos secundarios.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/engine/` | Escenas y renderizado PlayCanvas |
| `src/battle/` | Lógica de combate por turnos (independiente del render) |
| `src/data/` | Tipos y datos de especies, movimientos y tipos |
| `src/story/` | Historia y diálogos |
| `src/ui/` | Interfaz React (título, cuestionario, menús) |
| `src/game/` | Estado global, entrada de teclado y movimiento |
| `src/world/` | Mapas del mundo (cuadrículas de texto) |
| `src/lib/` | Clientes externos (Supabase, sprites) |
| `src/test/` | Ayudas para las pruebas automáticas |
| `netlify/functions/` | Funciones serverless |
| `supabase/migrations/` | Esquema SQL de la base de datos |

## Hoja de ruta

1. Esqueleto del proyecto (hecho)
2. Esquema de Supabase y carga de las 1025 especies (hecho)
3. Cuestionario del Pokémon inicial: 12 preguntas de 4 opciones (hecho)
4. Cuentas (correo y Google), nombre de usuario y guardado de la partida (hecho; falta configurar Google en Supabase)
5. Sprites animados de PMDCollab como billboards en el mundo 3D (hecho)
5b. Menú de equipo en el mapa (botón «Equipo» o Esc): 4 activos y reserva, estadísticas y experiencia, intercambio de puestos guardado en Supabase (función `swap_party_slots`)
5c. Movimiento por el mapa: WASD/flechas, colisiones, cámara que sigue (y que gira con el botón derecho del ratón) y animación Idle/Walk en 8 direcciones (hecho; faltan controles táctiles)
6. Combate por turnos: el jugador con 4 activos y 4 en reserva, el enemigo con 1 a 8 a la vez (motor `src/battle/engine.ts`, pantalla `src/ui/battle/`). Hecho: encuentros salvajes en la hierba, atacar, cambiar, huir, experiencia y niveles (curva nivel³, se guardan en Supabase) y reclutamiento de rivales derrotados (35 %, hasta 8 en el equipo). historial de combate (botón «Historial»). Combate turno a turno (cada Pokémon actúa cuando le toca según su velocidad; la barra superior muestra el orden), estados alterados, cambios de estadísticas y la vida y el estado alterado se guardan entre combates (Antídoto y Cura Total los quitan desde el menú de equipo; si pierdes todo el equipo se recupera por completo; fuera de combate se cura con objetos desde el menú de equipo) botín por especie (tabla `drop_tables`: materiales de su tipo, consumibles y objetos raros; los legendarios sueltan mucho más) y objetos (Poción, Superpoción, Antídoto, Cura Total, Revivir; mochila en la tabla `save_items`, con un kit inicial la primera vez). Falta: evoluciones
7. Historia, diálogos y reclutamiento de Pokémon

## Motes

El jugador se identifica con su Pokémon inicial: tras el cuestionario le pone un mote (de 1 a 16 caracteres, o se
queda con el nombre de la especie) y desde el menú de equipo (Esc, botón ✎) se puede cambiar el de cualquier
miembro. El mote se ve en el combate, en el menú y en la historia (el protagonista se llama como el inicial).

## Efectos visuales

Cada ataque tiene su animación (`src/ui/battle/effects.ts`): los especiales y de estado lanzan un proyectil del
color de su tipo y todos los golpes terminan en un estallido de partículas (más grande si es supereficaz,
menor si poco eficaz y con destello si es crítico). Cada tipo tiene sus colores y forma de partícula: llamas
que suben, gotas que caen, rayos, hojas, esquirlas de hielo, estrellas, anillos… Los estados, las subidas y
bajadas de estadísticas y la curación tienen su símbolo flotante. Se desactivan con «reducir movimiento» del sistema.

## Efectos de sonido

Los sonidos de combate (`src/game/sfx.ts`) se sintetizan con Web Audio, sin archivos ni licencias: cada tipo
de ataque tiene su timbre (soplido de fuego, burbujas de agua, chispazos eléctricos, crujido de roca…), los golpes
suenan más fuertes si son supereficaces y más flojos si no lo son, con un chasquido extra en los críticos, y hay
sonidos para fallos, estados, subidas y bajadas de estadísticas, curación y objetos. Siguen el volumen y el
silencio del botón de música.

## Retratos con expresión

Cada retrato (combate y menú de equipo) cambia de expresión con el Pokémon: normal con más de la mitad de la
vida, preocupado por debajo del 50 %, dolorido por debajo del 25 % y llorando si está debilitado. Los estados
mandan sobre la vida: dolor (quemadura), tristeza (veneno), cansancio (sueño), aturdimiento (parálisis y
congelación) y mareo (confusión). Si una especie no tiene esa expresión en SpriteCollab se usa otra parecida y,
al final, «Normal».

## Gritos

Los gritos son los de PokéAPI (`cries/pokemon/latest/<nº>.ogg`, repositorio público PokeAPI/cries) y suenan al
empezar el turno de cada Pokémon y, más graves, al debilitarse. Siguen el volumen y el silencio del botón de
música. Se pueden servir desde otra ruta con `VITE_CRIES_BASE_URL`.

## Versiones

El número (`0.mayor.menor`) está en `package.json` y se ve arriba a la izquierda del título.
El `0` inicial indica que el juego sigue en desarrollo; el segundo número sube con cada cambio mayor
(una funcionalidad nueva) y el tercero con cada cambio menor (correcciones y ajustes). Al subir el
segundo, el tercero vuelve a 0.

| Versión | Contenido |
| --- | --- |
| 0.1 | Esqueleto: Vite, React, TypeScript, PlayCanvas, Netlify |
| 0.2 | Esquema de Supabase y carga de especies (0.2.1–0.2.4: permisos y script) |
| 0.3 | Cuestionario del Pokémon inicial |
| 0.4 | Cuentas (correo y Google) y partidas guardadas |
| 0.5 | Sprites animados en el mundo 3D |
| 0.6 | Política de privacidad y condiciones |
| 0.7 | Movimiento por el prado (0.7.1: script de movimientos) |
| 0.8 | Motor de combate por turnos (0.8.1–0.8.2: música, favicon y fondo) |
| 0.9 | Reproductor de música (0.9.1–0.9.2: enemigos 1–8, volumen) |
| 0.10 | Pantalla de combate (0.10.1–0.10.2: arreglo de pantalla en blanco, izquierda/derecha) |
| 0.11 | Experiencia y reclutamiento |
| 0.12 | Menú de equipo |
| 0.13 | Idiomas e historial de combate |
| 0.14 | Estados alterados, estadísticas y barra de orden |
| 0.15 | Combate turno a turno, objetos y mochila |
| 0.16 | Vida guardada entre combates y curación fuera del combate |
| 0.17 | Botín por especie (drop tables) y número de versión |
| 0.18 | Gritos de los Pokémon (inicio de turno y al debilitarse) |
| 0.19 | Retratos con expresión según la vida y el estado alterado |
| 0.20 | Efectos visuales de los ataques |
| 0.21 | Efectos de sonido de los ataques (0.21.1: los estados alterados se guardan entre combates) |
| 0.22 | Motes: se elige tras el cuestionario y se cambia desde el menú de equipo |
| 0.23 | Sistema de diálogos: retratos con expresión, máquina de escribir, elecciones, banderas de historia guardadas |
| 0.24 | Capítulo 1 «El Eco del Prado»: PNJ (E para hablar), Círculo de Piedra y escenas disparadas por casilla |
| 0.25 | Menú de equipo: seleccionar sin cambiar + botón «Cambiar de puesto», barra de vida, habilidad y objeto equipado (Restos, Baya Aranja). Mundo: salto con Espacio y sprite del Pokémon líder. Combate: equipos abajo, botones de colores y mensaje siempre visible. «Cargando» centrado |
| 0.25.1 | Al cambiar el Pokémon líder, el sprite nuevo solo aparece cuando ha cargado entero (sin ver la hoja de frames) |
| 0.26 | Evoluciones: al terminar un combate evolucionan quienes han subido de nivel y lo alcanzan (con elección si hay varias ramas, y botón Parar) |
| 0.26.1 | Teclas como badge (`[[E]]` en los textos, igual que «E · Hablar»), contadores 1/4 en En combate y Reserva, y las habilidades y nombres del menú de equipo se traducen al cambiar de idioma con el menú abierto |
| 0.27 | Liberar Pokémon desde el menú de equipo (no el inicial —ni evolucionado—, ni los unidos por la historia; el objeto equipado vuelve a la mochila) |
| 0.28 | Menú de equipo con páginas (Datos / Movimientos): se ven los movimientos de cada Pokémon y se reordenan; el orden se guarda y sale así en combate |
| 0.29 | Esquirlas (moneda ganada en combate), mercader Garra en el prado con tienda: comprar, vender y taller que fabrica objetos con materiales |
| 0.30 | Evoluciones fieles: por amistad (barra en el menú de equipo), por piedra evolutiva y por Cable Enlace (intercambio), usados desde el menú de equipo; las piedras se compran en la tienda |
| 0.31 | Sistema de zonas: mapas con salidas entre ellos (fundido y cartel con el nombre), zona guardada en la partida, niveles salvajes por zona y segundo mapa, el Sendero de las Brasas, al sur del Prado |
| 0.32 | Lugar de curación: Savia, la curandera del Prado, devuelve los PS y quita los estados a todo el equipo, incluidos los debilitados |
| 0.33 | Controles táctiles: joystick virtual, botones Hablar y Saltar y combate adaptado a móvil (menú en dos columnas y diseño compacto en horizontal); se activan solos en pantallas táctiles, o con `?touch=1` |
| 0.34 | Capítulo 2 «La Aldea de Ceniza»: nueva zona con casillas de ceniza, muros y braseros; Brasa, Lumen, Ardan, la curandera Ámbar y la visión de Entei en el Altar de la Llama; duelo guionizado con Lumen (sin huida ni reclutamiento) |
| 0.34.1 | Pruebas automáticas con Vitest (`npm test`): 96 pruebas del motor de combate, la experiencia, el botín, la tienda, las evoluciones, los guiones y los mapas, y flujo de GitHub Actions |
| 0.34.2 | En pantallas táctiles, los textos que mencionan una tecla (E, Espacio, Esc) nombran el botón equivalente (Hablar, Saltar, Equipo); el texto del mote ya no habla de Esc |
| 0.34.3 | «Cargando» al entrar al mundo: espera a que estén listos los sprites del Pokémon líder y de los personajes de la zona (con un máximo de 8 s), para que nadie aparezca sin sprite al rato |
| 0.35.0 | Reclutar con el equipo y la reserva llenos: si un rival quiere unirse, un popup con los 8 Pokémon permite elegir a quién liberar (el inicial y los de la historia salen oscurecidos y no se pueden elegir). Las evoluciones tras un combate ahora se resuelven antes de las ofertas de reclutamiento |
| 0.35.1 | Base de datos del panel de administrador: tabla `admins` con función `is_admin()`, ajustes del juego (`game_settings`, lectura pública y escritura solo admin) y registro de cambios (`admin_log`, solo lectura y alta). Los admins acceden a las partidas de todos por RLS |
| 0.36.0 | Ruta `/admin` con guardia de acceso: solo la abre una cuenta administradora (lo confirma la base de datos con `is_admin()`); el resto vuelve a la portada sin pista de que existe. El botón «Admin» aparece junto a la versión solo para administradores. Panel con pestañas Ajustes, Partidas y Registro (aún vacías) |
| 0.37.0 | Panel de admin · Ajustes: 18 variables del juego editables (experiencia, probabilidad de reclutar, esquirlas, precios de la tienda, amistad, encuentros salvajes y niveles por zona) con validación, restablecer al valor por defecto y registro de cada cambio; pestaña Registro. Los jugadores reciben los ajustes al entrar al juego |
| 0.38.0 | Panel de admin · Partidas: lista con búsqueda de las partidas de todos los jugadores y detalle editable (jugador, esquirlas, zona, banderas de la historia, equipo con nivel, PS, estado, objeto, amistad y marcas, añadir y quitar Pokémon, mochila y borrado con confirmación). Cada cambio queda en el registro. Función `admin_remove_party_member` solo para administradores |
| 0.38.1 | Revisión de seguridad del panel de admin: pruebas en base de datos (`supabase/tests/admin-security.sql`) y documentación en `docs/admin.md` |
| 0.39.0 | Volumen: el botón de sonido tiene ahora una barra general y tres por categoría (música, efectos de sonido y gritos de los Pokémon). Lo que se oye es general × categoría; al soltar la de efectos o gritos suena una muestra. Se guardan en el navegador y el volumen anterior se conserva como general |
| 0.39.1 | Corrección: un administrador, al jugar, abría la partida de otro jugador (mis políticas de admin le dejaban ver todas las partidas en cualquier consulta). Ahora el acceso de administrador solo vale en peticiones del panel (cabecera `x-admin-panel`), «Jugar» filtra siempre por tu usuario y hay pruebas que impiden que vuelva a pasar |
| 0.40.0 | Reglas de progreso en el servidor (1/2): los combates usan un ticket que emite Supabase. El servidor elige los rivales del encuentro salvaje y del duelo, y al terminar calcula la experiencia, los niveles, la amistad, las esquirlas, el botín y quién pide unirse, con los ajustes del panel de admin; el navegador solo cuenta cómo acabó (resultado, PS, estados y objetos gastados). Reclutar solo es posible contra un combate ganado y, con el equipo lleno, el servidor libera a quien elijas. Los tickets caducan, son de un solo uso y un duelo solo paga una vez |
| 0.40.1 | Reglas de progreso en el servidor (tienda): comprar, vender y fabricar pasan por funciones de Supabase que aplican los precios y recetas de la base de datos (con los ajustes del panel de admin) y cambian dinero y mochila en una sola operación. La pantalla muestra el resultado al instante y lo confirma el servidor; si falla, vuelve a lo anterior |
| 0.40.2 | Reglas de progreso en el servidor (objetos, curandera y evolución): usar pociones, antídotos, cura total y revivir, equipar objetos, la curandera y las evoluciones (por nivel, amistad, piedra o Cable Enlace) pasan por funciones de Supabase que validan cada operación y descuentan de la mochila en la misma transacción. El kit inicial de una partida nueva también lo da el servidor |
| 0.41.0 | Cierre de «Reglas de progreso en el servidor (1/2)»: las pruebas de trampas de combate, tienda y objetos se guardan en el repositorio (`supabase/tests/server-rules.sql`) y las reglas, sus límites y los datos duplicados cliente↔servidor se documentan en `docs/server-rules.md` |
| 0.42.0 | Cierre de «Reglas de progreso en el servidor (2/2)»: el jugador ya no puede escribir directamente en partidas, equipos ni mochilas. Partida nueva, historia, zona, mote, orden de movimientos, intercambio y liberar pasan por funciones del servidor que validan cada cambio (banderas de historia con requisitos, zonas con su condición, máximo 10 partidas, inicial válido). Pruebas de trampas en `supabase/tests/server-rules.sql` y guardas automáticas en el código |
| 0.43.0 | Capítulo 3 (1/4): el Camino de Escarcha, una ruta de nieve y roca entre la Aldea de Ceniza y el Paso de los Vigías. La salida este de la aldea se abre con el final del capítulo 2. Salvajes de hielo y voladores (niveles 8–11, ajustables en el panel) elegidos por el servidor; casilla de nieve nueva con encuentros. El extremo este queda cerrado por la ventisca hasta el siguiente tramo |
| 0.44.0 | Capítulo 3 (2/4): el Paso de los Vigías, pueblo de piedra, torres y estandartes con el Mirador de los Vientos al norte y sin encuentros salvajes. Casillas nuevas: losa de piedra, torre y estandarte. Se llega por el este del Camino de Escarcha. Aún sin personajes |
| 0.45.0 | Capítulo 3 (3/4): vecinos del Paso de los Vigías. Céfira (Altaria), curandera con canto; Garra reaparece con su tienda y su taller (el mismo mostrador de siempre); Nimbo y Cresta con los que hablar. Banderas nuevas `met_cefira` y `met_garra_vigias` |
| 0.46.0 | Capítulo 3 (4/4): el guion del Paso de los Vigías. Llegada con Boreal, el Alto Vigía Cierzo (con elección), la Prueba del Aire (duelo contra Cresta, gane o pierda se abre la escalera), el Mirador de los Vientos donde habla Articuno y cierre «Continuará…». Banderas nuevas `vigias_arrived`, `met_cierzo`, `vigias_trial_done`, `mirador_done` y `chapter3_done`; duelo `cresta` en el servidor |
| 0.46.1 | Cierre del capítulo 3: la biblia de la historia (`docs/story.md`, también en el proyecto de Claude) recoge el capítulo, Cierzo y las banderas nuevas, y `supabase/tests/server-rules.sql` suma el bloque 6 con la cadena de banderas y el duelo de Cresta |
| 0.46.2 | Habilidades (1/5): cada Pokémon lleva una de las habilidades normales de su especie, siempre la misma (se reparte por su identificador; los salvajes la sortean) y el combate la conoce. Antes el menú mostraba siempre la primera, así que algunos Pokémon pueden mostrar ahora la otra |
| 0.47.0 | Habilidades en combate: 61 habilidades con efecto real (daño y defensa, inmunidades y absorciones, Intimidación al entrar, efectos de contacto, inmunidad a estados, bajadas de estadísticas, fin de ronda y cambios). Mensajes en español e inglés, nombre de la habilidad en la tarjeta de combate y marca «En combate» / «Sin efecto aún» en el menú de equipo. Lista completa y simplificaciones en `docs/abilities.md` |
| 0.47.1 | Foco interno también frena la bajada de Ataque de Intimidación (otras bajadas, como Gruñido, le siguen afectando) |
| 0.48.0 | Climas: sol, lluvia, tormenta de arena, granizo y nieve (5 rondas) con insignia, partículas, sonido y mensajes; movimientos y 20 habilidades que dependen de ellos (Sequía, Llovizna, Clorofila, Nubes, Poder solar...) |
| 0.49.0 | Clima del lugar: los combates en una zona con clima (nieve en el Camino de Escarcha) empiezan con él, y al acabarse un clima provocado vuelve el del lugar |
| 0.50.0 | Brasas del Eco: paso `ember()` en los guiones con su carta, y sección «Brasas del Eco» en el menú de equipo (`docs/world.md` con el mapa del Acto II) |
| 0.51.0 | Combates de jefe: rivales con movimientos, habilidad y objeto fijados por el servidor (validados), marca `boss` con sprite grande y placa dorada, presentación propia del duelo y rivales de duelo que ya no se llaman «salvajes» |
| 0.52.0 | Interactuables del mundo para las pruebas de los santuarios: cofres con contenido decidido por el servidor (apertura única, solo en su zona), interruptores ordenados, verjas y tramos que se abren al resolver la prueba, casillas de lava y de hielo resbaladizo, avisos «E · Abrir» y «E · Activar» y sonidos propios |
| 0.53.0 | Mapa del mundo (botón «Mapa» o tecla M) con las zonas descubiertas y viaje rápido a los campamentos con curandera ya conocida; Esc cierra el mapa sin abrir el menú de equipo |
| 0.54.0 | Capítulo 4 (1/2): el Risco del Alba y el Santuario del Alba, con salida oeste desde la Aldea de Ceniza, salvajes de fuego y voladores, curandera Heliana, Garra, dos cofres y la prueba de los cuatro braseros (aún sin guion ni Moltres) |
| 0.87.0 | Script de puesta en marcha `npm run setup`: un asistente (o `--yes` sin preguntas) que comprueba el entorno, guarda las claves en `.env.local`, aplica las migraciones en dos tandas con los seeds de PokéAPI en medio, ejecuta los seis seeds en orden saltándose los ya hechos, hace administradora a una cuenta (`--admin`) y verifica los datos. La prueba de repetición sobre una base vacía (PGlite) encontró que la migración `20261221030000_metrics_hooks.sql` tenía 13 funciones sin `;` final; corregido (tu base de datos ya estaba bien). Pruebas en `scripts/setup.test.mjs` |
| 0.86.0 | Música propia en las cinco zonas de casa (Prado, Sendero, Aldea, Camino y Paso): cada una tiene su música de mundo y de combate, y `meadow.ogg` y `battle.ogg` pasan a ser solo respaldo. Todas las pistas compuestas se mueven a `public/audio/music/generated/` y las rutas, el compositor, las pruebas y la documentación se ajustan |
| 0.85.0 | Música por zona y por combate: pistas por elemento, una propia en cada santuario, variantes de combate normal por elemento y música propia en cada uno de los 25 duelos de la historia. Compuestas con código (`tools/music/`), con pista de respaldo si falta un archivo y carga bajo demanda. Al probarlo se corrigió que un archivo ausente dejaba la música muda |
| 0.84.1 | La sombra de los Pokémon y personajes gira con la cámara: es una elipse más ancha que larga y, al orbitar, parecía rotar con el mundo; ahora siempre se ve con el lado ancho en horizontal. Prueba de `facingYaw` en `cameraOrbit.test.ts` |
| 0.84.0 | Controles táctiles: segundo joystick a la derecha que gira la cámara (analógico, con zona muerta; un toque corto la recoloca) y los botones Hablar y Saltar encima de él; en pantallas bajas todo se reduce para no pisarse. Pruebas del giro analógico en `cameraOrbit.test.ts` |
| 0.83.0 | Cámara del mundo: arrastrar con el botón derecho la hace orbitar alrededor del jugador (un clic derecho sin arrastrar la recoloca) y ya no sale el menú contextual del navegador mientras se juega (sí en los campos de texto y en las pantallas de la web). El movimiento es relativo a la cámara («arriba» es alejarse de ella) y los sprites cambian de fila según cómo se ven desde ella. Pruebas en `cameraOrbit.test.ts` |
| 0.82.0 | Borrar partidas: papelera con confirmación en cada partida de «Cargar partida» (`delete_save` en el servidor, solo las propias, con todo lo suyo; bloque 39 de `server-rules.sql`). Los botones de la portada tienen cada uno su color (verde, azul y dorado) |
| 0.81.0 | Portada con tres botones: Continuar (última partida jugada), Cargar partida (lista de hasta 10) y Nueva partida | `20261228010000_open_save.sql` |
| 0.80.0 | Panel de admin: sección «Tienda de Garra» (surtido y precios) e índice fijo en Ajustes | `20261227020000_shop_admin.sql` |
| 0.79.2 | Surtido de Garra por tienda: cada zona vende lo suyo, comprobado por el servidor | `20261227010000_shop_stock.sql` |\n| 0.79.1 | Acto III (12/12), revisión final: los cuatro finales alcanzables y excluyentes en el servidor (97 banderas en cada recorrido), zonas, cofres y duelos coherentes, avisos de seguridad de Supabase revisados y documentación del estado final y de las decisiones abiertas |
| 0.79.0 | Acto III (11/12), postjuego · reclutar a los Guardianes: Prueba de Confianza de cada uno (duelo de jefe de nivel 50, reintento ilimitado), función `recruit_guardian` (solo tras el final, con la prueba ganada y una vez; nivel 50 y de la historia), popup de liberar con el equipo completo, el Guardián deja de estar en el mapa al unirse; migración, pruebas y bloque 35 de `server-rules.sql` |
| 0.78.0 | Acto III (10/12), capítulo 12 · Eldara respira: Lumen evoluciona según el final (Umbreon, Sylveon, Leafeon o Espeon, sprite y retrato), frase nueva para cada personaje del mundo, bandera `lumen_evolved` (migración y bloque 34 de `server-rules.sql`) y precarga de las formas de Lumen |
| 0.77.0 | Acto III (9/12), capítulo 12 · los finales y los créditos: paso de guion `credits`, cuatro finales (imponer, mediar, escuchar y el oculto «La Séptima Voz») con su disparador en el cráter, créditos con epílogo por final; pruebas de que solo se cumple uno y bloque 33 de `server-rules.sql` |
| 0.76.0 | Acto III (8/12), capítulo 12 · los Ecos Perdidos: seis cofres ocultos en las esquinas de los altares de los santuarios de los capítulos 4 a 9, que recogen lo que cada Guardián no dijo y marcan `eco_<Guardián>` (no se abren antes de acabar el Acto II); con los seis se abre el final oculto. Bloque 32 de `server-rules.sql` |
| 0.75.0 | Acto III (7/12), capítulo 11 completo: la tormenta del Día Partido (Eternatus de nivel 52, jefe único) con las ayudas de los seis Guardianes entre turnos; ganarla marca `choque_tormenta_done` y `chapter11_done`, perder no marca nada. Tras ella, los Guardianes y Lumen dicen una frase nueva. Bloque 31 de `server-rules.sql` |
| 0.74.1 | Pruebas de los duelos dobles del Choque: bloque 30 de `server-rules.sql` (dos jefes por duelo y cadena fuego, hielo, rayo imposible de saltar, comprobado en la base de datos) y `choqueNpcs.test.ts` (cada pareja lanza su duelo, en orden y una sola vez) |
| 0.74.0 | Acto III (6/12), capítulo 11 · los tres duelos dobles del Choque (Moltres y Entei, Articuno y Suicune, Zapdos y Raikou, niveles 40, 43 y 46): dos jefes a la vez, en orden, con espera, derrota, reintento y cierre propios; solo ganar marca la bandera de la pareja |
| 0.73.0 | Acto III (5/12), capítulo 11 · guion (1/3): la llegada a La Grieta con las dos facciones y Lumen, y la elección que fija el final (imponer, mediar o escuchar: el servidor deja marcar solo una, y se marca antes del diálogo); los Seis, las facciones y Lumen hablan según lo elegido; prueba de que cada opción marca exactamente una bandera |
| 0.72.0 | Acto III (4/12), capítulo 11 · geografía: el Camino de la Grieta (salvajes de roca, tierra y acero de nivel 36 a 40, la curandera Calma y un cofre) y La Grieta del Día Partido (sin salvajes: risco de las Aves, risco de las Bestias y cráter central con lava; un cofre). Nueva salida este de las Ruinas, cerrada hasta `act2_done`. Zonas, atlas, ajustes de niveles, lista de salvajes, cofres y bandera `met_calma` en el servidor. Bloque 29 de pruebas de trampa |
| 0.71.0 | Acto III (3/12), ayudas de los Guardianes entre turnos: según la vida del jefe (85 %, 70 %, 55 %, 40 %, 25 % y 10 %) cada Guardián ayuda una vez al final de la ronda (curar al equipo, subir Ataque y Defensa, bajar a la tormenta, curar estados y revivir, rayo con parálisis, y el gran rayo con iniciativa para tu equipo). Ninguna puede debilitar al jefe. Cartel con retrato y color del elemento, sonido propio y textos en español e inglés. 14 pruebas del motor (`guardianAids.test.ts`); un duelo las activa con `aids: true` |
| 0.70.1 | Acto III (2/12), duelos de jefe dobles: dos jefes combaten a la vez (el motor ya lo soportaba) y se dibujan lado a lado con sprite algo más pequeño. Pruebas del motor (`doubleBoss.test.ts`: los dos actúan, no acaba hasta derribar a ambos, derrota con ambos en pie) y bloque 28 de `server-rules.sql` (experiencia, esquirlas y métricas por los dos, cobro único, ticket anterior anulado) |
| 0.70.0 | Acto III (1/12), servidor: `story_flag_defs` gana `excludes` (caminos que se cierran: la elección del capítulo 11 y los finales) y `requires_any` (basta una de varias); `chests.sets_flag` para que un cofre especial (Eco Perdido) marque su bandera al abrirse. 26 banderas nuevas del Acto III (llegada a la Grieta, elección, duelos dobles, tormenta, Ecos, finales, `game_complete` y pruebas de confianza). Prueba de paridad ampliada y bloque 27 de pruebas de trampa en `server-rules.sql` |
| 0.69.0 | Métricas de jugadores (6/6): política de privacidad en español e inglés con las estadísticas de juego (y una prueba que obliga a mantenerlo), pruebas de seguridad del panel para las métricas y documentación (`docs/metrics.md`, `docs/admin.md`). Con esto queda completo el bloque de métricas: 30 métricas por cuenta, tiempo de juego, pestaña «Métricas» con registro global, rankings y ficha de jugador |
| 0.68.6 | Métricas de jugadores (5/6): ranking por métrica (puestos con empates, barras y filtro de 10, 25, 50 o todos) y ficha de cada jugador con su puesto en cada métrica y un enlace a sus partidas. Las pestañas del panel pasan a varias líneas en pantallas estrechas |
| 0.68.5 | Métricas de jugadores (4/6): nueva pestaña «Métricas» en `/admin` con el registro global (totales, jugadores, media y líder de cada métrica), la evolución diaria y una tabla de jugadores con búsqueda, orden por cualquier columna y paginación. Solo lee con la cabecera del panel |
| 0.68.4 | Métricas de jugadores (3/6): tiempo de juego y sesiones. Un reloj del navegador cuenta el tiempo con la pestaña visible y manda un latido cada minuto; el servidor nunca acredita más tiempo real del que ha pasado ni más de 90 s por llamada, y una sesión nueva empieza tras 10 minutos sin latidos |
| 0.68.3 | Métricas de jugadores (2/6): las funciones del servidor registran cada acción (combates, experiencia, rachas, reclutas, objetos, tienda, cofres, curaciones, historia y zonas) en la misma transacción que la acción. Una prueba comprueba que toda métrica del catálogo se registra y que ninguna clave no existe |
| 0.68.2 | Métricas de jugadores (1/6): catálogo de 30 métricas por cuenta (tiempo, combates, equipo, objetos, economía, historia), tablas `player_metrics` y `metric_daily`, funciones internas que ningún cliente puede llamar y lectura solo para el panel de administrador. Rellenado inicial con lo derivable de las partidas. Documentado en `docs/metrics.md` |
| 0.68.1 | Revisión final del Acto II: el texto del capítulo 10 usaba un marcador de nombre que no se sustituía (`{héroe}` en lugar de `{hero}`); ahora una prueba comprueba que todos los textos de la historia solo usan `{hero}`. Comprobada la cadena de las 68 banderas, las 18 zonas, los cofres y las listas de salvajes en la base de datos |
| 0.68.0 | Capítulo 10 (2/2): la revelación de El Silencio en las Ruinas de la Torre Ceniza y su manifestación como combate de jefe (Spiritomb nivel 42, Bola sombra, Pulso umbrío, Infortunio y Fuego fatuo). Solo ganar cierra el Acto II; al perder se puede reintentar. Los seis Guardianes se oyen por fin entre sí |
| 0.67.0 | Capítulo 10 (1/2): las Ruinas de la Torre Ceniza, un patio de escombros y columnas rotas con salvajes fantasma y siniestros (niveles 30 a 34) y una sala de piedra interior. Se entra por el borde este de la Ruta de la Ceniza, cerrado hasta tener las seis Brasas. Casilla nueva de suelo en ruinas con encuentros |
| 0.66.0 | Capítulo 9 (2/2): el Vigía Vislumbre, su duelo (Electabuzz 29 y Jolteon 30), el combate de Guardián contra Raikou (nivel 38; Rayo, Triturar, Bola sombra y Paranormal, bajo lluvia permanente) y la sexta Brasa del Eco, la de la Tormenta. Solo ganar hace avanzar la historia; al perder se puede reintentar. Con las seis Brasas encendidas, el capítulo cierra con El Silencio empezando a callar bajo la Aldea de Ceniza |
| 0.65.0 | Capítulo 9 (1/2): la Llanura de la Tormenta (dunas, salvajes eléctricos y normales de nivel 26 a 29, clima de arena) y el Santuario del Rayo, con la curandera Pelusa y la prueba de los tres postes que se encienden siguiendo la huella del rayo. La salida este del Prado Albor se abre con la Brasa de Zapdos |
| 0.64.0 | Capítulo 8 (2/2): la Vigía Centella, su duelo (Raichu 26 y Manectric 27), el combate de Guardián contra Zapdos (nivel 34; Trueno, Rayo, Pico taladro y Respiro, bajo lluvia permanente) y la quinta Brasa del Eco, la del Trueno. Solo ganar hace avanzar la historia; al perder se puede reintentar. Zapdos revela que era él quien llamaba a Raikou, y el capítulo cierra con la llanura que se enciende al este del Prado Albor |
| 0.63.0 | Capítulo 8 (1/2): la Senda del Trueno, una ruta de lluvia al este del Paso de los Vigías con salvajes eléctricos y voladores (niveles 23-26, ajustables desde el panel), con Faro (curandero y viaje rápido), Garra con su tienda y un cofre; y la Cumbre de la Tormenta, sin salvajes, con la prueba de los cuatro pararrayos que hay que conectar en zigzag para abrir la verja del altar de Zapdos. El este del Paso se abre con la Brasa de Suicune; el mapa del mundo se ensancha para acogerlas |
| 0.62.0 | Capítulo 7 (2/2): la Vigía Cala, su duelo (Poliwhirl 22 y Seadra 23), el combate de Guardián contra Suicune (nivel 30; Surf, Rayo hielo, Escaldar y Danza lluvia) y la cuarta Brasa del Eco, la de la Aurora. Solo ganar hace avanzar la historia; al perder se puede reintentar. Cierra el capítulo con el trueno de Zapdos al este del Paso de los Vigías |
| 0.61.0 | Capítulo 7 (1/2): la Orilla de la Aurora, una ruta de lluvia al oeste del Prado Albor con salvajes de agua y hielo (niveles 20-23, ajustables desde el panel), con Marea (curandera y viaje rápido) y un cofre; y el Santuario de la Aurora, sin salvajes, con la prueba de las tres compuertas que bajan el lago y dejan al descubierto la calzada hacia el altar de Suicune. El oeste del Prado se abre con la Brasa de Articuno |
| 0.60.0 | Perder un duelo ya no hace avanzar la historia: Lumen, Cresta, Ascua, Moltres, Forja, Entei, Gélida y Articuno solo marcan banderas y dan la Brasa al ganar; al perder te animan a volver y se puede reintentar hasta ganar, con un texto corto en lugar de repetir su presentación |
| 0.59.0 | Capítulo 6 (2/2): la Escarcha que Escucha. Llegada a la cumbre con Gélida, prueba de la rueda del hielo, duelo con la Vigía, combate de Guardián contra Articuno (nivel 26) y la tercera Brasa del Eco; abre el capítulo 7 |
| 0.58.0 | Capítulo 6 (1/2): la Senda de Escarcha (nieve, granizo, salvajes de hielo y voladores, curandera Nívea y Garra) y la Cumbre de Escarcha (campo de hielo con la rueda del centro y la verja del altar); salida norte del Paso de los Vigías |
| 0.57.0 | Capítulo 5 (2/2): el Volcán que Camina. Llegada a la Caldera con Forja, prueba de plataformas con su escena, duelo con la guardiana, combate de Guardián contra Entei (nivel 22) y la segunda Brasa del Eco; abre el capítulo 6 |
| 0.56.0 | Capítulo 5 (1/2): la Ruta de la Ceniza (dunas, salvajes de fuego, tierra y roca, curandera Fumarola) y la Caldera de Entei (prueba de plataformas de roca sobre la lava); salida sur de la Aldea; campamento en el mapa del mundo |
| 0.55.0 | Capítulo 4 (2/2): la Llama del Alba. Escena de llegada con Ascua, duelo con la Vigía, combate de Guardián contra Moltres (nivel 18) y la primera Brasa del Eco; abre el capítulo 5 |

## Diálogos e historia

- Los guiones viven en `src/story/` (texto bilingüe `L(es, en)`, `{hero}` = mote del protagonista) y se reproducen con `playScript()`.
- La caja de diálogo avanza con Espacio, Enter, E o clic; las elecciones, con 1–9. La Voz (narrador) sale a pantalla completa.
- El progreso se guarda como banderas en `saves.story_flags`. La biblia de la historia está en `docs/story.md`.

## Panel de administración

Las habilidades de los Pokémon y su efecto en combate están en `docs/abilities.md`.

La página `/admin` (oculta; solo para cuentas administradoras) permite cambiar variables del juego y gestionar las partidas de los jugadores. Cómo se da el permiso, cómo se protege y qué hace cada pestaña está en `docs/admin.md`.

### Personajes y escenas del mundo

- `src/world/npcs.ts` define los personajes (Pokémon quietos, sólidos, con aviso «E · Hablar») y las zonas que lanzan escenas; ambos dependen de las banderas de historia.
- Capítulo 1: prólogo al empezar, Aska y Boreal en el prado, y la visión al pisar el Círculo de Piedra (norte). Guiones en `src/story/chapter1.ts`.

### Habilidades y objetos equipados

- `npm run seed:abilities` carga las habilidades de PokéAPI (nombres y descripciones en es/en) y las de cada especie; se muestra la primera habilidad normal.
- Un objeto equipado por Pokémon (`party_members.held_item`): Restos (1/16 de PS por ronda) y Baya Aranja (cura 1/4 con la mitad de PS o menos y se gasta). Se encuentran como botín y vienen 1 y 2 en el kit inicial de partidas nuevas.

### Evoluciones

- `npm run seed:evolutions` carga `species.evolution_level` desde las cadenas de PokéAPI: nivel real si la evolución es por nivel; si es por piedra, intercambio, amistad u otro método, un nivel fijo (16 desde una cría, 30 en la 2.ª etapa, 40 desde la 3.ª).
- Tras ganar, el que ha subido de nivel y cumple el requisito evoluciona (si hay varias ramas, como Eevee, el jugador elige; «Parar» cancela). Conserva mote, nivel y experiencia; los PS máximos que gana se suman a los actuales.

### Economía

- Moneda: **esquirlas** (`saves.money`, las partidas empiezan con 100). Cada rival derrotado deja 6 por nivel.
- El mercader Garra (Meowth, en el prado) abre la tienda tras hablar: compra objetos, vende (objetos a la mitad; cualquier material a 8) y un taller que cambia materiales por objetos. Precios y recetas, en `src/battle/shop.ts`.
