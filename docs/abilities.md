# Habilidades en combate

Cada Pokémon tiene **una habilidad**, elegida de entre las dos normales de su especie (las ocultas no se usan). La elección es estable: depende del id del miembro del equipo, así que un Pokémon siempre conserva la suya. El nombre sale en el idioma del jugador (`name_es` / `name_en` de la tabla `abilities`).

- **Datos:** `abilities` y `species_abilities` (Supabase). `src/data/abilities.ts` las carga y `src/battle/abilities.ts` tiene la lista de las que **tienen efecto** (`IMPLEMENTED_ABILITIES`) y el reparto estable.
- **Motor:** `src/battle/engine.ts`. Todo es cliente: igual que el resto del combate, el servidor no las simula (solo acota las recompensas).
- **Interfaz:** los mensajes salen con el suceso `ability` (`battle.ability.immune|absorb|trigger`). El menú de equipo marca cada habilidad como «En combate» o «Sin efecto aún» y la tarjeta de combate muestra la del jugador.
- **Pruebas:** `abilityDamage.test.ts` (daño, inmunidades, absorciones) y `abilityEffects.test.ts` (entrada, contacto, estados, fin de ronda, cambios y 60 combates simulados con todas mezcladas).

Las habilidades que no están en la lista se muestran pero no hacen nada.

## Daño y defensa

| Habilidad | Efecto |
|---|---|
| Mar llamas / Torrente / Espesura / Enjambre (`blaze`, `torrent`, `overgrow`, `swarm`) | Con un tercio de PS o menos, sus ataques de ese tipo (fuego, agua, planta, bicho) hacen ×1,5 |
| Técnico (`technician`) | Movimientos de potencia 60 o menos, ×1,5 |
| Potencia / Potencia pura (`huge-power`, `pure-power`) | Ataque físico ×2 |
| Agallas (`guts`) | Con un estado, Ataque físico ×1,5 y la quemadura no lo reduce |
| Adaptabilidad (`adaptability`) | El bonus de mismo tipo pasa de ×1,5 a ×2 |
| Cromolente (`tinted-lens`) | Lo poco eficaz hace ×2 |
| Sebo (`thick-fat`) | Recibe la mitad de fuego y hielo |
| Ignífugo (`heatproof`) | Recibe la mitad de fuego |
| Multiescamas (`multiscale`) | Recibe la mitad con los PS al máximo |
| Roca sólida / Filtro (`solid-rock`, `filter`) | Lo supereficaz hace ×0,75 |
| Escama especial (`marvel-scale`) | Con un estado, Defensa física ×1,5 |
| Pelaje recio (`fur-coat`) | Defensa física ×2 |
| Superviviente nato (`wonder-guard`) | Solo le hacen daño los golpes supereficaces |
| Robustez (`sturdy`) | Con los PS al máximo, un golpe que lo debilitaría lo deja con 1 PS |

## Inmunidades y absorciones

| Habilidad | Anula | Y además |
|---|---|---|
| Levitación (`levitate`) | tierra | — |
| Absorbe Fuego (`flash-fire`) | fuego | Sus ataques de fuego salen ×1,5 hasta que se retire |
| Absorbe Agua / Piel Seca (`water-absorb`, `dry-skin`) | agua | Cura ¼ de los PS. Piel Seca recibe ×1,25 de fuego |
| Absorbe Elec. (`volt-absorb`) | eléctrico | Cura ¼ de los PS |
| Pararrayos / Colector (`lightning-rod`, `storm-drain`) | eléctrico / agua | +1 Ataque especial |
| Herbívoro (`sap-sipper`) | planta | +1 Ataque |
| Motor eléctrico (`motor-drive`) | eléctrico | +1 Velocidad |

La IA enemiga no elige un movimiento que el rival anula, porque calcula el daño con las mismas reglas.

## Al entrar en combate

- **Intimidación** (`intimidate`): baja 1 etapa el Ataque de todos los rivales activos. Se activa al empezar el combate (del más rápido al más lento), al cambiar de Pokémon y al sustituir a un caído. Lo frenan Cuerpo puro, Humo blanco, Corte fuerte y Foco interno.

## Contacto (solo ataques físicos)

- **Estática, Punto tóxico, Cuerpo llama** (`static`, `poison-point`, `flame-body`): 30 % de paralizar, envenenar o quemar a quien golpea.
- **Efecto espora** (`effect-spore`): 30 % de envenenar, paralizar o dormir (uno al azar).
- **Piel tosca / Punta acero** (`rough-skin`, `iron-barbs`): quien golpea pierde ⅛ de sus PS, aunque el dueño caiga.

## Estados y estadísticas

- **Inmunidad a estados:** Flexibilidad (parálisis), Inmunidad (veneno), Insomnio y Espíritu vital (sueño), Velo agua (quemadura), Armadura magma (congelación), Ritmo propio (confusión).
- **Foco interno** (`inner-focus`): ignora el retroceso y la bajada de Ataque de Intimidación (otras bajadas, como Gruñido, sí le afectan).
- **Cuerpo puro / Humo blanco** (`clear-body`, `white-smoke`): ninguna bajada de estadística de un rival. **Corte fuerte** (`hyper-cutter`): solo el Ataque. **Vista lince** (`keen-eye`): solo la Precisión, e ignora las subidas de evasión del rival. Las bajadas que se causa uno mismo no se frenan.
- **Sincronía** (`synchronize`): la parálisis, quemadura o veneno que le provocan se devuelven a quien los causó.

## Fin de ronda y cambios

- **Impulso** (`speed-boost`): +1 Velocidad cada ronda.
- **Mudar** (`shed-skin`): ⅓ de probabilidad de curarse el estado cada ronda.
- **Antídoto** (`poison-heal`): el veneno cura ⅛ de los PS en lugar de dañar.
- **Muro mágico** (`magic-guard`): sin daño de quemadura, veneno, Piel tosca ni retroceso de movimientos.
- **Cura natural** (`natural-cure`): al retirarse con un cambio se cura el estado.
- **Regeneración** (`regenerator`): al retirarse con un cambio recupera ⅓ de los PS.

## Otros efectos

- **Cabeza roca** (`rock-head`): sin retroceso de movimientos (el Forcejeo sigue hiriendo).
- **Gracia serena** (`serene-grace`): dobla las probabilidades de los efectos secundarios de sus ataques (estado, retroceso, cambios de estadísticas).
- **Ojo compuesto** (`compound-eyes`): precisión ×1,3.
- **Encadenado** (`skill-link`): los golpes múltiples dan siempre el máximo.
- **Autoestima** (`moxie`): tumbar a un rival (si el combate sigue) sube 1 el Ataque.

## Simplificaciones

- No hay clima, así que las habilidades que dependen de él no están.
- Un golpe de varios impactos se anula entero si el rival lo absorbe; el contacto se evalúa una vez por rival, no por impacto.
- Las absorciones solo cuentan contra movimientos que hacen daño.
