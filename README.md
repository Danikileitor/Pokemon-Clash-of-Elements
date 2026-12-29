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
- **Cambiar una pista:** basta sustituir su `.ogg` por otro con el mismo nombre y ejecutar `npm run audio:levels` (mide el volumen de la nueva; véase *Volumen* en `docs/audio.md`). Si un archivo falta o no se puede
  reproducir, suena `battle` (combates y duelos) o `meadow` (el resto), que ya solo sirven de respaldo, y no se vuelve a
  pedir. Una prueba comprueba que cada pista del catálogo tiene su archivo y que no sobra ninguno.
- **Carga:** cada pista se descarga cuando se pide y el navegador conserva solo las cuatro últimas.
- **Compositor:** las 51 pistas de `generated/` salen de `tools/music/` (síntesis con Python, numpy y scipy, y ffmpeg para
  codificar). `python3 tools/music/compose.py [pista…]` las regenera y `python3 tools/music/verify.py` comprueba
  duración, volumen (unos −15 LUFS; el juego los baja luego a −16 con `npm run audio:levels`), picos, silencios y corte del bucle. Cada receta está en `tools/music/tracks.py`.
- **Volumen:** la música, los efectos y los gritos se igualan a −16 LUFS, así que los deslizadores de volumen significan lo mismo en los tres. Cómo se mide y cómo se actualiza está en `docs/audio.md`.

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

El número (`versión.mayor.menor`, desde la 1.0.0) está en `package.json` y se ve arriba a la izquierda del título. El historial completo de cambios está en [`changelog.md`](changelog.md).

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
