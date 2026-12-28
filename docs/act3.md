# Acto III · La Armonía: diseño y plan

Este documento fija cómo se construye el Acto III (capítulos 11 y 12) y el postjuego, antes de tocar código. Parte de lo decidido con el jugador:

- **Final:** una sola elección en el clímax del capítulo 11 (imponer, mediar o escuchar) fija el final. Tres finales, más uno oculto.
- **Combate del Choque:** los Seis, por parejas (tres duelos de jefe dobles seguidos) y, **después, un combate extra contra la tormenta del Día Partido** con la ayuda de los seis Guardianes. Solo ganar hace avanzar la historia, como en el resto del juego.
- **Postjuego:** Eldara libre tras el final y los seis Guardianes reclutables con una misión propia (protegidos como «Pokémon de la historia»).

## 1. Geografía

El Acto III ocurre en el lugar donde se rompió el cielo, al este de las Ruinas de la Torre Ceniza.

| Zona | `id` | Se abre con | Conexiones | Salvajes | Notas |
| --- | --- | --- | --- | --- | --- |
| Camino de la Grieta | `camino_grieta` | `act2_done` | Oeste → sala de las Ruinas (nueva salida este); este → La Grieta | roca, tierra y acero, niveles 36 a 40 | Curandera propia. Llanura de piedra rota; el cielo se ve partido en dos franjas. |
| La Grieta del Día Partido | `grieta` | `act2_done` | Oeste → Camino de la Grieta | ninguno | Tres terrazas: el risco de las Aves al norte, el risco de las Bestias al sur y el cráter en el centro, donde chocan. |

- Las Ruinas ganan una salida este (columna 31, filas 10 a 13 de la sala interior), cerrada por la ceniza hasta `act2_done`.
- En el atlas, `camino_grieta` va al este de las Ruinas y `grieta` bajo él.
- La Grieta reúne en un solo mapa a los personajes de las dos facciones: Aska, Ardan y Brasa por las Bestias; Cierzo, Boreal y Nimbo por las Aves; y Lumen en medio.

## 2. Capítulo 11 · «El Choque»

1. **Camino de la Grieta.** Ruta de salvajes de nivel 36 a 40, con curandera y un cofre.
2. **Llegada.** La Voz muestra a los Seis frente a frente, cada pareja de elemento sobre su risco, y a las dos facciones a ambos lados. Las seis Brasas laten al unísono con el Eco.
3. **La elección.** El Eco debe decir qué hará:
   - **Imponer** («los Seis obedecerán una sola Armonía»): usa las Brasas para forzar la paz.
   - **Mediar** («hablaré por los dos lados»): se interpone y pide a cada Guardián que escuche al otro.
   - **Escuchar** («dejaré que hablen»): se aparta, devuelve las Brasas y solo escucha.
   La elección cambia lo que dicen los Seis y las dos facciones antes del combate, y fija el final.
4. **Los tres duelos dobles.** Al final, las viejas heridas pueden más que las palabras y los Guardianes chocan por parejas de elemento. El jugador se planta entre ellos con su equipo de hasta cuatro:
   - **Fuego:** Moltres y Entei, nivel 40.
   - **Hielo y agua:** Articuno y Suicune, nivel 43.
   - **Rayo:** Zapdos y Raikou, nivel 46.
   Cada pareja lleva los movimientos y objetos de sus combates anteriores. **Cómo funciona (v0.70.1):** un duelo con dos rivales los saca a los dos a la vez, sin reserva; el combate solo acaba al derribar a ambos (o al caer todo tu equipo). El servidor reparte experiencia y esquirlas por los dos y cuenta `boss_wins` una sola vez. En pantalla, dos jefes van lado a lado con sprite algo más pequeño. El jugador sigue con hasta cuatro, así que la elección de objetivo ya existía. Entre duelos hay una curandera en la Grieta. Si pierdes, el rival te anima a reintentarlo y no se marca nada.
5. **La tormenta del Día Partido (combate extra).** Cuando los Seis caen agotados, el cielo roto toma forma: una entidad hecha de fuego, hielo y rayo, nacida del primer choque, que se alimenta de que no se oigan. Es el combate más duro del juego, de nivel 52, contra un solo rival. Los seis Guardianes, exhaustos en los riscos, **ayudan al Eco con una acción especial entre turnos** según la vida que le quede a la tormenta. Cada ayuda se dispara una sola vez, al final de la ronda en que la vida del jefe baja de su umbral:

   | Vida de la tormenta | Guardián | Ayuda (propuesta; se ajusta al implementarla) |
   | --- | --- | --- |
   | 85 % | Moltres | La Llama del Alba: cura a todo tu equipo un 25 % de sus PS máximos. |
   | 70 % | Entei | El Volcán que Camina: sube el Ataque y la Defensa de tu equipo una etapa. |
   | 55 % | Articuno | La Escarcha Eterna: baja el Ataque y el Ataque especial de la tormenta una etapa y la ralentiza. |
   | 40 % | Suicune | La Aurora de las Aguas: cura los estados alterados de tu equipo y devuelve a un debilitado con la mitad de PS. |
   | 25 % | Zapdos | El Trueno que Rasga el Cielo: golpea a la tormenta con un rayo (daño fijo) y la paraliza. |
   | 10 % | Raikou | La Tormenta Encarnada: el mayor golpe de ayuda, daño fijo, y todo tu equipo ataca primero la ronda siguiente. |

   Cada ayuda se anuncia con un mensaje, el retrato del Guardián y un efecto visual y de sonido. Si pierdes, el rival te anima a reintentarlo y las ayudas se reinician; no se marca nada.

   **Cómo funciona (v0.71.0):** `src/battle/aidDefs.ts` fija la tabla de arriba y los números (25 % de cura, mitad de PS al revivir, daño fijo del 8 % y del 15 % de los PS máximos de la tormenta). El motor las dispara al final de la ronda (`endRound`), una sola vez cada una y en orden de umbral; si la vida cae de golpe, saltan todas las cruzadas en esa ronda. **Ninguna puede debilitar al tormenta**: el daño se recorta para dejarla en 1 PS como mínimo, así que el último golpe es siempre tuyo. Entei sube a los cuatro activos; Suicune cura estados de todo el equipo y revive al primer debilitado (también de la reserva); Raikou deja `firstNext = 'player'` y tu equipo actúa antes la ronda siguiente. Un duelo las activa con `aids: true` en su `DuelDef` (el servidor no sabe nada de ellas: son reglas de combate del cliente, como el resto del motor). En pantalla salen como un cartel con el retrato del Guardián y el color de su elemento, con un sonido propio.
6. **Cierre.** Vencida la tormenta, los Seis recuperan el aliento y dejan de pelear. Se abre el capítulo 12.

**Cómo funciona la llegada y la elección (v0.73.0):** `src/story/chapter11.ts` tiene `GRIETA_ARRIVAL` y `GRIETA_CHOICE`; los Seis, las facciones y Lumen hablan según la elección con los ayudantes `byChoice` y `chosen`. La bandera de elección es lo primero que marca cada opción. Los Guardianes dicen su frase previa (`MOLTRES_PRE`…) al hablarles; los duelos (#156) se añaden a esos mismos personajes.

**Cómo funcionan los duelos dobles (v0.74.0):** los tres duelos (`choque_fuego`, `choque_hielo`, `choque_rayo`) están en `duels` con dos jefes cada uno (movimientos, habilidad y objeto fijados). Los dos Guardianes de la pareja lanzan el mismo duelo (`pairDuel` en `npcs.ts`, textos en `PAIRS` de `chapter11.ts`), y solo está disponible con la elección hecha, sin haberlo ganado y con la pareja anterior vencida. El servidor exige la misma cadena en las banderas.

**Cómo funciona la tormenta (v0.75.0):** el duelo `choque_tormenta` es un jefe único (Eternatus, nivel 52) con `aids: true`. Aparece como un personaje del cráter (`tormenta-grieta`) al vencer `choque_rayo_done` y se va al vencerla. Ganar marca `choque_tormenta_done` y, tras unas líneas de cierre, `chapter11_done`. Tras la tormenta cada Guardián y Lumen dicen una frase nueva (`afterStorm` en `PAIRS`).

**Cómo funcionan los Ecos Perdidos (v0.76.0):** seis cofres con `flag: 'eco_<Guardián>'` en la esquina del altar de cada santuario (ver `docs/world.md`). `chests.sets_flag` marca la bandera al abrirlos en el servidor y `ECO_SCRIPTS` (`chapter12.ts`) lee el eco en el cliente. Con los seis y `choice_mediate` o `choice_listen` se abre `ending_seventh` (#158).

**Pistas de los Ecos Perdidos (diseño, #202; se implementa en #203).** Hoy nada avisa de que existen, y hay un problema de fondo: el final se dispara al pisar el cráter tras vencer a la tormenta (`grieta-final-*`, región 12–23 × 9–18 de La Grieta), y ahí es donde termina el combate. Quien no haya recogido los Ecos antes de la tormenta pierde el final oculto hasta empezar otra partida. Por eso las pistas van **antes** y se añade un último aviso. Cuatro capas, de más sutil a más claro, sin marcar nunca dónde está cada cofre:

1. **Voces (diálogo, solo con `act2_done` y mientras falte algún eco).**
   - **Lumen**, al llegar a La Grieta, deja una frase nueva: cada Guardián dejó algo sin decir en su santuario, en un rincón que no es el altar, y si el Eco lo oye quizá oiga también al Silencio.
   - **Cada Guardián** añade una frase a su línea previa al duelo del Choque (`MOLTRES_PRE`… `RAIKOU_PRE`) que apunta a su propio santuario («hay algo mío bajo mi altar que no supe decirte»). Seis frases en ES y EN. Si el eco de ese Guardián ya está recogido, la frase cambia a un agradecimiento breve.
2. **Brillo en el cofre.** Un Eco Perdido sin abrir y con `act2_done` lleva sobre él una esfera luminosa del color de su elemento (el de la Brasa de ese Guardián) que late despacio. Es la misma con los dos dibujos del mundo. No cambia colisiones ni interacción, y solo aparece cuando el cofre se puede abrir: antes del Acto II sigue siendo un cofre normal. (Se descartó el destello de partículas: obligaba a recrear todo el sistema de partículas al abrir un cofre.)
3. **Contador «Ecos n/6».** En el menú de equipo, bajo las Brasas del Eco, con el mismo estilo de gemas. No existe hasta recoger el primero (o hasta que Lumen deja su frase en La Grieta); no dice dónde están los que faltan.
4. **Aviso antes del final.** Si la elección es mediar o escuchar y faltan ecos, el final empieza con una pregunta: «Aún hay voces sin oír (n/6). ¿Cerrar el Día Partido ahora?» con dos opciones: *Sí, ahora* (sigue el final de siempre) y *Aún no* (cierra el diálogo y deja libre el cráter; el final se vuelve a ofrecer al pisarlo de nuevo, saliendo y entrando de la región). Con la elección imponer no hay aviso: ese final no admite el oculto. Sin banderas nuevas: no necesita migración ni paridad con el servidor.

**Cómo funciona (v0.103.0).** `src/story/ecos.ts` guarda las seis pistas y los seis agradecimientos (`ecoHint`), la frase de Lumen (`lumenEcoHint`, en `LUMEN_GRIETA`), el aviso (`ecoWarning`) y `ecoCount`. Las líneas previas al duelo (`six` en `chapter11.ts`) añaden su pista al final. El aviso es `warnedEnding` (`chapter12.ts`): los disparadores del cráter para mediar y escuchar ahora aceptan un guion calculado con las banderas (`TriggerDef.script: Script | (flags) => Script`). «Aún no» usa el paso nuevo `postpone`, que activa `useStory.postponed`; `triggerAction` (`src/world/triggerGate.ts`) hace que ningún disparador salte mientras se siga dentro de su zona y lo rearma al salir (los disparadores saltan al cambiar de casilla, así que sin esto «Aún no» volvería a preguntar en cada paso). `EcoGlow.tsx` dibuja la esfera (`glowingEcoChests` en `src/world/ecoGlow.ts` decide cuáles) y `TeamMenu.tsx` muestra «Ecos Perdidos n/6» solo desde el primero. Sin migración: no hay banderas nuevas.

**Pruebas previstas:** las frases existen en ES y EN; las seis pistas de Guardián y la de Lumen solo salen con `act2_done` y mientras falte algún eco; el brillo solo aparece en cofres `eco_*` sin abrir y con `act2_done`, en ambos dibujos; el contador no aparece sin ningún eco; el aviso no salta con `allEcos` ni con `choice_impose`, y «Aún no» no marca ninguna bandera (se comprueba que el final se puede volver a disparar).

## 3. Capítulo 12 · «Eldara Respira»

1. **El Día Partido, entero.** El cielo se cierra y la tormenta de la grieta se aquieta. Cada final tiene su propia escena:
   - **Imponer · «La Armonía impuesta».** La paz se mantiene porque las Brasas la fuerzan. Eldara está en calma, pero los Guardianes no pueden decir que no. Final agridulce.
   - **Mediar · «La Armonía compartida».** Aves y Bestias acuerdan compartir cada elemento: la Armonía nace de ambas. Es el final más completo.
   - **Escuchar · «La Armonía que escucha».** El Eco devuelve las Brasas y los Seis hablan por sí solos. La paz es frágil pero libre.
   - **Oculto · «La Séptima Voz».** Solo con las seis Ecos Perdidos y habiendo mediado o escuchado: El Silencio, oído por fin, se une a los Guardianes como séptima voz.
2. **Los Ecos Perdidos (opcional).** Seis objetos ocultos, uno en cada santuario de los capítulos 4 a 9, que recogen lo que cada Guardián no llegó a decir. Con los seis se abre el final oculto. Se recogen como cofres especiales que además marcan una bandera.
3. **Eldara respira.** Los personajes tienen diálogos nuevos tras el final y Lumen evoluciona según el final elegido. Termina con los créditos y se marca `game_complete`.

## 4. Postjuego

- **Eldara libre:** tras `game_complete` se puede seguir jugando con todas las zonas abiertas.
- **Reclutar a los Guardianes:** cada Guardián, desde su santuario, propone una **Prueba de Confianza** (un duelo de reintento ilimitado, solo ganar avanza). Al ganar, se une al equipo en nivel 50, como Pokémon de la historia (`story_locked`: no se puede liberar). Sus movimientos son los de su especie en ese nivel. El servidor valida el reclutamiento con una función propia (no se puede reclutar sin `game_complete` ni dos veces).

## 5. Banderas nuevas

| Bandera | Requisito | Significado |
| --- | --- | --- |
| `grieta_arrived` | `act2_done` | Llegada a la Grieta. |
| `choice_impose` · `choice_mediate` · `choice_listen` | `grieta_arrived` | La elección. **Mutuamente excluyentes** (`excludes` en el servidor, hecho en v0.70.0). |
| `choque_fuego_done` | `grieta_arrived` y una de las tres elecciones (`requires_any`) | Duelo Moltres y Entei. |
| `choque_hielo_done` | `choque_fuego_done` | Duelo Articuno y Suicune. |
| `choque_rayo_done` | `choque_hielo_done` | Duelo Zapdos y Raikou. |
| `choque_tormenta_done` | `choque_rayo_done` | Combate contra la tormenta del Día Partido. |
| `chapter11_done` | `choque_tormenta_done` | Fin del capítulo 11. |
| `eco_<guardián>` | `act2_done` | Ecos Perdidos (6 banderas, una por santuario). |
| `ending_impose` · `ending_mediate` · `ending_listen` · `ending_seventh` | `chapter11_done` y la elección que corresponde (el oculto: los seis `eco_*` y mediar o escuchar) | El final alcanzado. **Mutuamente excluyentes.** |
| `game_complete` | `chapter11_done` y un final (`requires_any`) | Fin del juego; abre el postjuego. |
| `lumen_evolved` | `game_complete` | Lumen ha evolucionado (v0.78.0). |
| `trust_<guardián>` | `game_complete` | Prueba de Confianza superada (6 banderas). |
| `recruited_<guardián>` | `trust_<guardián>` | El Guardián ya se ha unido al equipo (la marca el servidor al reclutar; v0.79.0). |

## 6. Tareas

1. Servidor: banderas excluyentes y funciones nuevas (elección, Ecos, reclutar Guardián).
2. Motor: comprobar y adaptar los duelos de jefe dobles (dos jefes a la vez).
2b. Motor: ayudas de los Guardianes entre turnos según la vida del jefe (nuevo).
3. Capítulo 11: Camino de la Grieta y La Grieta (zonas, mapas, atlas, curandera y cofres).
4. Capítulo 11: guion (llegada, facciones y elección).
5. Capítulo 11: los tres duelos dobles.
5b. Capítulo 11: la tormenta del Día Partido (combate final con ayudas) y el cierre (nuevo).
6. Capítulo 12: los Ecos Perdidos (opcional).
7. Capítulo 12: los finales y los créditos (hecho en v0.77.0: paso de guion `credits`, cuatro disparadores `grieta-final-*` en el cráter, `src/story/credits.ts`).
8. Capítulo 12: Eldara respira (hecho en v0.78.0: `src/story/postgame.ts`, evolución de Lumen según el final, bandera `lumen_evolved`, frase nueva para cada personaje).
9. Postjuego: reclutar Guardianes (hecho en v0.79.0: duelos `trust_<g>`, función `recruit_guardian`, `src/story/trust.ts`, popup de liberar en el mundo).
10. Acto III: revisión final (hecha en v0.79.1: ver §7).

## 7. Estado final y decisiones abiertas

**Revisión de la v0.79.1.** El Acto III está completo: capítulo 11 (llegada, elección, tres duelos dobles y la tormenta del Día Partido con las ayudas de los Guardianes), capítulo 12 (Ecos Perdidos, cuatro finales con créditos, Lumen evolucionado y frase nueva para todos) y el postjuego (Pruebas de Confianza y reclutar a los seis Guardianes). Comprobado en la base de datos y en las pruebas: cada final es alcanzable y excluye a los demás, las banderas del cliente y del servidor coinciden (la lista de pendientes quedó vacía) y todo se rechaza si se intenta saltar.

**Decisiones abiertas y mejoras para después**

- **Eternatus:** la tormenta del Día Partido usa a Eternatus (nivel 52) por ser una calamidad que cae del cielo; su tipo (veneno y dragón) no encaja con «fuego, hielo y rayo». Se puede cambiar de especie en la tabla `duels` sin tocar el cliente.
- **Niveles y números:** los niveles del Choque (40, 43, 46 y 52), de las Pruebas de Confianza (50) y las ayudas de los Guardianes (`aidDefs.ts`) son estimaciones; solo se afinan jugando.
- **Créditos:** duran unos 70 segundos (`styles.css`, animación `credits-roll`); se puede continuar tras un instante.
- **Ecos Perdidos:** pistas añadidas en la v0.103.0 (voces, brillo, contador y aviso antes del final); ver la sección «Pistas de los Ecos Perdidos». Quedan por ajustar jugando: el texto de las pistas y si el aviso del final resulta demasiado insistente.
- **Guardianes reclutados:** entran en nivel 50 sin objeto equipado.
- **Frases tras el final:** los personajes secundarios dicen una sola frase igual para los cuatro finales.
- **Pendiente de ver con sprites y retratos reales:** todos los recorridos del Acto III se probaron con sprites falsos, incluidas las cuatro formas de Lumen y los combates de jefe en pantalla.
